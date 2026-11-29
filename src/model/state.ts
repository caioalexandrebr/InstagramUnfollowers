import { UserNode } from "./user";
import { ScanningTab } from "./scanning-tab";
import { ScanningFilter } from "./scanning-filter";
import { UnfollowLogEntry } from "./unfollow-log-entry";
import { UnfollowFilter } from "./unfollow-filter";
import { MutualInfo, ScanMode } from "./mutual-info";

type ScanningState = {
  readonly status: 'scanning';
  readonly page: number;
  readonly currentTab: ScanningTab;
  readonly searchTerm: string;
  readonly percentage: number;
  readonly results: readonly UserNode[];
  readonly whitelistedResults: readonly UserNode[];
  readonly selectedResults: readonly UserNode[];
  readonly filter: ScanningFilter;
  readonly scanIncomplete?: boolean;
  readonly isScanningActive?: boolean;
  readonly totalScanned?: number;
  // Absent means "non_followers", the original scan.
  readonly mode?: ScanMode;
  // few_mutuals mode: lookup result per account id, and how many followed
  // accounts are still unchecked when a run stops at its per-run cap.
  readonly mutuals?: Readonly<Record<string, MutualInfo>>;
  readonly mutualsPending?: number;
  readonly followingTotal?: number;
  // few_mutuals mode: whether your followers list loaded, so "follows you"
  // is known for every result (the "only who doesn't follow you" filter).
  readonly followersKnown?: boolean;
};

type UnfollowingState = {
  readonly status: 'unfollowing';
  readonly searchTerm: string;
  readonly percentage: number;
  readonly selectedResults: readonly UserNode[];
  readonly unfollowLog: readonly UnfollowLogEntry[];
  readonly filter: UnfollowFilter;
  // Set when the queue stopped early (action block / cooldown) so the UI does
  // not keep claiming a run is in progress.
  readonly aborted?: boolean;
};

//TODO THIS TYPE OF MULTIPLE STATE NEEDS TO BE SEPARETED IN DIFFERENT FILES ASAP (Global state,unfollowing state, scanning state etc...)
export type State = { readonly status: 'initial' } | ScanningState | UnfollowingState;
