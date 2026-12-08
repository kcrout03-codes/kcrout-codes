/**
 * Client-side scenario storage. Two interchangeable backends:
 *  - neon:  the /api/calculations Route Handlers (Neon Postgres)
 *  - local: browser localStorage, used when DATABASE_URL is not configured
 */
import type {
  ModuleType,
  SaveCalculationPayload,
  SavedCalculation,
  UpdateCalculationPayload,
} from "@/types/accounting";
import { isModuleType } from "./validation";

export interface ScenarioBackend {
  list(moduleType: ModuleType): Promise<SavedCalculation[]>;
  create(payload: SaveCalculationPayload): Promise<SavedCalculation>;
  update(
    id: string,
    patch: UpdateCalculationPayload,
  ): Promise<SavedCalculation>;
  remove(id: string): Promise<void>;
}

export class NotConfiguredError extends Error {}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
  });
  if (res.status === 204) return undefined as T;
  const body = (await res.json().catch(() => ({}))) as {
    error?: string;
    code?: string;
  };
  if (!res.ok) {
    if (body.code === "DB_NOT_CONFIGURED")
      throw new NotConfiguredError(body.error);
    throw new Error(body.error ?? `Request failed (${res.status})`);
  }
  return body as T;
}

export const neonBackend: ScenarioBackend = {
  async list(moduleType) {
    const data = await request<{ items: SavedCalculation[] }>(
      `/api/calculations?module=${encodeURIComponent(moduleType)}`,
    );
    return data.items;
  },
  async create(payload) {
    return (
      await request<{ item: SavedCalculation }>("/api/calculations", {
        method: "POST",
        body: JSON.stringify(payload),
      })
    ).item;
  },
  async update(id, patch) {
    return (
      await request<{ item: SavedCalculation }>(`/api/calculations/${id}`, {
        method: "PATCH",
        body: JSON.stringify(patch),
      })
    ).item;
  },
  async remove(id) {
    await request<void>(`/api/calculations/${id}`, { method: "DELETE" });
  },
};

const STORAGE_KEY = "accounting-calculator:scenarios:v1";

function readLocal(): SavedCalculation[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed)
      ? (parsed as SavedCalculation[]).filter(
          (s) => s && typeof s.id === "string" && isModuleType(s.moduleType),
        )
      : [];
  } catch {
    return [];
  }
}

function writeLocal(items: SavedCalculation[]) {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
}

export const localBackend: ScenarioBackend = {
  async list(moduleType) {
    return readLocal()
      .filter((s) => s.moduleType === moduleType)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  },
  async create(payload) {
    const now = new Date().toISOString();
    const item: SavedCalculation = {
      id: crypto.randomUUID(),
      moduleType: payload.moduleType,
      title: payload.title,
      inputs: payload.inputs,
      results: payload.results,
      notes: payload.notes ?? "",
      createdAt: now,
      updatedAt: now,
    };
    writeLocal([item, ...readLocal()]);
    return item;
  },
  async update(id, patch) {
    const items = readLocal();
    const index = items.findIndex((s) => s.id === id);
    if (index < 0) throw new Error("Scenario not found");
    const updated: SavedCalculation = {
      ...items[index],
      ...(patch.title !== undefined ? { title: patch.title } : {}),
      ...(patch.notes !== undefined ? { notes: patch.notes } : {}),
      ...(patch.inputs !== undefined ? { inputs: patch.inputs } : {}),
      ...(patch.results !== undefined ? { results: patch.results } : {}),
      updatedAt: new Date().toISOString(),
    };
    items[index] = updated;
    writeLocal(items);
    return updated;
  },
  async remove(id) {
    writeLocal(readLocal().filter((s) => s.id !== id));
  },
};
