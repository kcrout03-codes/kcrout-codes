/**
 * Persistent notice shown on every page and embedded in every export.
 * Keep the wording in sync with SCHEMATIC_DISCLAIMER_TEXT (used by exporters).
 */
export const SCHEMATIC_DISCLAIMER_TEXT =
  "Schematic concept draft only. Not a stamped, code-compliant construction document. " +
  "Verify all dimensions, areas, egress, accessibility, structure and code requirements with a licensed professional.";

export function SchematicDisclaimer({ className = "" }: { className?: string }) {
  return (
    <div
      role="note"
      aria-label="Schematic draft disclaimer"
      className={`border-b border-amber-300 bg-amber-50 px-4 py-2 text-sm text-amber-900 ${className}`}
    >
      <strong className="font-semibold">Schematic concept draft only.</strong>{" "}
      Generated layouts are not stamped, code-compliant construction documents. Verify all dimensions,
      areas, egress, accessibility, structure and code requirements with a licensed professional.
    </div>
  );
}
