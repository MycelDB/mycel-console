import {
  Button,
  formatEnumLabel,
  TableHead,
  Text,
  themeClasses,
} from "../../../components/typography";
import type { ManagedInferenceAttemptInfo } from "../../../types/inference";

type Props = {
  attempts: ManagedInferenceAttemptInfo[];
  onViewDetails?: (attempt: ManagedInferenceAttemptInfo) => void;
};

const terminalStates = new Set([
  "succeeded",
  "failed",
  "cancelled",
  "ambiguous",
  "denied",
]);

export function InferenceAttemptTable({ attempts, onViewDetails }: Props) {
  if (attempts.length === 0) {
    return (
      <Text intent="muted">
        No authoritative inference attempts match the selected filters.
      </Text>
    );
  }
  return (
    <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
      <table
        aria-label="Authoritative inference attempts"
        className="min-w-full divide-y divide-slate-200 text-sm dark:divide-slate-800"
      >
        <thead className={`bg-slate-100 text-left text-xs uppercase tracking-wide ${themeClasses.text.parts.subtleLight} dark:bg-slate-950/60 ${themeClasses.text.parts.darkMuted}`}>
          <tr>
            <TableHead className="px-4 py-3">Attempt</TableHead>
            <TableHead className="px-4 py-3">State</TableHead>
            <TableHead className="px-4 py-3">Operation</TableHead>
            <TableHead className="px-4 py-3">Profile version</TableHead>
            <TableHead className="px-4 py-3">Budget evidence</TableHead>
            <TableHead className="px-4 py-3">Updated</TableHead>
            {onViewDetails && <TableHead className="px-4 py-3">Details</TableHead>}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
          {attempts.map((attempt) => (
            <tr key={attempt.inferenceAttemptId}>
              <td className="px-4 py-3 align-top font-mono text-xs">
                {attempt.inferenceAttemptId}
                {attempt.providerStartFenced && (
                  <div className="mt-1 font-sans text-xs text-amber-700 dark:text-amber-300">
                    Provider start fenced
                  </div>
                )}
              </td>
              <td className="px-4 py-3 align-top">
                {formatEnumLabel(attempt.state)}
                {!terminalStates.has(attempt.state) && (
                  <div className={`mt-1 text-xs ${themeClasses.text.parts.subtleLight} ${themeClasses.text.parts.darkMuted}`}>
                    Reservation active
                  </div>
                )}
              </td>
              <td className="px-4 py-3 align-top">{formatEnumLabel(attempt.operation)}</td>
              <td className="px-4 py-3 align-top font-mono text-xs">
                {attempt.inferenceProfileVersionId || "—"}
              </td>
              <td className="px-4 py-3 align-top text-xs">
                {attempt.usageKnown ? (
                  <span>{attempt.inputTokens + attempt.outputTokens} tokens</span>
                ) : (
                  <span className="text-amber-700 dark:text-amber-300">
                    Conservatively reserved
                  </span>
                )}
                {attempt.priceDefinitionVersionId && (
                  <div className={`mt-1 ${themeClasses.text.parts.subtleLight} ${themeClasses.text.parts.darkMuted}`}>
                    {attempt.usageKnown
                      ? `${attempt.chargedCostMicros} currency micros charged`
                      : `${attempt.reservedCostMicros} currency micros reserved`}
                    <div className="font-mono" title={attempt.priceDefinitionVersionId}>
                      Price {attempt.priceDefinitionVersionId}
                    </div>
                  </div>
                )}
                {attempt.errorReason && (
                  <div className="mt-1">{formatEnumLabel(attempt.errorReason)}</div>
                )}
              </td>
              <td className="px-4 py-3 align-top text-xs">{attempt.updateTime || "—"}</td>
              {onViewDetails && (
                <td className="px-4 py-3 align-top">
                  <Button variant="secondary" onClick={() => onViewDetails(attempt)}>
                    View
                  </Button>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
