import React, { ChangeEvent, useEffect, useState } from "react";
import { render } from "react-dom";
import "./styles.scss";

import { Typename, UserNode } from "./model/user";
import { Toast } from "./components/Toast";
import { UserCheckIcon } from "./components/icons/UserCheckIcon";
import { UserUncheckIcon } from "./components/icons/UserUncheckIcon";
import {
  DEFAULT_TIME_BETWEEN_SEARCH_CYCLES,
  DEFAULT_TIME_BETWEEN_UNFOLLOWS,
  DEFAULT_TIME_TO_WAIT_AFTER_FIVE_SEARCH_CYCLES,
  DEFAULT_TIME_TO_WAIT_AFTER_FIVE_UNFOLLOWS,
  DEFAULT_USERS_PER_SEARCH_CYCLE,
  BLOCKED_COOLDOWN_MS,
  FOLLOWERS_PAGE_SAFETY_LIMIT,
  FOLLOWING_PAGE_SAFETY_LIMIT,
  CHECKS_BEFORE_LONG_SLEEP,
  INSTAGRAM_HOSTNAME,
  RATE_LIMIT_COOLDOWN_SECONDS,
  FEW_MUTUALS_THRESHOLD,
  MAX_TIME_BETWEEN_MUTUAL_LOOKUPS,
  MIN_TIME_BETWEEN_MUTUAL_LOOKUPS,
  MUTUAL_LONG_SLEEP_MS,
  MUTUAL_LOOKUPS_BEFORE_LONG_SLEEP,
  MUTUAL_REQUESTS_PER_BATCH,
  MUTUAL_BATCH_PAUSE_MS,
  MUTUAL_MAX_SLOWDOWN,
  MUTUAL_SPEEDUP_AFTER,
  MUTUALS_LOOKUP_MAX,
  MUTUAL_NAMES_KEPT,
  MUTUALS_VERIFY_MAX_PAGES,
  MUTUALS_VERIFY_UP_TO,
  TOAST_AUTO_HIDE_MS,
  DEFAULT_DAILY_UNFOLLOW_LIMIT,
} from "./constants/constants";
import { MutualInfo, ScanMode } from "./model/mutual-info";
import {
  addFollowerToIndex,
  assertUnreachable,
  createFollowerIndex,
  deduplicateUsersById,
  fetchFriendshipsPage,
  fetchMutualFollowers,
  FriendshipsListKind,
  FriendshipsPage,
  getCookie,
  findViewerUsernameInPage,
  fetchProfileTotals,
  getCurrentPageUnfollowers,
  getUsersForDisplay,
  InstagramApiError,
  isUserInFollowerIndex,
  RawFriendshipUser,
  rawFriendshipUserToUserNode,
  sleep,
  unfollowUser,
} from "./utils/utils";
import { NotSearching } from "./components/NotSearching";
import { LiveStatus } from "./components/ScanStatus";
import { State } from "./model/state";
import { Searching } from "./components/Searching";
import { Toolbar } from "./components/Toolbar";
import { Unfollowing } from "./components/Unfollowing";
import { Timings } from "./model/timings";
import { applyUnfollowToMutualsCache, countUnfollowsSince, recordUnfollow, startOfToday, removeLegacyStorage, setStorageErrorListener, rememberAccount, currentAccountLabel, getBlockedUntil, loadCachedScanResults, loadFollowingCache, loadFollowersCache, saveFollowersCache, loadMutualsCache, removeFromFollowingCache, saveFollowingCache, loadTimings, loadWhitelist, saveCachedScanResults, saveMutualsCache, saveTimings, saveWhitelist, setBlockedUntil } from "./utils/whitelist-manager";
import { getInitialLanguage, Language, saveLanguage, t } from "./utils/i18n";
import { loadTheme, saveTheme, Theme } from "./utils/theme";

const LOCAL_PREVIEW_HOSTS = new Set(["localhost", "127.0.0.1", "::1"]);
const isLocalPreview = LOCAL_PREVIEW_HOSTS.has(location.hostname);

const _avatarUrl = (seed: string): string =>
  `https://api.dicebear.com/9.x/initials/svg?seed=${encodeURIComponent(seed)}&backgroundColor=0f172a,1f2937,312e81&fontFamily=Verdana`;

const _createPreviewUser = (
  id: string,
  username: string,
  fullName: string,
  options: { readonly isPrivate?: boolean; readonly isVerified?: boolean; readonly followsViewer?: boolean } = {},
): UserNode => ({
  id,
  username,
  full_name: fullName,
  profile_pic_url: _avatarUrl(username),
  is_private: options.isPrivate ?? false,
  is_verified: options.isVerified ?? false,
  followed_by_viewer: true,
  follows_viewer: options.followsViewer ?? false,
  requested_by_viewer: false,
  reel: {
    id,
    expiring_at: 0,
    has_pride_media: false,
    latest_reel_media: 0,
    seen: null,
    owner: {
      __typename: Typename.GraphUser,
      id,
      profile_pic_url: _avatarUrl(username),
      username,
    },
  },
});

const _getPreviewUsers = (): readonly UserNode[] => [
  _createPreviewUser("1", "alina.frames", "Alina Moreno", { isVerified: true }),
  _createPreviewUser("2", "brassandbone", "Theo Walsh", { isPrivate: true }),
  _createPreviewUser("3", "citrus.archive", "Mara Kim", { followsViewer: true }),
  _createPreviewUser("4", "dawnledger", "Jon Bell", { isPrivate: true }),
  _createPreviewUser("5", "elias.market", "Elias Noor", { isVerified: true }),
  _createPreviewUser("6", "fieldnotes.studio", "Nadia Reyes"),
  _createPreviewUser("7", "glint.supply", "Remy Park", { followsViewer: true }),
  _createPreviewUser("8", "harbor.sequence", "Ivy Chen", { isPrivate: true }),
  _createPreviewUser("9", "inkline.daily", "Sofia Grant"),
  _createPreviewUser("10", "juniper.signal", "Cal Reed", { isVerified: true }),
  _createPreviewUser("11", "keystone.labs", "Mina Torres"),
  _createPreviewUser("12", "lowlight.club", "Owen Voss", { isPrivate: true }),
];



const _getPreviewMutuals = (): Record<string, MutualInfo> => ({
  "1": { count: 0, capped: false, usernames: [], checkedAt: 0 },
  "2": { count: 1, capped: false, usernames: ["fieldnotes.studio"], checkedAt: 0 },
  "3": { count: 2, capped: false, usernames: ["inkline.daily", "keystone.labs"], checkedAt: 0 },
  "4": { count: 0, capped: false, usernames: [], checkedAt: 0 },
  "5": { count: 1, capped: false, usernames: ["juniper.signal"], checkedAt: 0 },
  "6": { count: 4, capped: false, usernames: ["alina.frames", "lowlight.club", "glint.supply"], checkedAt: 0 },
  "9": { count: 50, capped: true, usernames: ["alina.frames", "elias.market", "juniper.signal"], checkedAt: 0 },
});

// "2,470" / "2.470" in the UI language.
const formatCount = (n: number, lang: Language): string => n.toLocaleString(lang);

function App() {
  const [state, setState] = useState<State>({
    ...(
      isLocalPreview && new URLSearchParams(location.search).get("preview") === "scanning"
        ? {
          status: "scanning",
          page: 1,
          searchTerm: "",
          currentTab: "non_whitelisted",
          percentage: 100,
          results: _getPreviewUsers(),
          selectedResults: _getPreviewUsers().slice(0, 3),
          whitelistedResults: _getPreviewUsers().slice(10, 12),
          filter: {
            showVerified: true,
            showPrivate: true,
            showWithOutProfilePicture: true,
          },
        } as State
        : { status: "initial" as const }
    ),
  });

  // Live progress of the running scan or unfollow queue ("Indexing followers
  // (222 loaded)..."). Shown in the sidebar and replaced in place, instead of a
  // new toast per page that slid in again every time.
  const [liveStatus, setLiveStatus] = useState<LiveStatus | null>(null);
  // `sticky` toasts (errors, blocks, account changes) stay until closed; the
  // rest close by themselves after TOAST_AUTO_HIDE_MS.
  const [toast, setToast] = useState<{ readonly show: false } | { readonly show: true; readonly text: string; readonly sticky?: boolean }>({
    show: false,
  });
  useEffect(() => {
    if (!toast.show || toast.sticky === true) {
      return;
    }
    const timer = setTimeout(() => setToast({ show: false }), TOAST_AUTO_HIDE_MS);
    return () => clearTimeout(timer);
  }, [toast]);

  const [timings, setTimings] = useState<Timings>(() => {
    const storedTimings = loadTimings();
    return {
      timeBetweenSearchCycles: storedTimings?.timeBetweenSearchCycles ?? DEFAULT_TIME_BETWEEN_SEARCH_CYCLES,
      timeToWaitAfterFiveSearchCycles: storedTimings?.timeToWaitAfterFiveSearchCycles ?? DEFAULT_TIME_TO_WAIT_AFTER_FIVE_SEARCH_CYCLES,
      timeBetweenUnfollows: storedTimings?.timeBetweenUnfollows ?? DEFAULT_TIME_BETWEEN_UNFOLLOWS,
      timeToWaitAfterFiveUnfollows: storedTimings?.timeToWaitAfterFiveUnfollows ?? DEFAULT_TIME_TO_WAIT_AFTER_FIVE_UNFOLLOWS,
      usersPerSearchCycle: storedTimings?.usersPerSearchCycle ?? DEFAULT_USERS_PER_SEARCH_CYCLE,
    };
  });

  // Save timings whenever they change
  useEffect(() => {
    saveTimings(timings);
  }, [timings]);

  const [cachedScan, setCachedScan] = useState<{ readonly results: readonly UserNode[]; readonly timestamp: number } | null>(() =>
    loadCachedScanResults(),
  );

  const [lang, setLang] = useState<Language>(() => getInitialLanguage());
  const [theme, setTheme] = useState<Theme>(() => loadTheme());
  // Whose saved data this run uses ("@username"), shown on the launch screen.
  const [accountLabel] = useState<string | null>(() => {
    const viewerId = getCookie("ds_user_id");
    const username = viewerId === null ? null : findViewerUsernameInPage(viewerId);
    if (viewerId !== null && username !== null) {
      rememberAccount(viewerId, username);
    }
    return currentAccountLabel();
  });

  // Free the space older builds used, and say so when progress cannot be saved.
  useEffect(() => {
    removeLegacyStorage();
    setStorageErrorListener(() => setToast({ show: true, text: t(lang, "storageSaveFailed"), sticky: true }));
    return () => setStorageErrorListener(null);
  }, [lang]);

  const [scanningPaused, setScanningPaused] = useState(false);
  const scanningPausedRef = React.useRef(false);

  const pauseScan = () => {
    setScanningPaused(prev => {
      const next = !prev;
      scanningPausedRef.current = next;
      return next;
    });
  };

  // few_mutuals only: ends the scan at its next step, keeping what was checked,
  // so the results can be reviewed and unfollowed without waiting for the end.
  const stopRequestedRef = React.useRef(false);
  const stopScan = () => {
    stopRequestedRef.current = true;
    scanningPausedRef.current = false;
    setScanningPaused(false);
  };

  const handleThemeChange = (newTheme: Theme) => {
    setTheme(newTheme);
    saveTheme(newTheme);
  };

  const handleLanguageChange = (newLang: Language) => {
    setLang(newLang);
    saveLanguage(newLang);
  };


  let isActiveProcess: boolean;
  switch (state.status) {
    case "initial":
      isActiveProcess = false;
      break;
    case "scanning":
      isActiveProcess = Boolean(state.isScanningActive);
      break;
    case "unfollowing":
      isActiveProcess = !state.aborted && state.percentage < 100;
      break;
    default:
      assertUnreachable(state);
  }

  // Progress belongs to a running process; clear it when that ends.
  useEffect(() => {
    if (!isActiveProcess) {
      setLiveStatus(null);
    }
  }, [isActiveProcess]);

  const onLoadCached = () => {
    // Re-read instead of trusting the mount-time snapshot: the account may have
    // been switched in another tab, and the cache is scoped per account.
    const cached = loadCachedScanResults();
    setCachedScan(cached);
    if (!cached || cached.results.length === 0) {
      return;
    }
    const whitelistedResults = loadWhitelist();
    setState({
      status: "scanning",
      page: 1,
      searchTerm: "",
      currentTab: "non_whitelisted",
      percentage: 100,
      isScanningActive: false,
      results: cached.results,
      selectedResults: [],
      whitelistedResults,
      filter: {
        showVerified: true,
        showPrivate: true,
        showWithOutProfilePicture: true,
      },
    });
    setToast({
      show: true,
      text: t(lang, "loadedFromCache", cached.results.length),
    });
  };

  const onScan = async (mode: ScanMode = "non_followers") => {
    if (state.status !== "initial") {
      return;
    }
    if (isLocalPreview) {
      const previewUsers = mode === "few_mutuals" ? _getPreviewUsers().filter(u => ["1", "2", "3", "4", "5", "6", "9"].includes(u.id)) : _getPreviewUsers();
      setState({
        status: "scanning",
        mode,
        mutuals: mode === "few_mutuals" ? _getPreviewMutuals() : undefined,
        mutualsPending: mode === "few_mutuals" ? 4 : undefined,
        followingTotal: mode === "few_mutuals" ? 12 : undefined,
        followersKnown: mode === "few_mutuals" ? true : undefined,
        totalScanned: mode === "few_mutuals" ? 8 : undefined,
        page: 1,
        searchTerm: "",
        currentTab: "non_whitelisted",
        percentage: 100,
        isScanningActive: false,
        results: previewUsers,
        selectedResults: previewUsers.slice(0, 3),
        whitelistedResults: mode === "few_mutuals" ? [] : previewUsers.slice(10, 12),
        filter: {
          showVerified: true,
          showPrivate: true,
          showWithOutProfilePicture: true,
          maxMutuals: mode === "few_mutuals" ? FEW_MUTUALS_THRESHOLD : undefined,
        },
      });
      return;
    }
    const blockedUntil = getBlockedUntil();
    if (blockedUntil > Date.now()) {
      setToast({
        show: true,
        text: t(lang, "rateLimitPause", Math.ceil((blockedUntil - Date.now()) / 1000)),
        sticky: true,
      });
      return;
    }
    const whitelistedResults = loadWhitelist();
    stopRequestedRef.current = false;
    setState({
      status: "scanning",
      mode,
      page: 1,
      searchTerm: "",
      currentTab: "non_whitelisted",
      percentage: 0,
      isScanningActive: true,
      results: [],
      selectedResults: [],
      whitelistedResults,
      filter: {
        showVerified: true,
        showPrivate: true,
        showWithOutProfilePicture: true,
        maxMutuals: mode === "few_mutuals" ? FEW_MUTUALS_THRESHOLD : undefined,
      },
    });
  };

  const handleScanFilter = (e: ChangeEvent<HTMLInputElement>) => {
    if (state.status !== "scanning") {
      return;
    }
    if (state.selectedResults.length > 0) {
      if (!confirm("Changing filter options will clear selected users")) {
        // Force re-render. Bit of a hack but had an issue where the checkbox state was still
        // changing in the UI even even when not confirming. So updating the state fixes this
        // by synchronizing the checkboxes with the filter statuses in the state.
        setState({ ...state });
        return;
      }
    }
    setState({
      ...state,
      // Make sure to clear selected results when changing filter options. This is to avoid having
      // users selected in the unfollow queue but not visible in the UI, which would be confusing.
      selectedResults: [],
      filter: {
        ...state.filter,
        [e.currentTarget.name]: e.currentTarget.checked,
      },
    });
  };

  const handleUnfollowFilter = (e: ChangeEvent<HTMLInputElement>) => {
    if (state.status !== "unfollowing") {
      return;
    }
    setState({
      ...state,
      filter: {
        ...state.filter,
        [e.currentTarget.name]: e.currentTarget.checked,
      },
    });
  };

  const toggleUser = (newStatus: boolean, user: UserNode) => {
    if (state.status !== "scanning") {
      return;
    }
    if (newStatus) {
      setState({
        ...state,
        selectedResults: [...state.selectedResults, user],
      });
    } else {
      setState({
        ...state,
        selectedResults: state.selectedResults.filter(result => result.id !== user.id),
      });
    }
  };

  const toggleAllUsers = (e: ChangeEvent<HTMLInputElement>) => {
    if (state.status !== "scanning") {
      return;
    }
    const displayed = getUsersForDisplay(
      state.results,
      state.whitelistedResults,
      state.currentTab,
      state.searchTerm,
      state.filter,
      state.mutuals,
    );
    if (e.currentTarget.checked) {
      const currentIds = new Set(state.selectedResults.map(u => u.id));
      const toAdd = displayed.filter(u => !currentIds.has(u.id));
      setState({
        ...state,
        selectedResults: [...state.selectedResults, ...toAdd],
      });
    } else {
      const displayedIds = new Set(displayed.map(u => u.id));
      setState({
        ...state,
        selectedResults: state.selectedResults.filter(u => !displayedIds.has(u.id)),
      });
    }
  };

  // it will work the same as toggleAllUsers, but it will select everyone on the current page.
  const toggleCurrentePageUsers = (e: ChangeEvent<HTMLInputElement>) => {
    if (state.status !== "scanning") {
      return;
    }
    const pageUsers = getCurrentPageUnfollowers(
      getUsersForDisplay(
        state.results,
        state.whitelistedResults,
        state.currentTab,
        state.searchTerm,
        state.filter,
        state.mutuals,
      ),
      state.page,
    );
    if (e.currentTarget.checked) {
      const currentIds = new Set(state.selectedResults.map(u => u.id));
      const toAdd = pageUsers.filter(u => !currentIds.has(u.id));
      setState({
        ...state,
        selectedResults: [...state.selectedResults, ...toAdd],
      });
    } else {
      const pageUserIds = new Set(pageUsers.map(u => u.id));
      setState({
        ...state,
        selectedResults: state.selectedResults.filter(u => !pageUserIds.has(u.id)),
      });
    }
  };

  const onWhitelistUpdate = (updatedWhitelist: readonly UserNode[]) => {
    saveWhitelist(updatedWhitelist);
    if (state.status === "scanning") {
      setState({
        ...state,
        whitelistedResults: updatedWhitelist,
      });
    }
  };

  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      // Prompt user if he tries to leave while in the middle of a process (searching / unfollowing / etc..)
      // This is especially good for avoiding accidental tab closing which would result in a frustrating experience.
      if (!isActiveProcess) {
        return;
      }

      // `e` Might be undefined in older browsers, so silence linter for this one.
      // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
      e = e || window.event;

      // `e` Might be undefined in older browsers, so silence linter for this one.
      // For IE and Firefox prior to version 4
      // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
      if (e) {
        e.returnValue = "Changes you made may not be saved.";
      }

      // For Safari
      return "Changes you made may not be saved.";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [isActiveProcess, state]);

  // Keeps the screen awake while a scan or unfollow runs, so Windows does not
  // turn the display off and lock the PC halfway through. The browser drops the
  // lock whenever the tab is hidden, so it is asked for again when it comes back.
  useEffect(() => {
    if (!isActiveProcess || !("wakeLock" in navigator)) {
      return;
    }
    let lock: WakeLockSentinel | undefined;
    let done = false;
    const acquire = async () => {
      if (document.visibilityState !== "visible" || (lock && !lock.released)) {
        return;
      }
      try {
        const sentinel = await navigator.wakeLock.request("screen");
        // The process may have ended while the request was pending.
        if (done) {
          await sentinel.release();
        } else {
          lock = sentinel;
        }
      } catch (e) {
        console.warn("Could not keep the screen awake:", e);
      }
    };
    const onVisibilityChange = () => {
      void acquire();
    };
    void acquire();
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      done = true;
      document.removeEventListener("visibilitychange", onVisibilityChange);
      if (lock && !lock.released) {
        void lock.release();
      }
    };
  }, [isActiveProcess]);

  useEffect(() => {
    if (state.status !== "scanning" || isLocalPreview || state.percentage === 100) {
      return;
    }

    const viewerId = getCookie("ds_user_id");
    if (viewerId === null) {
      setState(prevState =>
        prevState.status === "scanning" ? { ...prevState, isScanningActive: false } : prevState,
      );
      setToast({ show: true, text: t(lang, "scanFailedFollowing"), sticky: true });
      return;
    }

    // Your follower and following totals, for "599/2,470" in the status line.
    // Read from your profile page in the background; the counts show alone
    // until (or if never) they arrive.
    const totals: { followers?: number; following?: number } = {};
    const viewerUsername = currentAccountLabel()?.slice(1);
    if (viewerUsername) {
      void fetchProfileTotals(viewerUsername).then(found => Object.assign(totals, found));
    }
    const ofTotal = (count: number, total?: number): string =>
      total !== undefined && total >= count ? `${formatCount(count, lang)}/${formatCount(total, lang)}` : formatCount(count, lang);

    const scanAccountChanged = new Error("Instagram account changed during scan");
    const scanStoppedByUser = new Error("Scan stopped by the user");
    const checkStopped = () => {
      if (stopRequestedRef.current) {
        throw scanStoppedByUser;
      }
    };
    const checkScanAccount = () => {
      if (getCookie("ds_user_id") !== viewerId) {
        throw scanAccountChanged;
      }
    };

    // Fetches one page, retrying with backoff on rate limits / network errors.
    // `blocked` is true when retries were exhausted for such a transient error
    // (the scan should stop); false means a different, non-retryable error
    // (e.g. 404 / unavailable account), which callers may choose to skip.
    type RetryResult<T> =
      | { readonly ok: true; readonly value: T }
      | { readonly ok: false; readonly blocked: boolean };
    type PageResult =
      | { readonly ok: true; readonly page: FriendshipsPage }
      | { readonly ok: false; readonly blocked: boolean };

    // Rate limits seen by withRetry, read by the few-in-common adaptive pace.
    let rateLimitHits = 0;

    async function withRetry<T>(label: string, request: () => Promise<T>): Promise<RetryResult<T>> {
      let retries = 0;
      const maxRetries = 3;
      // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
      while (true) {
        checkScanAccount();
        try {
          return { ok: true, value: await request() };
        } catch (e: any) {
          checkScanAccount();
          const status = e?.status;
          const message = String(e?.message ?? "");
          const isRateLimitOrSoftBlock =
            (e instanceof InstagramApiError || e?.name === "InstagramApiError") &&
            (status === 429 ||
              e?.notJson === true ||
              /feedback_required|checkpoint|rate limit|please wait/i.test(message));
          const isNetworkError = e instanceof TypeError || /fetch|network/i.test(message);
          const isTransient = isRateLimitOrSoftBlock || isNetworkError;
          if (isRateLimitOrSoftBlock) {
            rateLimitHits++;
          }

          if (isTransient && retries < maxRetries) {
            retries++;
            const waitSeconds = isRateLimitOrSoftBlock
              ? RATE_LIMIT_COOLDOWN_SECONDS * retries
              : 5 * retries;
            for (let sec = waitSeconds; sec > 0; sec--) {
              checkScanAccount();
              setLiveStatus({ label: t(lang, "statusRateLimit"), value: `${sec}s` });
              await sleep(1000);
            }
            continue;
          }
          console.error(`${label} request failed:`, e);
          if (isRateLimitOrSoftBlock) {
            // Remember the 429 so the next scan/unfollow does not walk straight back into it.
            setBlockedUntil(Date.now() + BLOCKED_COOLDOWN_MS);
          }
          return { ok: false, blocked: isTransient };
        }
      }
    }

    const fetchPageWithRetry = async (
      kind: FriendshipsListKind,
      maxId?: string,
      count?: number,
    ): Promise<PageResult> => {
      const result = await withRetry(kind, () => fetchFriendshipsPage(kind, maxId, count, viewerId));
      return result.ok ? { ok: true, page: result.value } : result;
    };

    let requestsSinceLongSleep = 0;
    const paceRequest = async () => {
      // Pause scanning if user requested so.
      while (scanningPausedRef.current) {
        checkScanAccount();
        await sleep(1000);
        console.info("Scan paused");
      }

      await sleep(Math.floor(Math.random() * 700) + 300);
      await sleep(Math.floor(Math.random() * (timings.timeBetweenSearchCycles - timings.timeBetweenSearchCycles * 0.7)) + timings.timeBetweenSearchCycles);

      requestsSinceLongSleep++;
      if (requestsSinceLongSleep >= CHECKS_BEFORE_LONG_SLEEP) {
        requestsSinceLongSleep = 0;
        const longSleepVar = Math.max(
          0,
          timings.timeToWaitAfterFiveSearchCycles + (Math.random() * 10000 - 5000), // +/- 5 seconds
        );
        setLiveStatus({ label: t(lang, "statusPause"), value: `${Math.round(longSleepVar / 1000)}s` });
        await sleep(longSleepVar);
      }
    };

    // Walks the viewer's own list (followers or following) page by page. `onPageUsers` is
    // awaited for each page before the next one is requested and returns
    // false to stop the walk early. Resolves true only if the whole list was
    // walked.
    const fetchList = async (
      kind: FriendshipsListKind,
      pageSafetyLimit: number,
      onPageUsers: (pageUsers: readonly RawFriendshipUser[]) => Promise<boolean>,
    ): Promise<boolean> => {
      let maxId: string | undefined;
      let pagesFetched = 0;

      // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
      while (true) {
        const result = await fetchPageWithRetry(kind, maxId, timings.usersPerSearchCycle);
        checkScanAccount();
        if (!result.ok) {
          console.error(`Stopping ${kind} scan early.`);
          return false;
        }
        const page = result.page;
        const pageUsers = page.users ?? [];

        if (!(await onPageUsers(pageUsers))) {
          return false;
        }

        const hasMore = Boolean(page.next_max_id) && page.has_more !== false;
        if (!hasMore || pageUsers.length === 0) {
          return true;
        }

        pagesFetched += 1;
        if (pagesFetched >= pageSafetyLimit) {
          console.error(`Stopping ${kind} scan early: hit the safety cap of ${pageSafetyLimit} pages.`);
          return false;
        }
        if (page.next_max_id === maxId) {
          // Instagram handed back the cursor we just sent: the walk would loop forever.
          console.error(`Stopping ${kind} scan early: Instagram returned the same page cursor twice.`);
          return false;
        }
        maxId = page.next_max_id;

        await paceRequest();
      }
    };

    const scan = async () => {
      // Phase 1: Retrieve and index all of the viewer's followers.
      // We dual-index by ID and normalized lowercase username to guarantee zero false positives.
      const followerIndex = createFollowerIndex();
      let followersCount = 0;

      const indexFollowersPage = async (pageUsers: readonly RawFriendshipUser[]): Promise<boolean> => {
        for (const user of pageUsers) {
          addFollowerToIndex(followerIndex, user);
          followersCount++;
        }

        const followersProgress = Math.min(49, Math.round(50 * (1 - 1 / (1 + followersCount / 150))));
        setState(prevState =>
          prevState.status === "scanning"
            ? {
                ...prevState,
                percentage: followersProgress,
                totalScanned: followersCount,
              }
            : prevState,
        );

        setLiveStatus({ label: t(lang, "statusFollowers"), value: ofTotal(followersCount, totals.followers) });

        return true;
      };

      const followersCompleted = await fetchList(
        "followers",
        FOLLOWERS_PAGE_SAFETY_LIMIT,
        indexFollowersPage,
      );
      checkScanAccount();

      if (!followersCompleted) {
        // If followers list could not be fully loaded, aborting is mandatory.
        // Proceeding with an incomplete follower index would cause true followers
        // to be falsely flagged as unfollowers.
        setState(prevState =>
          prevState.status === "scanning"
            ? { ...prevState, isScanningActive: false, scanIncomplete: true }
            : prevState,
        );
        setToast({
          show: true,
          text: t(lang, "scanFailedFollowers"),
          sticky: true,
        });
        return;
      }

      // Mark Phase 1 complete at 50%
      setState(prevState =>
        prevState.status === "scanning"
          ? { ...prevState, percentage: 50 }
          : prevState,
      );

      // Phase 2: Walk the viewer's following list and check each against the follower index.
      // Accounts not in the index genuinely do not follow back and are progressively streamed to UI.
      const nonFollowers: UserNode[] = [];
      const seenNonFollowerIds = new Set<string>();
      let checkedCount = 0;

      const checkFollowingPage = async (pageUsers: readonly RawFriendshipUser[]): Promise<boolean> => {
        const nonFollowersBatch: UserNode[] = [];

        for (const user of pageUsers) {
          const followsViewer = isUserInFollowerIndex(followerIndex, user);
          if (!followsViewer) {
            nonFollowersBatch.push(rawFriendshipUserToUserNode(user, false));
          }
          checkedCount++;
        }

        const newNonFollowersBatch = deduplicateUsersById(nonFollowersBatch, seenNonFollowerIds);
        nonFollowers.push(...newNonFollowersBatch);
        const followingProgress = Math.min(99, 50 + Math.round(50 * (1 - 1 / (1 + checkedCount / 150))));

        setState(prevState =>
          prevState.status === "scanning"
            ? {
                ...prevState,
                results: newNonFollowersBatch.length > 0 ? [...prevState.results, ...newNonFollowersBatch] : prevState.results,
                totalScanned: checkedCount,
                percentage: followingProgress,
              }
            : prevState,
        );

        setLiveStatus({ label: t(lang, "statusCheckingFollowing"), value: ofTotal(checkedCount, totals.following) });

        return true;
      };

      const followingCompleted = await fetchList(
        "following",
        FOLLOWING_PAGE_SAFETY_LIMIT,
        checkFollowingPage,
      );
      checkScanAccount();

      if (!followingCompleted && checkedCount === 0) {
        setState(prevState =>
          prevState.status === "scanning" ? { ...prevState, isScanningActive: false } : prevState,
        );
        setToast({
          show: true,
          text: t(lang, "scanFailedFollowing"),
          sticky: true,
        });
        return;
      }

      const scanIsComplete = followingCompleted;

      if (scanIsComplete || nonFollowers.length > 0) {
        saveCachedScanResults(nonFollowers, viewerId);
        setCachedScan({ results: nonFollowers, timestamp: Date.now() });
      }

      setState(prevState => {
        if (prevState.status !== "scanning") {
          return prevState;
        }
        return {
          ...prevState,
          percentage: 100,
          scanIncomplete: !scanIsComplete,
          isScanningActive: false,
          results: nonFollowers,
          totalScanned: checkedCount,
        };
      });

      setToast({
        show: true,
        text: scanIsComplete
          ? t(lang, "scanCompleted")
          : t(lang, "partialScanInterrupted", checkedCount),
        sticky: !scanIsComplete,
      });
    };
    // Sleeps in one-second steps so Stop takes effect within a second.
    const stoppableSleep = async (ms: number) => {
      for (let left = ms; left > 0; left -= 1000) {
        checkStopped();
        checkScanAccount();
        await sleep(Math.min(1000, left));
      }
      checkStopped();
    };

    // Adaptive pace of the few-in-common requests: `slowdown` multiplies every
    // wait, doubles when Instagram rate-limits and eases back after a clean
    // stretch.
    let slowdown = 1;
    let requestsSinceRateLimit = 0;
    const adaptPace = (hitsBefore: number) => {
      if (rateLimitHits > hitsBefore) {
        slowdown = Math.min(MUTUAL_MAX_SLOWDOWN, slowdown * 2);
        requestsSinceRateLimit = 0;
        return;
      }
      requestsSinceRateLimit++;
      if (slowdown > 1 && requestsSinceRateLimit >= MUTUAL_SPEEDUP_AFTER) {
        slowdown = Math.max(1, slowdown / 2);
        requestsSinceRateLimit = 0;
      }
    };

    const paceMutualLookup = async (lookupsDone: number) => {
      while (scanningPausedRef.current) {
        await stoppableSleep(1000);
      }
      checkStopped();
      if (lookupsDone === 0) {
        return;
      }
      await stoppableSleep(
        slowdown *
          (MIN_TIME_BETWEEN_MUTUAL_LOOKUPS + Math.random() * (MAX_TIME_BETWEEN_MUTUAL_LOOKUPS - MIN_TIME_BETWEEN_MUTUAL_LOOKUPS)),
      );
      if (lookupsDone % MUTUAL_LOOKUPS_BEFORE_LONG_SLEEP === 0) {
        const longSleep = slowdown * MUTUAL_LONG_SLEEP_MS * (0.75 + Math.random() * 0.5);
        setLiveStatus({ label: t(lang, "statusPause"), value: `${Math.round(longSleep / 1000)}s` });
        await stoppableSleep(longSleep);
      }
    };

    // "Few in common": for every account you follow, how many of the accounts
    // you follow also follow it. Lookups are cached per account, so a run that
    // stops (per-run cap, throttling, closed tab) resumes where it left off.
    const scanMutuals = async () => {
      const whitelistedIds = new Set(loadWhitelist().map(u => u.id));

      // Phase 1: the viewer's following list. The index (whitelisted accounts
      // included) is what the double-check matches followers against.
      const following: UserNode[] = [];
      const followingIndex = createFollowerIndex();
      const seenIds = new Set<string>();
      const addFollowing = (pageUsers: readonly RawFriendshipUser[]) => {
        pageUsers.forEach(u => addFollowerToIndex(followingIndex, u));
        following.push(...deduplicateUsersById(pageUsers.map(u => rawFriendshipUserToUserNode(u, false)), seenIds));
      };
      let followingCompleted: boolean;
      const cachedFollowing = loadFollowingCache(viewerId);
      if (cachedFollowing !== null) {
        addFollowing(cachedFollowing.users);
        followingCompleted = true;
        setToast({
          show: true,
          text: t(lang, "usingCachedFollowing", Math.round((Date.now() - cachedFollowing.timestamp) / 60000), following.length),
        });
      } else {
        const rawFollowing: RawFriendshipUser[] = [];
        followingCompleted = await fetchList("following", FOLLOWING_PAGE_SAFETY_LIMIT, async pageUsers => {
          rawFollowing.push(...pageUsers);
          addFollowing(pageUsers);
          setState(prevState =>
            prevState.status === "scanning"
              ? { ...prevState, percentage: Math.min(9, Math.round(10 * (1 - 1 / (1 + following.length / 300)))) }
              : prevState,
          );
          setLiveStatus({ label: t(lang, "statusFollowing"), value: ofTotal(following.length, totals.following) });
          return true;
        });
        if (followingCompleted) {
          saveFollowingCache(rawFollowing, viewerId);
        }
      }
      checkScanAccount();

      if (!followingCompleted && following.length === 0) {
        setState(prevState =>
          prevState.status === "scanning" ? { ...prevState, isScanningActive: false } : prevState,
        );
        setToast({ show: true, text: t(lang, "scanFailedFollowing"), sticky: true });
        return;
      }

      // Phase 1b: your followers, to flag who follows you back (the "only who
      // doesn't follow you" filter). Cached in this tab like the following list.
      let followerIndex = loadFollowersCache(viewerId);
      if (followerIndex === null) {
        const index = createFollowerIndex();
        let loaded = 0;
        const followersCompleted = await fetchList("followers", FOLLOWERS_PAGE_SAFETY_LIMIT, async pageUsers => {
          pageUsers.forEach(u => addFollowerToIndex(index, u));
          loaded += pageUsers.length;
          setLiveStatus({ label: t(lang, "statusFollowers"), value: ofTotal(loaded, totals.followers) });
          return true;
        });
        checkScanAccount();
        if (followersCompleted) {
          saveFollowersCache(index, viewerId);
          followerIndex = index;
        } else {
          setToast({ show: true, text: t(lang, "followersLoadFailed") });
        }
      }
      const followersKnown = followerIndex !== null;
      if (followerIndex !== null) {
        const index = followerIndex;
        following.forEach((u, i) => {
          following[i] = { ...u, follows_viewer: index.ids.has(u.id) || index.usernames.has(u.username.trim().toLowerCase()) };
        });
      }

      // Phase 2: per account not already settled in the cache, one
      // mutual-followers lookup, then, when Instagram reports
      // MUTUALS_VERIFY_UP_TO or fewer, a double-check against the account's
      // own followers list. Every checked account goes into the results; the
      // sidebar selector decides how many in common are shown. Each result
      // stands on its own, so a partial following list or a capped run is
      // still correct for what was checked.
      const cache = loadMutualsCache(viewerId);
      const needsDoubleCheck = (info: MutualInfo) =>
        info.verified !== true && !info.capped && info.count <= MUTUALS_VERIFY_UP_TO;
      const isSettled = (u: UserNode) => u.id in cache && !needsDoubleCheck(cache[u.id]);
      const candidates = following.filter(u => !whitelistedIds.has(u.id));
      const checkedUsers: UserNode[] = candidates.filter(isSettled);
      const toCheck = candidates.filter(u => !isSettled(u));
      // Instagram's following list comes newest follow first; checking from
      // the other end shows the accounts followed longest ago (the ones due
      // for an unfollow) first.
      toCheck.reverse();
      const total = candidates.length;
      let checked = total - toCheck.length;
      const progress = () => Math.min(99, 10 + Math.round((89 * checked) / Math.max(1, total)));

      setState(prevState =>
        prevState.status === "scanning"
          ? {
              ...prevState,
              results: [...checkedUsers],
              mutuals: { ...cache },
              followersKnown,
              followingTotal: total,
              totalScanned: checked,
              percentage: progress(),
            }
          : prevState,
      );

      let requests = 0;
      let stopReason: "throttled" | "user" | null = null;

      // Rest between batches, counting down; Pause stops the clock.
      const restBetweenBatches = async () => {
        let msLeft = MUTUAL_BATCH_PAUSE_MS * (0.8 + Math.random() * 0.4);
        while (msLeft > 0) {
          checkScanAccount();
          checkStopped();
          if (!scanningPausedRef.current) {
            const minutes = Math.floor(msLeft / 60000);
            const seconds = Math.floor((msLeft % 60000) / 1000);
            setLiveStatus({ label: t(lang, "statusBatchRest"), value: `${minutes}:${String(seconds).padStart(2, "0")}` });
            msLeft -= 1000;
          }
          await sleep(1000);
        }
      };

      // Paced, retried request; every MUTUAL_REQUESTS_PER_BATCH requests the
      // scan rests, then goes on by itself.
      async function paced<T>(label: string, run: () => Promise<T>): Promise<RetryResult<T>> {
        if (requests >= MUTUAL_REQUESTS_PER_BATCH) {
          await restBetweenBatches();
          requests = 0;
        }
        await paceMutualLookup(requests);
        const hitsBefore = rateLimitHits;
        const result = await withRetry(label, run);
        checkScanAccount();
        adaptPace(hitsBefore);
        requests++;
        return result;
      }

      type DoubleCheck =
        | { readonly kind: "done"; readonly info: MutualInfo }
        | { readonly kind: "skip" }
        | { readonly kind: "stop" };

      // Walks the account's followers and collects the ones you follow,
      // stopping as soon as there are more than MUTUALS_VERIFY_UP_TO.
      const doubleCheck = async (user: UserNode, knownUsernames: readonly string[]): Promise<DoubleCheck> => {
        const found = new Map<string, string>(knownUsernames.map(name => [name.toLowerCase(), name]));
        const finish = (capped: boolean, partial: boolean): DoubleCheck => {
          const names = Array.from(found.values());
          return {
            kind: "done",
            info: {
              count: names.length,
              capped,
              usernames: names.slice(0, MUTUAL_NAMES_KEPT),
              checkedAt: Date.now(),
              limit: MUTUALS_LOOKUP_MAX,
              verified: true,
              partial,
            },
          };
        };
        let maxId: string | undefined;
        for (let pageNumber = 1; ; pageNumber++) {
          setLiveStatus({ label: t(lang, "statusDoubleCheck", user.username), value: t(lang, "statusPage", pageNumber) });
          const result = await paced(`followers of ${user.username}`, () =>
            fetchFriendshipsPage("followers", maxId, timings.usersPerSearchCycle, user.id),
          );
          if (!result.ok) {
            return result.blocked ? { kind: "stop" } : { kind: "skip" };
          }
          const pageUsers = result.value.users ?? [];
          for (const follower of pageUsers) {
            if (isUserInFollowerIndex(followingIndex, follower)) {
              found.set(follower.username.toLowerCase(), follower.username);
            }
          }
          if (found.size > MUTUALS_VERIFY_UP_TO) {
            return finish(true, false);
          }
          const nextMaxId = result.value.next_max_id;
          const hasMore = Boolean(nextMaxId) && result.value.has_more !== false && pageUsers.length > 0;
          if (!hasMore) {
            return finish(false, false);
          }
          if (pageNumber >= MUTUALS_VERIFY_MAX_PAGES || nextMaxId === maxId) {
            return finish(false, true);
          }
          maxId = nextMaxId;
        }
      };

      try {
        for (const user of toCheck) {
          const cached = user.id in cache ? cache[user.id] : undefined;
          let info: MutualInfo;
          let knownUsernames: readonly string[];
          if (cached !== undefined) {
            // Looked up by an earlier run that had no double-check: only the
            // double-check is missing.
            info = cached;
            knownUsernames = cached.usernames;
          } else {
            const lookup = await paced(`mutual_followers ${user.username}`, () =>
              fetchMutualFollowers(user.id, MUTUALS_LOOKUP_MAX, MUTUAL_NAMES_KEPT),
            );
            if (!lookup.ok) {
              if (lookup.blocked) {
                stopReason = "throttled";
                break;
              }
              // Not retryable (e.g. the account no longer exists): leave it unchecked.
              continue;
            }
            info = {
              count: lookup.value.count,
              capped: lookup.value.capped,
              usernames: lookup.value.usernames,
              checkedAt: Date.now(),
              limit: MUTUALS_LOOKUP_MAX,
            };
            knownUsernames = lookup.value.allUsernames;
          }
          if (needsDoubleCheck(info)) {
            if (cached === undefined) {
              // Kept unsettled, so a run stopped mid double-check does not
              // repeat this lookup next time.
              cache[user.id] = info;
              saveMutualsCache(cache, viewerId);
            }
            const verdict = await doubleCheck(user, knownUsernames);
            if (verdict.kind === "stop") {
              stopReason = "throttled";
              break;
            }
            if (verdict.kind === "skip") {
              continue;
            }
            info = verdict.info;
          }
          const settled = info;
          cache[user.id] = settled;
          saveMutualsCache(cache, viewerId);
          checked++;
          checkedUsers.push(user);
          setState(prevState =>
            prevState.status === "scanning"
              ? {
                  ...prevState,
                  results: [...prevState.results, user],
                  mutuals: { ...prevState.mutuals, [user.id]: settled },
                  totalScanned: checked,
                  percentage: progress(),
                }
              : prevState,
          );
          setLiveStatus({ label: t(lang, "statusInCommon") + (slowdown > 1 ? t(lang, "statusSlower", slowdown) : ""), value: ofTotal(checked, total) });
        }

      } catch (error) {
        if (error !== scanStoppedByUser) {
          throw error;
        }
        stopReason = "user";
      }

      const pending = total - checked;
      setState(prevState =>
        prevState.status === "scanning"
          ? {
              ...prevState,
              percentage: 100,
              isScanningActive: false,
              results: checkedUsers,
              mutualsPending: pending,
              totalScanned: checked,
            }
          : prevState,
      );
      setToast({
        show: true,
        text: stopReason === "throttled"
          ? t(lang, "mutualScanStopped")
          : stopReason === "user"
          ? t(lang, "mutualScanStoppedByUser", checked, total)
          : pending > 0
          ? t(lang, "mutualBatchDone", pending)
          : t(lang, "mutualScanCompleted", checked),
        sticky: stopReason === "throttled",
      });
    };

    (state.mode === "few_mutuals" ? scanMutuals() : scan()).catch(error => {
      if (error !== scanAccountChanged) {
        throw error;
      }
      scanningPausedRef.current = false;
      setScanningPaused(false);
      setCachedScan(loadCachedScanResults());
      setState({ status: "initial" });
      setToast({ show: true, text: t(lang, "scanAccountChanged"), sticky: true });
    });
    // Dependency array not entirely legit, but works this way. TODO: Find a way to fix.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.status]);

  useEffect(() => {
    const unfollow = async () => {
      if (state.status !== "unfollowing" || isLocalPreview) {
        return;
      }

      const blockedUntil = getBlockedUntil();
      if (blockedUntil > Date.now()) {
        setToast({
          show: true,
          text: t(lang, "rateLimitPause", Math.ceil((blockedUntil - Date.now()) / 1000)),
          sticky: true,
        });
        setState(prevState => (prevState.status === "unfollowing" ? { ...prevState, aborted: true } : prevState));
        return;
      }

      const csrftoken = getCookie("csrftoken");
      if (csrftoken === null) {
        throw new Error("csrftoken cookie is null");
      }

      // Daily cap per account, counted across runs from the unfollow history.
      const viewerId = getCookie("ds_user_id");
      const dailyLimit = timings.dailyUnfollowLimit ?? DEFAULT_DAILY_UNFOLLOW_LIMIT;
      const unfollowedToday = () => countUnfollowsSince(startOfToday(), viewerId);

      let counter = 0;
      for (const user of state.selectedResults) {
        counter += 1;
        // Fix: Changed from Math.floor to Math.round to ensure progress reaches 100%
        // Math.floor would leave progress at 99% when near completion
        const percentage = Math.round((counter / state.selectedResults.length) * 100);
        const doneToday = unfollowedToday();
        if (dailyLimit > 0 && doneToday >= dailyLimit) {
          setToast({ show: true, text: t(lang, "dailyLimitReached", doneToday), sticky: true });
          setState(prevState => (prevState.status === "unfollowing" ? { ...prevState, aborted: true } : prevState));
          break;
        }
        setLiveStatus({
          label: t(lang, "statusUnfollowing"),
          value: `${counter}/${state.selectedResults.length}` + (dailyLimit > 0 ? t(lang, "statusToday", `${doneToday}/${dailyLimit}`) : ""),
        });
        try {
          const result = await unfollowUser(user, csrftoken);
          const success = result.outcome === "unfollowed";
          if (success) {
            removeFromFollowingCache(user.id);
            applyUnfollowToMutualsCache(user);
            recordUnfollow(user, viewerId);
          }
          const isActionBlocked = result.outcome === "blocked";
          if (!success) {
            console.warn(`Unfollow for ${user.username} not confirmed: ${result.detail}`);
          }
          setState(prevState => {
            if (prevState.status !== "unfollowing") {
              return prevState;
            }
            return {
              ...prevState,
              percentage,
              unfollowLog: [
                ...prevState.unfollowLog,
                {
                  user,
                  unfollowedSuccessfully: success,
                },
              ],
            };
          });

          if (isActionBlocked) {
            setBlockedUntil(Date.now() + BLOCKED_COOLDOWN_MS);
            setToast({
              show: true,
              text: t(lang, "actionBlockedWarning"),
              sticky: true,
            });
            setState(prevState => (prevState.status === "unfollowing" ? { ...prevState, aborted: true } : prevState));
            break;
          }
        } catch (e) {
          console.error(e);
          setState(prevState => {
            if (prevState.status !== "unfollowing") {
              return prevState;
            }
            return {
              ...prevState,
              percentage,
              unfollowLog: [
                ...prevState.unfollowLog,
                {
                  user,
                  unfollowedSuccessfully: false,
                },
              ],
            };
          });
        }
        // If unfollowing the last user in the list, no reason to wait.
        if (user === state.selectedResults[state.selectedResults.length - 1]) {
          break;
        }
        await sleep(Math.floor(Math.random() * (timings.timeBetweenUnfollows * 1.2 - timings.timeBetweenUnfollows)) + timings.timeBetweenUnfollows);

        if (counter % 5 === 0) {
          setLiveStatus({ label: t(lang, "statusPause"), value: `${Math.round(timings.timeToWaitAfterFiveUnfollows / 60000)}min` });
          await sleep(timings.timeToWaitAfterFiveUnfollows);
        }
      }
    };
    unfollow();
    // Dependency array not entirely legit, but works this way. TODO: Find a way to fix.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.status]);

  let markup: React.JSX.Element;
  switch (state.status) {
    case "initial":
      markup = <NotSearching onScan={() => onScan("non_followers")} onScanMutuals={() => onScan("few_mutuals")} lang={lang} cachedScan={cachedScan} onLoadCached={onLoadCached} accountLabel={accountLabel}></NotSearching>;
      break;

    case "scanning": {
      markup = <Searching
        state={state}
        handleScanFilter={handleScanFilter}
        toggleUser={toggleUser}
        pauseScan={pauseScan}
        stopScan={stopScan}
        setState={setState}
        scanningPaused={scanningPaused}
        UserCheckIcon={UserCheckIcon}
        UserUncheckIcon={UserUncheckIcon}
        lang={lang}
        status={liveStatus}
      ></Searching>;
      break;
    }

    case "unfollowing":
      markup = <Unfollowing
        state={state}
        handleUnfollowFilter={handleUnfollowFilter}
        lang={lang}
        status={liveStatus}
      ></Unfollowing>;
      break;

    default:
      assertUnreachable(state);
  }

  const showScanWarning = state.status === "scanning" && state.results.length === 0;

  return (
    <main id="main" role="main" className={`iu ${showScanWarning ? "has-scan-warning" : ""}`} data-theme={theme}>
      <section className="overlay">
        <Toolbar
          state={state}
          setState={setState}
          isActiveProcess={isActiveProcess}
          toggleAllUsers={toggleAllUsers}
          toggleCurrentePageUsers={toggleCurrentePageUsers}
          setTimings={setTimings}
          currentTimings={timings}
          whitelistedUsers={state.status === "scanning" ? state.whitelistedResults : loadWhitelist()}
          onWhitelistUpdate={onWhitelistUpdate}
          lang={lang}
          onLanguageChange={handleLanguageChange}
          theme={theme}
          onThemeChange={handleThemeChange}
        ></Toolbar>

        {markup}

        {toast.show && <Toast show={toast.show} message={toast.text} onClose={() => setToast({ show: false })} />}
      </section>
    </main>
  );
}

if (location.hostname !== INSTAGRAM_HOSTNAME && !isLocalPreview) {
  alert("Can be used only on Instagram routes");
} else {
  document.title = "InstagramUnfollowers";
  document.body.innerHTML = "";
  render(<App />, document.body);
}
