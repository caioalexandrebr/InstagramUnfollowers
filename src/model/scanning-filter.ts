export interface ScanningFilter {
  readonly showVerified: boolean;
  readonly showPrivate: boolean;
  readonly showWithOutProfilePicture: boolean;
  // few_mutuals mode only: show accounts with at most this many in common.
  readonly maxMutuals?: number;
}
