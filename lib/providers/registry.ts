import type { ProviderAdapter } from "./contracts";

/** Server-side registry. Empty by design until a real supplier is vetted and configured. */
const adapters = new Map<string, ProviderAdapter>();

export function registerProviderAdapter(adapter: ProviderAdapter): void {
  const key = adapter.key.trim().toLowerCase();
  if (!key) throw new Error("Provider adapter key is required.");
  if (adapters.has(key)) throw new Error(`Provider adapter already registered: ${key}`);
  adapters.set(key, adapter);
}

export function getProviderAdapter(key: string): ProviderAdapter | null {
  return adapters.get(key.trim().toLowerCase()) ?? null;
}

export function listRegisteredProviderKeys(): string[] {
  return [...adapters.keys()].sort();
}
