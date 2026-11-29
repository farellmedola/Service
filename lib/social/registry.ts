import "server-only";

import type { SocialPlatformAdapter, SocialPlatformKey } from "./contracts";

/** Empty until an official platform integration has been reviewed and configured. */
const adapters = new Map<SocialPlatformKey, SocialPlatformAdapter>();

export function registerSocialAdapter(adapter: SocialPlatformAdapter): void {
  if (adapters.has(adapter.key)) throw new Error(`Social adapter already registered: ${adapter.key}`);
  adapters.set(adapter.key, adapter);
}

export function getSocialAdapter(key: SocialPlatformKey): SocialPlatformAdapter | null {
  return adapters.get(key) ?? null;
}

export function listSocialAdapters(): SocialPlatformKey[] {
  return [...adapters.keys()].sort();
}
