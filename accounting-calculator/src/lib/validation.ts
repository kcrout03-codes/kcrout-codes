/**
 * Runtime validation for scenario payloads arriving at the API (and for
 * scenarios restored from localStorage). Pure — safe on client and server.
 */
import {
  MODULE_TYPES,
  type ModuleType,
  type SaveCalculationPayload,
  type UpdateCalculationPayload,
} from "@/types/accounting";

export const MAX_TITLE_LENGTH = 200;
export const MAX_NOTES_LENGTH = 5000;
const MAX_JSON_BYTES = 200_000;

export type ParseResult<T> =
  { ok: true; value: T } | { ok: false; error: string };

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: string): boolean {
  return UUID_RE.test(value);
}

export function isModuleType(value: unknown): value is ModuleType {
  return (
    typeof value === "string" &&
    (MODULE_TYPES as readonly string[]).includes(value)
  );
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function jsonSize(value: unknown): number {
  return new TextEncoder().encode(JSON.stringify(value)).length;
}

function checkTitle(title: unknown): string | null {
  if (typeof title !== "string" || title.trim().length === 0)
    return "title is required";
  if (title.length > MAX_TITLE_LENGTH)
    return `title must be ≤ ${MAX_TITLE_LENGTH} characters`;
  return null;
}

function checkNotes(notes: unknown): string | null {
  if (notes === undefined) return null;
  if (typeof notes !== "string") return "notes must be a string";
  if (notes.length > MAX_NOTES_LENGTH)
    return `notes must be ≤ ${MAX_NOTES_LENGTH} characters`;
  return null;
}

function checkJsonObject(name: string, value: unknown): string | null {
  if (!isPlainObject(value)) return `${name} must be a JSON object`;
  if (jsonSize(value) > MAX_JSON_BYTES) return `${name} is too large`;
  return null;
}

export function parseSavePayload(
  body: unknown,
): ParseResult<SaveCalculationPayload> {
  if (!isPlainObject(body))
    return { ok: false, error: "body must be a JSON object" };
  if (!isModuleType(body.moduleType))
    return {
      ok: false,
      error: `moduleType must be one of: ${MODULE_TYPES.join(", ")}`,
    };
  const error =
    checkTitle(body.title) ??
    checkNotes(body.notes) ??
    checkJsonObject("inputs", body.inputs) ??
    checkJsonObject("results", body.results ?? {});
  if (error) return { ok: false, error };
  return {
    ok: true,
    value: {
      moduleType: body.moduleType,
      title: (body.title as string).trim(),
      inputs: body.inputs as SaveCalculationPayload["inputs"],
      results: (body.results ?? {}) as Record<string, unknown>,
      notes: (body.notes as string | undefined) ?? "",
    },
  };
}

export function parseUpdatePayload(
  body: unknown,
): ParseResult<UpdateCalculationPayload> {
  if (!isPlainObject(body))
    return { ok: false, error: "body must be a JSON object" };
  const patch: UpdateCalculationPayload = {};
  if (body.title !== undefined) {
    const error = checkTitle(body.title);
    if (error) return { ok: false, error };
    patch.title = (body.title as string).trim();
  }
  if (body.notes !== undefined) {
    const error = checkNotes(body.notes);
    if (error) return { ok: false, error };
    patch.notes = body.notes as string;
  }
  if (body.inputs !== undefined) {
    const error = checkJsonObject("inputs", body.inputs);
    if (error) return { ok: false, error };
    patch.inputs = body.inputs as UpdateCalculationPayload["inputs"];
  }
  if (body.results !== undefined) {
    const error = checkJsonObject("results", body.results);
    if (error) return { ok: false, error };
    patch.results = body.results as Record<string, unknown>;
  }
  if (Object.keys(patch).length === 0)
    return {
      ok: false,
      error: "provide at least one of title, notes, inputs, results",
    };
  return { ok: true, value: patch };
}
