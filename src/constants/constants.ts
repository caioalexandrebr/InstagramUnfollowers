export const INSTAGRAM_HOSTNAME = "www.instagram.com";
export const UNFOLLOWERS_PER_PAGE = 50;

// The app id Instagram's own web frontend sends on its private REST API
// calls (e.g. /api/v1/friendships/<id>/following/). Required or these
// endpoints behave inconsistently; it is not a secret, just an identifier
// for "the instagram.com web client" and is safe to keep public.
export const INSTAGRAM_WEB_APP_ID = "936619743392459";
// Changed from "129477" to "359341" in Oct 2026: with the old value the
// friendships endpoints answer with the HTML page instead of JSON. If scans
// start failing with "Unexpected token '<'" again, read the X-ASBD-ID header
// Instagram's own followers request sends in DevTools and update it here.
export const INSTAGRAM_ASBD_ID = "359341";

// The persisted GraphQL query instagram.com's own Unfollow button runs
// (fb_api_req_friendly_name "usePolarisUnfollowMutation"). Instagram can rotate
// this id on a deploy; if unfollows start failing with a GraphQL error, capture
// the button's /api/graphql request in DevTools and update it here.
export const INSTAGRAM_UNFOLLOW_DOC_ID = "27789106940691111";
export const INSTAGRAM_UNFOLLOW_FRIENDLY_NAME = "usePolarisUnfollowMutation";

// Page-count safety cap for loading the viewer's own following and followers lists
// (see utils/utils.ts and main.tsx). Instagram returns ~25 users per page no
// matter what `count` asks for, so 250 pages stopped at ~5,700 accounts. The cap
// only guards against an endless walk (a stuck cursor is caught separately in
// main.tsx), so it sits far above any real list: following tops out at 7,500.
export const FOLLOWING_PAGE_SAFETY_LIMIT = 2000;
export const FOLLOWERS_PAGE_SAFETY_LIMIT = 2000;
// A long safety sleep is taken once every this many scan requests.
export const CHECKS_BEFORE_LONG_SLEEP = 15;
export const RATE_LIMIT_COOLDOWN_SECONDS = 30;
export const WHITELISTED_RESULTS_STORAGE_KEY = "iu_whitelisted-results";
export const TIMINGS_STORAGE_KEY = "iu_timings";
export const LAST_SCAN_RESULTS_STORAGE_KEY = "iu_last-scan-results";
export const LAST_SCAN_TIMESTAMP_STORAGE_KEY = "iu_last-scan-time";
// Persisted across reloads: starting a scan/unfollow before this is refused.
export const BLOCKED_UNTIL_STORAGE_KEY = "iu_blocked_until";
// Unfollows confirmed by Instagram, per account (see whitelist-manager.ts).
export const UNFOLLOW_HISTORY_STORAGE_KEY = "iu_unfollow-history";
export const UNFOLLOW_HISTORY_MAX = 5000;
// Instagram tends to block accounts that unfollow too many in one day. Counted
// per account across runs from the history above; 0 turns it off (Settings).
export const DEFAULT_DAILY_UNFOLLOW_LIMIT = 150;
// Informational toasts close by themselves after this; errors stay.
export const TOAST_AUTO_HIDE_MS = 8000;
// Known @usernames by account id, to show whose saved data is on screen.
export const ACCOUNTS_STORAGE_KEY = "iu_accounts";
// The whitelist used to be one list shared by every account. Since it became
// per account, accounts opened within this window start from a copy of the old
// shared list; after it, the old list is deleted.
export const LEGACY_WHITELIST_SINCE_STORAGE_KEY = "iu_legacy-whitelist-since";
export const LEGACY_WHITELIST_COPY_WINDOW_MS = 30 * 24 * 60 * 60 * 1000;
export const BLOCKED_COOLDOWN_MS = 10 * 60 * 1000;

//TIMINGS CONSTANTS
export const DEFAULT_TIME_BETWEEN_SEARCH_CYCLES = 1000;
export const DEFAULT_TIME_TO_WAIT_AFTER_FIVE_SEARCH_CYCLES = 10000;
export const DEFAULT_TIME_BETWEEN_UNFOLLOWS = 4000;
export const DEFAULT_TIME_TO_WAIT_AFTER_FIVE_UNFOLLOWS = 300000;
export const DEFAULT_USERS_PER_SEARCH_CYCLE = 50;

// FILTER CONSTANTS
export const WITHOUT_PROFILE_PICTURE_URL_IDS = [
  "44884218_345707102882519_2446069589734326272_n",
  "464760996_1254146839119862_3605321457742435801_n",
];

// FEW-IN-COMMON (mutual followers) CONSTANTS
// An account is listed when this many or fewer of the accounts you follow also
// follow it (the "Followed by ..." line on its profile). The default pick of
// the 0..MUTUALS_LOOKUP_MAX selector.
export const FEW_MUTUALS_THRESHOLD = 2;
// Each lookup asks for one more mutual than this in a single request (Instagram
// returned all 21 mutuals of an account for page_size=100, Nov 2026), so every
// selector value up to it is answered from the cache. Above it the selector
// jumps to "∞", which lists every checked account.
export const MUTUALS_LOOKUP_MAX = 50;
// Instagram's "Followed by" list is a sample: it can say 0 for an account
// that several of your follows follow (seen Nov 2026). Accounts it puts at
// this many or fewer are double-checked against their own followers list,
// which stops as soon as more than this many of your follows turn up.
// Kept at FEW_MUTUALS_THRESHOLD to keep scans short: selector values above it
// rely on Instagram's sample, which can undercount.
export const MUTUALS_VERIFY_UP_TO = FEW_MUTUALS_THRESHOLD;
// Followers pages read per double-check (~25 accounts each) before the
// account is kept as "partially checked". Instagram lists the accounts you
// follow near the top of someone's followers (positions 7-10 of 25 in the
// Nov 2026 test), so a few pages are enough; more only slows isolated
// accounts with big audiences.
export const MUTUALS_VERIFY_MAX_PAGES = 5;
// Usernames kept per account for the "Followed by ..." line.
export const MUTUAL_NAMES_SHOWN = 3;
// Usernames stored per account: enough to recount the few-in-common range
// locally when one of them is unfollowed (see applyUnfollowToMutualsCache).
export const MUTUAL_NAMES_KEPT = 5;
// Requests per batch (mutual lookups plus double-check followers pages).
// Instagram throttles per-account lookups much harder than the viewer's own
// list pages, so these are paced slower than the list scan, and after each
// batch the scan rests MUTUAL_BATCH_PAUSE_MS before going on by itself.
export const MUTUAL_REQUESTS_PER_BATCH = 600;
export const MUTUAL_BATCH_PAUSE_MS = 4 * 60 * 1000;
// The few-in-common scan reuses the following list it loaded for this long.
// Unfollows made by this tool are removed from it straight away; accounts
// followed elsewhere show up once it expires.
export const FOLLOWING_CACHE_TTL_MS = 6 * 60 * 60 * 1000;
export const FOLLOWING_CACHE_STORAGE_KEY = "iu_following";
// Your followers (ids and usernames only), same tab cache and TTL as above.
export const FOLLOWERS_CACHE_STORAGE_KEY = "iu_followers";
// Base pace of the few-in-common requests. It adapts: every rate limit
// Instagram answers with doubles the waits (up to MUTUAL_MAX_SLOWDOWN times),
// and every MUTUAL_SPEEDUP_AFTER requests without one brings them back down.
export const MIN_TIME_BETWEEN_MUTUAL_LOOKUPS = 1000;
export const MAX_TIME_BETWEEN_MUTUAL_LOOKUPS = 1800;
export const MUTUAL_LOOKUPS_BEFORE_LONG_SLEEP = 50;
export const MUTUAL_LONG_SLEEP_MS = 20000;
export const MUTUAL_MAX_SLOWDOWN = 8;
export const MUTUAL_SPEEDUP_AFTER = 100;
// How long a cached result is reused before the account is checked again.
// Accounts with few in common (the ones you review and unfollow) are rechecked
// after a few days, as new followers can connect them; accounts with many in
// common will not drop into the few-in-common range soon, so they keep longer.
export const MUTUALS_CACHE_TTL_FEW_MS = 3 * 24 * 60 * 60 * 1000;
export const MUTUALS_CACHE_TTL_MANY_MS = 30 * 24 * 60 * 60 * 1000;
// "Few" for the TTL above: this many or fewer in common.
export const MUTUALS_FEW_TTL_UP_TO = 5;
export const MUTUALS_CACHE_STORAGE_KEY = "iu_mutuals";
