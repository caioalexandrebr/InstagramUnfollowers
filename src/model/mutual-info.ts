export interface MutualInfo {
  // Number of accounts you follow that also follow this account. When `capped`
  // is true the lookup stopped early and the real number is higher.
  readonly count: number;
  readonly capped: boolean;
  readonly usernames: readonly string[];
  readonly checkedAt: number;
  // MUTUALS_LOOKUP_MAX at lookup time. Missing on entries from older builds.
  readonly limit?: number;
  // True once the count was double-checked against the account's own
  // followers list (only done for MUTUALS_VERIFY_UP_TO or fewer).
  readonly verified?: boolean;
  // The double-check stopped after MUTUALS_VERIFY_MAX_PAGES pages, so `count`
  // covers only the first followers of a large account.
  readonly partial?: boolean;
}

export type ScanMode = "non_followers" | "few_mutuals";
