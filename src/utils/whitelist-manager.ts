import { UserNode } from "../model/user";
import { Timings } from "../model/timings";
import { FOLLOWING_CACHE_STORAGE_KEY, FOLLOWING_CACHE_TTL_MS, MUTUALS_CACHE_STORAGE_KEY, MUTUALS_CACHE_TTL_FEW_MS, MUTUALS_CACHE_TTL_MANY_MS, MUTUALS_FEW_TTL_UP_TO, MUTUALS_LOOKUP_MAX, WHITELISTED_RESULTS_STORAGE_KEY, TIMINGS_STORAGE_KEY, LAST_SCAN_RESULTS_STORAGE_KEY, LAST_SCAN_TIMESTAMP_STORAGE_KEY, BLOCKED_UNTIL_STORAGE_KEY } from "../constants/constants";
import { deduplicateUsersById, getCookie, RawFriendshipUser } from "./utils";
import { MutualInfo } from "../model/mutual-info";

// Called when progress that must survive (whitelist, few-in-common lookups)
// could not be written, so the UI can say so instead of failing silently.
let storageErrorListener: (() => void) | null = null;
export const setStorageErrorListener = (listener: (() => void) | null): void => {
  storageErrorListener = listener;
};
const reportStorageError = (what: string, e: unknown): void => {
  console.warn(`Could not save ${what}:`, e);
  storageErrorListener?.();
};

/**
 * Export whitelist to a JSON file
 */
export const exportWhitelist = (whitelistedUsers: readonly UserNode[]): void => {
  if (whitelistedUsers.length === 0) {
    alert("No users in whitelist to export");
    return;
  }

  const dataStr = JSON.stringify(whitelistedUsers, null, 2);
  const dataBlob = new Blob([dataStr], { type: "application/json" });
  const url = URL.createObjectURL(dataBlob);
  
  const link = document.createElement("a");
  link.href = url;
  link.download = `instagram-whitelist-${new Date().toISOString().split('T')[0]}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  
  URL.revokeObjectURL(url);
};

/**
 * Import whitelist from a JSON file
 */
export const importWhitelist = (
  file: File,
  onSuccess: (users: readonly UserNode[]) => void,
  onError: (message: string) => void
): void => {
  const reader = new FileReader();
  
  reader.onload = (e) => {
    try {
      const content = e.target?.result as string;
      const importedUsers = JSON.parse(content) as UserNode[];
      
      // Validate the imported data
      if (!Array.isArray(importedUsers)) {
        onError("Invalid file format: Expected an array of users");
        return;
      }
      
      // Basic validation of user structure
      const isValid = importedUsers.every(user => 
        user.id && 
        user.username && 
        typeof user.id === "string" && 
        typeof user.username === "string"
      );
      
      if (!isValid) {
        onError("Invalid file format: Users missing required fields (id, username)");
        return;
      }
      
      onSuccess(importedUsers);
    } catch (error) {
      onError(`Failed to parse JSON file: ${error instanceof Error ? error.message : "Unknown error"}`);
    }
  };
  
  reader.onerror = () => {
    onError("Failed to read file");
  };
  
  reader.readAsText(file);
};

/**
 * Clear all whitelist data
 */
export const clearWhitelist = (): void => {
  if (!confirm("Are you sure you want to clear the entire whitelist? This action cannot be undone.")) {
    return;
  }
  
  localStorage.removeItem(WHITELISTED_RESULTS_STORAGE_KEY);
};

/**
 * Load whitelist from localStorage
 */
export const loadWhitelist = (): readonly UserNode[] => {
  try {
    const whitelistedResultsFromStorage = localStorage.getItem(WHITELISTED_RESULTS_STORAGE_KEY);
    if (!whitelistedResultsFromStorage) {
      return [];
    }
    const parsed = JSON.parse(whitelistedResultsFromStorage);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

/**
 * Save whitelist to localStorage
 */
export const saveWhitelist = (whitelistedUsers: readonly UserNode[]): void => {
  try {
    localStorage.setItem(WHITELISTED_RESULTS_STORAGE_KEY, JSON.stringify(whitelistedUsers));
  } catch (e) {
    reportStorageError("the whitelist", e);
  }
};

/**
 * Merge imported whitelist with existing whitelist (avoiding duplicates)
 */
export const mergeWhitelists = (
  existing: readonly UserNode[],
  imported: readonly UserNode[]
): readonly UserNode[] => {
  const existingIds = new Set(existing.map(user => user.id));
  const uniqueImported = imported.filter(user => !existingIds.has(user.id));
  return [...existing, ...uniqueImported];
};

const isTimings = (value: unknown): value is Timings => {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }

  return Object.values(value).every((timing) => typeof timing === "number");
};

/**
 * Load timings from localStorage
 */
export const loadTimings = (): Timings | null => {
  const timingsFromStorage = localStorage.getItem(TIMINGS_STORAGE_KEY);

  if (timingsFromStorage === null) {
    return null;
  }

  try {
    const parsedTimings: unknown = JSON.parse(timingsFromStorage);
    return isTimings(parsedTimings) ? parsedTimings : null;
  } catch {
    return null;
  }
};

/**
 * Save timings to localStorage
 */
export const saveTimings = (timings: Timings): void => {
  try {
    localStorage.setItem(TIMINGS_STORAGE_KEY, JSON.stringify(timings));
  } catch (e) {
    console.warn("Could not save timings to storage:", e);
  }
};

/**
 * Cache completed scan results locally for instant recall.
 * Scoped to the logged-in account: one shared key would show the previous
 * account's results after switching accounts.
 */
const cacheKeySuffix = (accountId?: string | null): string => `-${accountId ?? getCookie("ds_user_id") ?? ""}`;

/**
 * `accountId` is the viewer captured when the scan started. Passing it keeps a
 * scan that outlives an account switch under the account it came from, instead
 * of overwriting the new account's cache.
 */
export const saveCachedScanResults = (results: readonly UserNode[], accountId?: string | null): void => {
  try {
    const suffix = cacheKeySuffix(accountId);
    localStorage.setItem(LAST_SCAN_RESULTS_STORAGE_KEY + suffix, JSON.stringify(results));
    localStorage.setItem(LAST_SCAN_TIMESTAMP_STORAGE_KEY + suffix, String(Date.now()));
  } catch (e) {
    console.warn("Could not cache scan results:", e);
  }
};

/**
 * Load cached scan results from localStorage
 */
export const loadCachedScanResults = (): { results: readonly UserNode[]; timestamp: number } | null => {
  try {
    const suffix = cacheKeySuffix();
    const raw = localStorage.getItem(LAST_SCAN_RESULTS_STORAGE_KEY + suffix);
    const time = localStorage.getItem(LAST_SCAN_TIMESTAMP_STORAGE_KEY + suffix);
    if (!raw || !time) {
      return null;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return null;
    }
    return {
      results: deduplicateUsersById(parsed as readonly UserNode[]),
      timestamp: Number(time),
    };
  } catch {
    return null;
  }
};

/**
 * Timestamp (ms) until which scans and unfollows must not start.
 */
export const getBlockedUntil = (): number => {
  try {
    return Number(localStorage.getItem(BLOCKED_UNTIL_STORAGE_KEY) ?? 0);
  } catch {
    return 0;
  }
};

export const setBlockedUntil = (until: number): void => {
  try {
    localStorage.setItem(BLOCKED_UNTIL_STORAGE_KEY, String(until));
  } catch (e) {
    console.warn("Could not persist the cooldown:", e);
  }
};

/**
 * Mutual-followers lookups, per account id, scoped to the logged-in account.
 * Expired entries (MUTUALS_CACHE_TTL_FEW_MS for accounts with few in common,
 * MUTUALS_CACHE_TTL_MANY_MS otherwise) are dropped on load so they get
 * checked again.
 */
export const loadMutualsCache = (accountId?: string | null): Record<string, MutualInfo> => {
  try {
    const raw = localStorage.getItem(MUTUALS_CACHE_STORAGE_KEY + cacheKeySuffix(accountId));
    if (!raw) {
      return {};
    }
    const parsed = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
      return {};
    }
    const now = Date.now();
    const fresh: Record<string, MutualInfo> = {};
    for (const [id, value] of Object.entries(parsed as Record<string, unknown>)) {
      const info = value as Partial<MutualInfo> | null;
      // A capped entry looked up with a lower limit (older builds asked for 3
      // or 6) cannot answer every selector value: recheck it.
      const answersEverySelectorValue = info !== null && (info.capped !== true || Number(info.limit ?? 0) >= MUTUALS_LOOKUP_MAX);
      const fewInCommon = info !== null && info.capped !== true && Number(info.count) <= MUTUALS_FEW_TTL_UP_TO;
      const ttl = fewInCommon ? MUTUALS_CACHE_TTL_FEW_MS : MUTUALS_CACHE_TTL_MANY_MS;
      if (info !== null && typeof info.count === "number" && answersEverySelectorValue && now - Number(info.checkedAt) < ttl) {
        fresh[id] = info as MutualInfo;
      }
    }
    return fresh;
  } catch {
    return {};
  }
};

export const saveMutualsCache = (cache: Readonly<Record<string, MutualInfo>>, accountId?: string | null): void => {
  try {
    localStorage.setItem(MUTUALS_CACHE_STORAGE_KEY + cacheKeySuffix(accountId), JSON.stringify(cache));
  } catch (e) {
    reportStorageError("the few-in-common lookups", e);
  }
};

/**
 * The viewer's following list as last loaded by the few-in-common scan, in
 * Instagram's order, scoped to the logged-in account. Null when missing or
 * older than FOLLOWING_CACHE_TTL_MS.
 *
 * Kept in sessionStorage (this tab only, survives reloads): with thousands of
 * follows it takes megabytes, and in localStorage it would crowd out the
 * lookups and whitelist that must persist. Losing it only costs a reload.
 */
export const loadFollowingCache = (accountId?: string | null): { readonly users: readonly RawFriendshipUser[]; readonly timestamp: number } | null => {
  try {
    const raw = sessionStorage.getItem(FOLLOWING_CACHE_STORAGE_KEY + cacheKeySuffix(accountId));
    if (!raw) {
      return null;
    }
    const parsed = JSON.parse(raw) as { users?: unknown; timestamp?: unknown };
    if (!Array.isArray(parsed.users) || typeof parsed.timestamp !== "number" || Date.now() - parsed.timestamp > FOLLOWING_CACHE_TTL_MS) {
      return null;
    }
    return { users: parsed.users as RawFriendshipUser[], timestamp: parsed.timestamp };
  } catch {
    return null;
  }
};

export const saveFollowingCache = (users: readonly RawFriendshipUser[], accountId?: string | null): void => {
  try {
    const slim = users.map(u => ({
      pk: u.pk,
      pk_id: u.pk_id,
      username: u.username,
      full_name: u.full_name,
      profile_pic_url: u.profile_pic_url,
      is_private: u.is_private,
      is_verified: u.is_verified,
    }));
    // One account's list at a time, so switching accounts cannot fill the tab's storage.
    Object.keys(sessionStorage)
      .filter(key => key.startsWith(FOLLOWING_CACHE_STORAGE_KEY))
      .forEach(key => sessionStorage.removeItem(key));
    sessionStorage.setItem(FOLLOWING_CACHE_STORAGE_KEY + cacheKeySuffix(accountId), JSON.stringify({ users: slim, timestamp: Date.now() }));
  } catch (e) {
    console.warn("Could not cache the following list:", e);
  }
};

/**
 * Drops an unfollowed account from the cached following list, so the next
 * few-in-common scan does not list it again.
 */
export const removeFromFollowingCache = (userId: string, accountId?: string | null): void => {
  const cached = loadFollowingCache(accountId);
  if (cached === null) {
    return;
  }
  try {
    const users = cached.users.filter(u => String(u.pk_id ?? u.pk) !== userId && String(u.pk) !== userId);
    sessionStorage.setItem(
      FOLLOWING_CACHE_STORAGE_KEY + cacheKeySuffix(accountId),
      JSON.stringify({ users, timestamp: cached.timestamp }),
    );
  } catch (e) {
    console.warn("Could not update the cached following list:", e);
  }
};

/**
 * Unfollowing an account removes it from "accounts you follow", so every
 * cached account it was in common with now has one fewer in common: an
 * account whose only mutual was it drops to 0. Recounts those locally from
 * the stored usernames, with no request:
 * - double-checked counts stay exact;
 * - a double-check that had stopped early (more than MUTUALS_VERIFY_UP_TO
 *   found) may now be within range, so it is marked to be double-checked
 *   again on the next scan;
 * - Instagram-sample counts that fall within range get double-checked by the
 *   next scan as usual.
 */
export const applyUnfollowToMutualsCache = (
  unfollowed: { readonly id: string; readonly username: string },
  accountId?: string | null,
): void => {
  const cache = loadMutualsCache(accountId);
  delete cache[unfollowed.id];
  const name = unfollowed.username.toLowerCase();
  for (const [id, info] of Object.entries(cache)) {
    if (!info.usernames.some(n => n.toLowerCase() === name)) {
      continue;
    }
    const usernames = info.usernames.filter(n => n.toLowerCase() !== name);
    if (info.verified === true && info.capped) {
      cache[id] = { ...info, usernames, count: usernames.length, capped: false, verified: false };
    } else if (!info.capped) {
      cache[id] = { ...info, usernames, count: Math.max(0, info.count - 1) };
    }
  }
  saveMutualsCache(cache, accountId);
};

/**
 * Builds before the following list moved to sessionStorage kept it in
 * localStorage (~2 MB for 2,500 follows); frees that space.
 */
export const removeLegacyFollowingCache = (): void => {
  try {
    Object.keys(localStorage)
      .filter(key => key.startsWith(FOLLOWING_CACHE_STORAGE_KEY))
      .forEach(key => localStorage.removeItem(key));
  } catch {
    // Nothing to free.
  }
};
