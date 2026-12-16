import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const obsoletePaths = [
  "src-tauri/src/commands/lexical.rs",
  "src-tauri/src/commands/semantic.rs",
  "src-tauri/src/commands/semantic_maintenance.rs",
  "src/features/intelligence/semantic",
  "src/features/search",
  "src/types/lexical.ts",
  "src/types/semantic.ts",
  "src/types/semanticMaintenance.ts",
];
const forbidden = /(client_(semantic|lexical)_search|client_get_lexical_index_status|admin_rebuild_lexical_index|admin_(list|get|validate|create|update|set|delete|rebuild|retry|cancel|analyze|process|backfill)_semantic|admin_(list|create|set|rotate|delete|expire|summarize)_inference_(profiles|profile|credentials|credential|credential_grants|policies|policy|usage)|SemanticSearchRequest|AdminIntelligenceAccess|AdminSemanticService|AdminLexicalMaintenanceService|semantic\.(admin|maintenance|search|manage)|CAPABILITY_SEMANTIC_(SEARCH|MANAGE)|SEMANTIC_RULE_STATE_|["']\/(?:search|intelligence\/semantic(?:-rules)?)["'])/;
const failures = [];

for (const path of obsoletePaths) {
  if (existsSync(join(root, path))) failures.push(`obsolete path remains: ${path}`);
}

for (const base of ["src", "src-tauri/src"]) {
  for (const path of walk(join(root, base))) {
    if (!/\.(?:ts|tsx|rs)$/.test(path) || path.endsWith(".test.ts") || path.endsWith(".test.tsx")) continue;
    const text = readFileSync(path, "utf8");
    const match = text.match(forbidden);
    if (match) failures.push(`removed symbol ${match[0]} remains in ${relative(root, path)}`);
  }
}

if (failures.length > 0) {
  console.error("Phase 12 removed-surface check failed:");
  for (const failure of failures) console.error(`- ${failure}`);
  process.exit(1);
}
console.log("Phase 12 removed-surface checks passed");

function* walk(path) {
  for (const entry of readdirSync(path)) {
    const child = join(path, entry);
    if (statSync(child).isDirectory()) yield* walk(child);
    else yield child;
  }
}
