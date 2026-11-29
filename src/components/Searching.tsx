import React from "react";
import { assertUnreachable, getCurrentPageUnfollowers, getMaxPage, getUsersForDisplay, hasAtMostMutuals, isWithoutProfilePicture } from "../utils/utils";
import { State } from "../model/state";
import { UserNode } from "../model/user";
import { MutualInfo } from "../model/mutual-info";
import { FEW_MUTUALS_THRESHOLD, MUTUAL_NAMES_SHOWN, MUTUALS_LOOKUP_MAX, MUTUALS_VERIFY_MAX_PAGES } from "../constants/constants";
import { loadUnfollowHistory, saveWhitelist } from "../utils/whitelist-manager";
import { Language, t } from "../utils/i18n";
import { LiveStatus, ScanStatus } from "./ScanStatus";


export interface SearchingProps {
  state: State;
  setState: (state: State) => void;
  scanningPaused: boolean;
  pauseScan: () => void;
  stopScan?: () => void;
  handleScanFilter: (e: React.ChangeEvent<HTMLInputElement>) => void;
  toggleUser: (checked: boolean, user: UserNode) => void;
  UserCheckIcon: React.FC;
  UserUncheckIcon: React.FC;
  lang: Language;
  status?: LiveStatus | null;
}

const formatMutuals = (info: MutualInfo, lang: Language): string => {
  if (info.count === 0 && !info.capped) {
    return t(lang, "mutualsNone");
  }
  const shown = info.usernames.slice(0, MUTUAL_NAMES_SHOWN);
  const names = shown.join(", ");
  const others = info.count - shown.length;
  if (others <= 0 && !info.capped) {
    return t(lang, "mutualsWith", names);
  }
  return t(lang, "mutualsWithMore", names, info.capped ? `${others}+` : others);
};

export const Searching = ({
  state,
  setState,
  scanningPaused,
  pauseScan,
  stopScan,
  handleScanFilter,
  toggleUser,
  UserCheckIcon,
  UserUncheckIcon,
  lang,
  status,
}: SearchingProps) => {
  // When each listed account was unfollowed before (so it was followed again),
  // from this Instagram account's unfollow history.
  const [unfollowedAt] = React.useState(() => new Map(loadUnfollowHistory().map(record => [record.id, record.at] as const)));

  if (state.status !== "scanning") {
    return null;
  }

  const unfollowedBeforeLabel = (userId: string): string | null => {
    const at = unfollowedAt.get(userId);
    return at === undefined ? null : t(lang, "unfollowedBefore", new Date(at).toLocaleDateString(lang));
  };

  const usersForDisplay = getUsersForDisplay(
    state.results,
    state.whitelistedResults,
    state.currentTab,
    state.searchTerm,
    state.filter,
    state.mutuals,
  );
  const isMutualsMode = state.mode === "few_mutuals";
  const maxMutuals = state.filter.maxMutuals ?? FEW_MUTUALS_THRESHOLD;
  const setMaxMutuals = (value: number) => {
    if (value === maxMutuals) {
      return;
    }
    if (state.selectedResults.length > 0 && !confirm("Changing filter options will clear selected users")) {
      return;
    }
    setState({
      ...state,
      page: 1,
      selectedResults: [],
      filter: { ...state.filter, maxMutuals: value },
    });
  };
  let currentLetter = "";

  const onNewLetter = (firstLetter: string) => {
    currentLetter = firstLetter;
    return <div className="alphabet-character">{currentLetter}</div>;
  };

  const handleSelectedWhitelistAction = () => {
    if (state.selectedResults.length === 0) {
      return;
    }

    let whitelistedResults: readonly UserNode[] = [];

    switch (state.currentTab) {
      case "non_whitelisted": {
        const existingIds = new Set(state.whitelistedResults.map(user => user.id));
        const usersToAdd = state.selectedResults.filter(user => !existingIds.has(user.id));
        whitelistedResults = [...state.whitelistedResults, ...usersToAdd];
        break;
      }

      case "whitelisted": {
        const selectedIds = new Set(state.selectedResults.map(user => user.id));
        whitelistedResults = state.whitelistedResults.filter(user => !selectedIds.has(user.id));
        break;
      }

      default:
        assertUnreachable(state.currentTab);
    }

    saveWhitelist(whitelistedResults);
    setState({
      ...state,
      whitelistedResults,
      selectedResults: [],
    });
  };

  // The whole window scrolls (the sidebar is sticky), so a new page would
  // otherwise open at the scroll position of the previous one.
  const goToPage = (page: number) => {
    setState({ ...state, page });
    window.scrollTo({ top: 0 });
  };

  return (
    <section className="workspace-layout">
      <aside className="app-sidebar">
        <div className="sidebar-content">
          <div className="panel-heading">
            <span>{isMutualsMode ? t(lang, "fewMutuals") : t(lang, "scanner")}</span>
            <strong>{state.percentage}%</strong>
          </div>
          <ScanStatus status={status} />
          <menu className="sidebar-filters-grid">
            <p>{t(lang, "filters")}</p>
            <label className="badge m-small">
              <input
                type="checkbox"
                name="showVerified"
                checked={state.filter.showVerified}
                onChange={handleScanFilter}
              />
              &nbsp;{t(lang, "verified")}
            </label>
            <label className="badge m-small">
              <input
                type="checkbox"
                name="showPrivate"
                checked={state.filter.showPrivate}
                onChange={handleScanFilter}
              />
              &nbsp;{t(lang, "private")}
            </label>
            <label className="badge m-small">
              <input
                type="checkbox"
                name="showWithOutProfilePicture"
                checked={state.filter.showWithOutProfilePicture}
                onChange={handleScanFilter}
              />
              &nbsp;{t(lang, "noPic")}
            </label>
            {isMutualsMode && state.followersKnown === true && (
              <label className="badge m-small only-non-followers">
                <input
                  type="checkbox"
                  name="onlyNonFollowers"
                  checked={state.filter.onlyNonFollowers === true}
                  onChange={handleScanFilter}
                />
                &nbsp;{t(lang, "onlyNonFollowers", state.results.filter(u => !u.follows_viewer && hasAtMostMutuals(state.mutuals?.[u.id], maxMutuals)).length)}
              </label>
            )}
          </menu>
          {isMutualsMode && (
            <div className="mutuals-selector">
              <p>{t(lang, "mutualsMax")}</p>
              <div className="mutuals-stepper">
                <button
                  type="button"
                  aria-label="−"
                  disabled={maxMutuals === 0}
                  onClick={() => setMaxMutuals(maxMutuals === Infinity ? MUTUALS_LOOKUP_MAX : maxMutuals - 1)}
                >
                  −
                </button>
                <output aria-live="polite">{maxMutuals === Infinity ? "∞" : maxMutuals}</output>
                <button
                  type="button"
                  aria-label="+"
                  disabled={maxMutuals === Infinity}
                  onClick={() => setMaxMutuals(maxMutuals >= MUTUALS_LOOKUP_MAX ? Infinity : maxMutuals + 1)}
                >
                  +
                </button>
              </div>
            </div>
          )}

          <p className="sidebar-buttons-heading" title={t(lang, "selectHeadingHint")}>{t(lang, "selectHeading")}</p>
          <div className="sidebar-buttons-grid">
            <button
              className="button-secondary"
              disabled={Boolean(state.isScanningActive)}
              onClick={() => {
                const verifiedUsers = usersForDisplay.filter(u => u.is_verified);
                const currentIds = new Set(state.selectedResults.map(u => u.id));
                const toAdd = verifiedUsers.filter(u => !currentIds.has(u.id));
                setState({ ...state, selectedResults: [...state.selectedResults, ...toAdd] });
              }}
            >
              {t(lang, "verified")}
            </button>
            <button
              className="button-secondary"
              disabled={Boolean(state.isScanningActive)}
              onClick={() => {
                const privateUsers = usersForDisplay.filter(u => u.is_private);
                const currentIds = new Set(state.selectedResults.map(u => u.id));
                const toAdd = privateUsers.filter(u => !currentIds.has(u.id));
                setState({ ...state, selectedResults: [...state.selectedResults, ...toAdd] });
              }}
            >
              {t(lang, "private")}
            </button>
            <button
              className="button-secondary"
              disabled={Boolean(state.isScanningActive)}
              onClick={() => {
                const noPicUsers = usersForDisplay.filter(u => isWithoutProfilePicture(u));
                const currentIds = new Set(state.selectedResults.map(u => u.id));
                const toAdd = noPicUsers.filter(u => !currentIds.has(u.id));
                setState({ ...state, selectedResults: [...state.selectedResults, ...toAdd] });
              }}
            >
              {t(lang, "noPic")}
            </button>
            <button
              className="button-secondary danger-text"
              disabled={Boolean(state.isScanningActive)}
              onClick={() => setState({ ...state, selectedResults: [] })}
            >
              {t(lang, "clearSelection")}
            </button>
          </div>
          {state.selectedResults.length > 0 && (
            <button
              className="button-secondary sidebar-whitelist-action"
              onClick={handleSelectedWhitelistAction}
            >
              {state.currentTab === "non_whitelisted" ? t(lang, "addToWhitelist") : t(lang, "removeFromWhitelist")} ({state.selectedResults.length})
            </button>
          )}
          <div className="sidebar-stats metric-stack">
            <p><span>{t(lang, "displayed")}</span><strong>{usersForDisplay.length}</strong></p>
            <p><span>{t(lang, "totalScanned")}</span><strong>{state.totalScanned ?? state.results.length}</strong></p>
            <p className="whitelist-counter">
              <span>{t(lang, "whitelist")}</span><strong>★ {state.whitelistedResults.length}</strong>
            </p>
          </div>

          {!state.isScanningActive && state.results.length > 0 && (
            <div className="sidebar-summary">
              <h4>{t(lang, "scanSummary")}</h4>
              <div className="summary-grid">
                <div className="summary-item">
                  <span>{isMutualsMode ? `${t(lang, "fewMutuals")} (${maxMutuals === Infinity ? "∞" : `≤${maxMutuals}`})` : t(lang, "nonFollowers")}</span>
                  <strong>
                    {isMutualsMode
                      ? state.results.filter(u => hasAtMostMutuals(state.mutuals?.[u.id], maxMutuals)).length
                      : state.results.filter(u => !u.follows_viewer).length}
                  </strong>
                </div>
                <div className="summary-item">
                  <span>{t(lang, "verified")}</span>
                  <strong>{state.results.filter(u => u.is_verified).length}</strong>
                </div>
                <div className="summary-item">
                  <span>{t(lang, "private")}</span>
                  <strong>{state.results.filter(u => u.is_private).length}</strong>
                </div>
              </div>
            </div>
          )}
          <div className="sidebar-footer-controls">
            <button
              className="button-control button-pause"
              onClick={pauseScan}
            >
              {scanningPaused ? t(lang, "resume") : t(lang, "pause")}
            </button>
            {isMutualsMode && state.isScanningActive && stopScan && (
              <button
                className="button-control button-pause"
                title={t(lang, "stopScanHint")}
                onClick={stopScan}
              >
                {t(lang, "stopScan")}
              </button>
            )}
            <div className="sidebar-pagination">
              <div className="pagination-controls">
                <a
                  onClick={() => {
                    if (state.page - 1 > 0) {
                      goToPage(state.page - 1);
                    }
                  }}
                >
                  ❮
                </a>
                <span>
                  {state.page}/{getMaxPage(usersForDisplay)}
                </span>
                <a
                  onClick={() => {
                    if (state.page < getMaxPage(usersForDisplay)) {
                      goToPage(state.page + 1);
                    }
                  }}
                >
                  ❯
                </a>
              </div>
            </div>
          </div>
        </div>
        <button
          className="unfollow"
          disabled={state.scanIncomplete || Boolean(state.isScanningActive) || state.selectedResults.length === 0}
          title={
            state.isScanningActive
              ? t(lang, "scanInProgressWait")
              : state.scanIncomplete
              ? t(lang, "unfollowDisabledPartialScan")
              : undefined
          }
          onClick={() => {
            if (state.scanIncomplete) {
              alert(t(lang, "unfollowDisabledPartialScan"));
              return;
            }
            if (!confirm(t(lang, "unfollowConfirm"))) {
              return;
            }
            //TODO TEMP until types are properly fixed
            // @ts-ignore
            setState(prevState => {
              if (prevState.status !== "scanning") {
                return prevState;
              }
              if (prevState.selectedResults.length === 0) {
                alert(t(lang, "selectAtLeastOneUser"));
                return prevState;
              }
              const newState: State = {
                ...prevState,
                status: "unfollowing",
                percentage: 0,
                unfollowLog: [],
                filter: {
                  showSucceeded: true,
                  showFailed: true,
                },
              };
              return newState;
            });
          }}
        >
          {t(lang, "unfollowCount", state.selectedResults.length)}
        </button>
      </aside>
      <article className="results-container">
        {isMutualsMode && !state.isScanningActive && (state.mutualsPending ?? 0) > 0 && (
          <div className="scan-warning-banner scan-info-banner" role="status">
            <span>{t(lang, "mutualPendingBanner", state.totalScanned ?? 0, state.followingTotal ?? 0)}</span>
          </div>
        )}
        {state.scanIncomplete && (
          <div className="scan-warning-banner scan-incomplete-banner" role="alert">
            <span>{t(lang, "partialScanWarning")}</span>
          </div>
        )}
        <nav className="tabs-container">
          <button
            type="button"
            className={`tab ${state.currentTab === "non_whitelisted" ? "tab-active" : ""}`}
            onClick={() => {
              if (state.currentTab === "non_whitelisted") {
                return;
              }
              setState({
                ...state,
                currentTab: "non_whitelisted",
                page: 1,
              });
            }}
          >
            {t(lang, "nonWhitelistedTab")}
          </button>
          <button
            type="button"
            className={`tab ${state.currentTab === "whitelisted" ? "tab-active" : ""}`}
            onClick={() => {
              if (state.currentTab === "whitelisted") {
                return;
              }
              setState({
                ...state,
                currentTab: "whitelisted",
                page: 1,
              });
            }}
          >
            {t(lang, "whitelistedTab")}
          </button>
        </nav>
        {getCurrentPageUnfollowers(usersForDisplay, state.page).map(user => {
          const firstLetter = user.username.substring(0, 1).toUpperCase();
          return (
            <React.Fragment key={user.id}>
              {firstLetter !== currentLetter && onNewLetter(firstLetter)}
              <label className="result-item">
                <div className="flex grow align-center">
                  <div
                    className="avatar-container"
                    onClick={(e: React.MouseEvent<HTMLDivElement>) => {
                      // Prevent selecting result when trying to add to whitelist.
                      e.preventDefault();
                      e.stopPropagation();
                      let whitelistedResults: readonly UserNode[] = [];
                      switch (state.currentTab) {
                        case "non_whitelisted":
                          whitelistedResults = [...state.whitelistedResults, user];
                          break;

                        case "whitelisted":
                          whitelistedResults = state.whitelistedResults.filter(
                            result => result.id !== user.id,
                          );
                          break;

                        default:
                          assertUnreachable(state.currentTab);
                      }
                      saveWhitelist(whitelistedResults);
                      setState({ ...state, whitelistedResults });
                    }}
                  >
                    <img
                      className="avatar"
                      alt={user.username}
                      src={user.profile_pic_url}
                    />
                    <span className="avatar-icon-overlay-container">
                      {state.currentTab === "non_whitelisted" ? (
                        <UserCheckIcon />
                      ) : (
                        <UserUncheckIcon />
                      )}
                    </span>
                  </div>
                  <div className="flex column m-medium">
                    <span className="username-line">
                      <a
                        className="fs-xlarge"
                        target="_blank"
                        href={`/${user.username}`}
                        rel="noreferrer"
                      >
                        {user.username}
                      </a>
                      {user.is_verified && <span className="verified-badge">✔</span>}
                    </span>
                    <span className="fs-medium">{user.full_name}</span>
                    {isMutualsMode && state.mutuals?.[user.id] !== undefined && (
                      <span className="fs-medium mutuals-line">
                        {formatMutuals(state.mutuals[user.id], lang)}
                        {state.mutuals[user.id].partial === true && t(lang, "mutualsPartial", MUTUALS_VERIFY_MAX_PAGES * 25)}
                      </span>
                    )}
                    {isMutualsMode && user.follows_viewer && (
                      <span className="fs-medium follows-you">{t(lang, "followsYou")}</span>
                    )}
                    {unfollowedBeforeLabel(user.id) !== null && (
                      <span className="fs-medium unfollowed-before">{unfollowedBeforeLabel(user.id)}</span>
                    )}
                  </div>
                  {user.is_private && (
                    <div className="flex justify-center w-100">
                      <span className="private-indicator">{t(lang, "private")}</span>
                    </div>
                  )}
                </div>
                <div className="flex align-center gap-small">
                  <input
                    className="account-checkbox"
                    type="checkbox"
                    disabled={Boolean(state.isScanningActive)}
                    checked={state.selectedResults.some(result => result.id === user.id)}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => toggleUser(e.currentTarget.checked, user)}
                  />
                </div>
              </label>
            </React.Fragment>
          );
        })}
      </article>
    </section>
  );
};
