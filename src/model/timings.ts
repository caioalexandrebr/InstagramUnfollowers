export interface Timings {
  timeBetweenSearchCycles: number;
  timeToWaitAfterFiveSearchCycles: number;
  timeBetweenUnfollows: number;
  timeToWaitAfterFiveUnfollows: number;
  usersPerSearchCycle?: number;
  // Unfollows per account per day before the queue stops; 0 = no limit.
  // Missing means DEFAULT_DAILY_UNFOLLOW_LIMIT.
  dailyUnfollowLimit?: number;
}
