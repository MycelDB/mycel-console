#!/usr/bin/env bash
set -euo pipefail

scenario_id="SR-PHASE13-CONSOLE-LIVE-001"
script_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
console_root="$(cd "$script_dir/.." && pwd)"
workspace_root="$(cd "$console_root/.." && pwd)"
mycel_root="${MYCEL_ROOT:-$workspace_root/mycel}"
artifact_base="${MYCEL_CONSOLE_LIVE_ARTIFACT_ROOT:-/tmp/mycel-phase13-console-live}"
timestamp="$(date -u +%Y%m%dT%H%M%SZ)"
run_root="$artifact_base/$timestamp"
mkdir -p "$run_root"

daemon_pid=""
cleanup() {
  if [[ -n "$daemon_pid" ]]; then
    kill "$daemon_pid" 2>/dev/null || true
    wait "$daemon_pid" 2>/dev/null || true
  fi
  rm -rf "$run_root/data"
}
trap cleanup EXIT INT TERM

for repo in mycel-api mycel mycel-go-sdk mycel-rust-sdk mycel-console mycel-lab; do
  if [[ -n "$(git -C "$workspace_root/$repo" status --porcelain)" ]]; then
    echo "$repo must be clean before live Console qualification" >&2
    exit 1
  fi
done

read -r grpc_port health_port < <(python3 - <<'PY'
import socket
ports=[]
for _ in range(2):
    sock=socket.socket()
    sock.bind(("127.0.0.1", 0))
    ports.append(sock.getsockname()[1])
    sock.close()
print(*ports)
PY
)

username="phase13-console-admin"
password="phase13-console-$(python3 - <<'PY'
import secrets
print(secrets.token_hex(24))
PY
)"
addr="127.0.0.1:$grpc_port"
report_path="$run_root/console-live-report.json"

(
  cd "$mycel_root"
  GOWORK=off make build
) >"$run_root/daemon-build.log" 2>&1

MYCELD_DATA_DIR="$run_root/data" \
MYCELD_GRPC_ADDR="$addr" \
MYCELD_HEALTH_ADDR="127.0.0.1:$health_port" \
MYCELD_BOOTSTRAP_ADMIN_USERNAME="$username" \
MYCELD_BOOTSTRAP_ADMIN_PASSWORD="$password" \
"$mycel_root/bin/myceld" >"$run_root/daemon.stdout.log" 2>"$run_root/daemon.stderr.log" &
daemon_pid=$!

python3 - "$grpc_port" <<'PY'
import socket,sys,time
port=int(sys.argv[1])
for _ in range(240):
    try:
        with socket.create_connection(("127.0.0.1", port), timeout=0.25):
            raise SystemExit(0)
    except OSError:
        time.sleep(0.25)
raise SystemExit("disposable myceld did not become reachable")
PY

(
  cd "$console_root"
  MYCEL_CONSOLE_LIVE_ADDR="$addr" \
  MYCEL_CONSOLE_LIVE_USERNAME="$username" \
  MYCEL_CONSOLE_LIVE_PASSWORD="$password" \
  MYCEL_CONSOLE_LIVE_DATA_DIR="$run_root/data" \
  MYCEL_CONSOLE_LIVE_REPORT="$report_path" \
  cargo test --manifest-path src-tauri/Cargo.toml phase13_live_tauri_contract -- --ignored --nocapture
) >"$run_root/console-live-test.log" 2>&1

kill "$daemon_pid" 2>/dev/null || true
wait "$daemon_pid" 2>/dev/null || true
daemon_pid=""
rm -rf "$run_root/data"

python3 - "$workspace_root" "$run_root" "$scenario_id" "$password" <<'PY'
import hashlib,json,pathlib,subprocess,sys
workspace=pathlib.Path(sys.argv[1])
run_root=pathlib.Path(sys.argv[2])
scenario_id=sys.argv[3]
password=sys.argv[4]
repos=["mycel-api","mycel","mycel-go-sdk","mycel-rust-sdk","mycel-console","mycel-lab"]

def git(repo,*args):
    return subprocess.check_output(["git","-C",str(workspace/repo),*args],text=True).strip()

def sha(path):
    h=hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda:f.read(1024*1024),b""):
            h.update(chunk)
    return h.hexdigest()

report_path=run_root/"console-live-report.json"
report=json.loads(report_path.read_text())
if report.get("scenarioId") != scenario_id or report.get("status") != "passed":
    raise SystemExit("live Console report is not a passing scenario envelope")

forbidden=[password,"access_token","refresh_token","confirmation_token","confirmationToken","inventoryDigest","planDigest","contract-marker"]
redaction={"status":"passed","findings":[]}
for path in sorted(run_root.iterdir()):
    if not path.is_file():
        continue
    text=path.read_text(errors="replace")
    for marker in forbidden:
        if marker and marker in text:
            redaction["status"]="failed"
            redaction["findings"].append({"file":path.name,"marker":marker if marker != password else "disposable-password"})
(run_root/"redaction-scan.json").write_text(json.dumps(redaction,indent=2,sort_keys=True)+"\n")
if redaction["status"] != "passed":
    raise SystemExit("redaction scan failed")

sources={}
for repo in repos:
    sources[repo]={
        "revision":git(repo,"rev-parse","HEAD"),
        "tree":git(repo,"rev-parse","HEAD^{tree}"),
        "branch":git(repo,"branch","--show-current"),
        "clean":not bool(git(repo,"status","--porcelain")),
    }

artifacts={}
for path in sorted(run_root.iterdir()):
    if path.is_file() and path.name != "manifest.json":
        artifacts[path.name]={"sha256":sha(path),"bytes":path.stat().st_size}

manifest={
    "schemaVersion":"myceldb.phase13.console-live-evidence.v1",
    "scenarioId":scenario_id,
    "status":"passed",
    "scope":"disposable numeric-loopback daemon and Tauri mock-runtime IPC",
    "claims":{"correctnessOnly":True,"performance":False,"productionOperability":False},
    "sources":sources,
    "apiPins":{
        "mycel":(workspace/"mycel/.release/mycel-api-ref").read_text().strip(),
        "mycel-rust-sdk":git("mycel-rust-sdk/third_party/mycel-api","rev-parse","HEAD"),
    },
    "artifacts":artifacts,
    "redaction":"passed",
}
(run_root/"manifest.json").write_text(json.dumps(manifest,indent=2,sort_keys=True)+"\n")
print(run_root/"manifest.json")
print(sha(run_root/"manifest.json"))
PY
