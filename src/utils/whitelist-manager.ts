import { UserNode } from "../model/user";
import { Timings } from "../model/timings";
import { FOLLOWERS_CACHE_STORAGE_KEY, FOLLOWING_CACHE_STORAGE_KEY, FOLLOWING_CACHE_TTL_MS, MUTUALS_CACHE_STORAGE_KEY, MUTUALS_CACHE_TTL_FEW_MS, MUTUALS_CACHE_TTL_MANY_MS, MUTUALS_FEW_TTL_UP_TO, MUTUALS_LOOKUP_MAX, WHITELISTED_RESULTS_STORAGE_KEY, TIMINGS_STORAGE_KEY, LAST_SCAN_RESULTS_STORAGE_KEY, LAST_SCAN_TIMESTAMP_STORAGE_KEY, BLOCKED_UNTIL_STORAGE_KEY, ACCOUNTS_STORAGE_KEY, LEGACY_WHITELIST_SINCE_STORAGE_KEY, LEGACY_WHITELIST_COPY_WINDOW_MS, UNFOLLOW_HISTORY_STORAGE_KEY, UNFOLLOW_HISTORY_MAX } from "../constants/constants";
import { deduplicateUsersById, getCookie, RawFriendshipUser } from "./utils";
import { MutualInfo } from "../model/mutual-info";

/**
 * Everything tied to an Instagram account (whitelist, saved scans, few-in-common
 * checks, cooldown) is stored under a key ending in that account's numeric id,
 * the `ds_user_id` cookie, so several accounts can use the script in the same
 * browser without mixing data. The id never changes, unlike the @username.
 * Language, theme and timings stay shared: they belong to the person.
 */
const cacheKeySuffix = (accountId?: string | null): string => `-${accountId ?? getCookie("ds_user_id") ?? ""}`;
const accountKey = (base: string, accountId?: string | null): string => base + cacheKeySuffix(accountId);

interface KnownAccount {
  readonly username: string;
  readonly seenAt: number;
}

const loadKnownAccounts = (): Record<string, KnownAccount> => {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(ACCOUNTS_STORAGE_KEY) ?? "{}");
    return parsed !== null && typeof parsed === "object" ? parsed as Record<string, KnownAccount> : {};
  } catch {
    return {};
  }
};

/**
 * Records the @username of an account id, to show whose data is on screen.
 */
export const rememberAccount = (accountId: string, username: string): void => {
  try {
    const accounts = loadKnownAccounts();
    accounts[accountId] = { username, seenAt: Date.now() };
    localStorage.setItem(ACCOUNTS_STORAGE_KEY, JSON.stringify(accounts));
  } catch (e) {
    console.warn("Could not remember the account:", e);
  }
};

/**
 * "@username" of the logged-in account when known, otherwise null.
 */
export const currentAccountLabel = (): string | null => {
  const accountId = getCookie("ds_user_id");
  const known: KnownAccount | undefined = accountId === null ? undefined : loadKnownAccounts()[accountId];
  return known ? `@${known.username}` : null;
};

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
  const account = currentAccountLabel()?.slice(1);
  link.download = `instagram-whitelist-${account ? `${account}-` : ""}${new Date().toISOString().split('T')[0]}.json`;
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
  
  localStorage.removeItem(accountKey(WHITELISTED_RESULTS_STORAGE_KEY));
};

/**
 * The old list shared by every account, while it may still be copied (see
 * LEGACY_WHITELIST_COPY_WINDOW_MS). Deletes it once the window is over.
 */
const takeLegacyWhitelist = (): string | null => {
  const legacy = localStorage.getItem(WHITELISTED_RESULTS_STORAGE_KEY);
  if (legacy === null) {
    return null;
  }
  const since = Number(localStorage.getItem(LEGACY_WHITELIST_SINCE_STORAGE_KEY) ?? 0);
  if (since === 0) {
    localStorage.setItem(LEGACY_WHITELIST_SINCE_STORAGE_KEY, String(Date.now()));
  } else if (Date.now() - since > LEGACY_WHITELIST_COPY_WINDOW_MS) {
    localStorage.removeItem(WHITELISTED_RESULTS_STORAGE_KEY);
    localStorage.removeItem(LEGACY_WHITELIST_SINCE_STORAGE_KEY);
    return null;
  }
  return legacy;
};

/**
 * Load whitelist from localStorage
 */
export const loadWhitelist = (accountId?: string | null): readonly UserNode[] => {
  try {
    const key = accountKey(WHITELISTED_RESULTS_STORAGE_KEY, accountId);
    let whitelistedResultsFromStorage = localStorage.getItem(key);
    if (whitelistedResultsFromStorage === null) {
      // First time this account opens the per-account list: start from the
      // old shared one, so nothing protected before is lost.
      whitelistedResultsFromStorage = takeLegacyWhitelist();
      if (whitelistedResultsFromStorage !== null) {
        localStorage.setItem(key, whitelistedResultsFromStorage);
      }
    }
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
export const saveWhitelist = (whitelistedUsers: readonly UserNode[], accountId?: string | null): void => {
  try {
    localStorage.setItem(accountKey(WHITELISTED_RESULTS_STORAGE_KEY, accountId), JSON.stringify(whitelistedUsers));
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
 */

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
    return Number(localStorage.getItem(accountKey(BLOCKED_UNTIL_STORAGE_KEY)) ?? 0);
  } catch {
    return 0;
  }
};

export const setBlockedUntil = (until: number): void => {
  try {
    localStorage.setItem(accountKey(BLOCKED_UNTIL_STORAGE_KEY), String(until));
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
 * Drops what older builds left behind: the following list they kept in
 * localStorage (~2 MB for 2,500 follows; it is in sessionStorage now) and the
 * cooldown shared by every account (it is per account now).
 */
export const removeLegacyStorage = (): void => {
  try {
    Object.keys(localStorage)
      .filter(key => key.startsWith(FOLLOWING_CACHE_STORAGE_KEY))
      .forEach(key => localStorage.removeItem(key));
    localStorage.removeItem(BLOCKED_UNTIL_STORAGE_KEY);
  } catch {
    // Nothing to free.
  }
};

/**
 * One unfollow Instagram confirmed. Kept per account, newest last.
 */
export interface UnfollowRecord {
  readonly id: string;
  readonly username: string;
  readonly at: number;
}

export const loadUnfollowHistory = (accountId?: string | null): readonly UnfollowRecord[] => {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(accountKey(UNFOLLOW_HISTORY_STORAGE_KEY, accountId)) ?? "[]");
    return Array.isArray(parsed) ? parsed as UnfollowRecord[] : [];
  } catch {
    return [];
  }
};

const saveUnfollowHistory = (history: readonly UnfollowRecord[], accountId?: string | null): void => {
  try {
    localStorage.setItem(accountKey(UNFOLLOW_HISTORY_STORAGE_KEY, accountId), JSON.stringify(history.slice(-UNFOLLOW_HISTORY_MAX)));
  } catch (e) {
    reportStorageError("the unfollow history", e);
  }
};

export const recordUnfollow = (user: { readonly id: string; readonly username: string }, accountId?: string | null): void => {
  saveUnfollowHistory([...loadUnfollowHistory(accountId), { id: user.id, username: user.username, at: Date.now() }], accountId);
};

/** Local midnight of today, in ms. */
export const startOfToday = (): number => {
  const day = new Date();
  day.setHours(0, 0, 0, 0);
  return day.getTime();
};

export const countUnfollowsSince = (since: number, accountId?: string | null): number =>
  loadUnfollowHistory(accountId).filter(record => record.at >= since).length;

/**
 * Clears the account's history except today's entries, which the daily
 * unfollow limit still counts.
 */
export const clearUnfollowHistory = (accountId?: string | null): void => {
  const today = startOfToday();
  saveUnfollowHistory(loadUnfollowHistory(accountId).filter(record => record.at >= today), accountId);
};

/**
 * Your followers as an index (ids and lowercase usernames), cached in this tab
 * like the following list, for the few-in-common "follows you" flag.
 */
export const loadFollowersCache = (accountId?: string | null): { readonly ids: Set<string>; readonly usernames: Set<string> } | null => {
  try {
    const raw = sessionStorage.getItem(FOLLOWERS_CACHE_STORAGE_KEY + cacheKeySuffix(accountId));
    if (!raw) {
      return null;
    }
    const parsed = JSON.parse(raw) as { ids?: unknown; usernames?: unknown; timestamp?: unknown };
    if (!Array.isArray(parsed.ids) || !Array.isArray(parsed.usernames) || typeof parsed.timestamp !== "number" || Date.now() - parsed.timestamp > FOLLOWING_CACHE_TTL_MS) {
      return null;
    }
    return { ids: new Set(parsed.ids as string[]), usernames: new Set(parsed.usernames as string[]) };
  } catch {
    return null;
  }
};

export const saveFollowersCache = (index: { readonly ids: ReadonlySet<string>; readonly usernames: ReadonlySet<string> }, accountId?: string | null): void => {
  try {
    Object.keys(sessionStorage)
      .filter(key => key.startsWith(FOLLOWERS_CACHE_STORAGE_KEY))
      .forEach(key => sessionStorage.removeItem(key));
    sessionStorage.setItem(
      FOLLOWERS_CACHE_STORAGE_KEY + cacheKeySuffix(accountId),
      JSON.stringify({ ids: Array.from(index.ids), usernames: Array.from(index.usernames), timestamp: Date.now() }),
    );
  } catch (e) {
    console.warn("Could not cache the followers list:", e);
  }
};
