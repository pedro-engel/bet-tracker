using { BetTrackerService } from './user-service';

// ──────────────────────────────────────────────────────────────────────────
// Authorization model (separated from the service definition).
//
// Local-only setup: in development, a mocked user carries attr.userId holding
// its Users.ID; $user.userId is used for owner scoping. In production no dev
// auth is configured, so CAP falls back to jwt and fails closed.
//
// Ownership: a user may only touch their own Users row, Bankrolls, Bets and
// Selections. Lookups are shared — readable by any authenticated user, and
// writable only by admins.
// ──────────────────────────────────────────────────────────────────────────

annotate BetTrackerService with @(requires: 'authenticated-user');

// Each user sees only their own user record (admins see all)
annotate BetTrackerService.Users with @(restrict: [
  { grant: '*', to: 'admin' },
  { grant: ['READ', 'UPDATE'], where: 'ID = $user.userId' },
]);

// Bankrolls belong to a user
annotate BetTrackerService.Bankrolls with @(restrict: [
  { grant: '*', to: 'admin' },
  { grant: '*', where: 'user_ID = $user.userId' },
]);

// Bets belong to a user
annotate BetTrackerService.Bets with @(restrict: [
  { grant: '*', to: 'admin' },
  { grant: '*', where: 'user_ID = $user.userId' },
]);

// Selections are owned via their parent bet
annotate BetTrackerService.Selections with @(restrict: [
  { grant: '*', to: 'admin' },
  { grant: '*', where: 'exists bet[user_ID = $user.userId]' },
]);

// Shared lookups: any authenticated user may read; only admins may change them
annotate BetTrackerService.Bookmakers   with @(restrict: [
  { grant: 'READ' }, { grant: 'WRITE', to: 'admin' } ]);
annotate BetTrackerService.Tipsters     with @(restrict: [
  { grant: 'READ' }, { grant: 'WRITE', to: 'admin' } ]);
annotate BetTrackerService.Teams        with @(restrict: [
  { grant: 'READ' }, { grant: 'WRITE', to: 'admin' } ]);
annotate BetTrackerService.Competitions with @(restrict: [
  { grant: 'READ' }, { grant: 'WRITE', to: 'admin' } ]);
annotate BetTrackerService.Sports       with @(restrict: [
  { grant: 'READ' }, { grant: 'WRITE', to: 'admin' } ]);
annotate BetTrackerService.MarketTypes  with @(restrict: [
  { grant: 'READ' }, { grant: 'WRITE', to: 'admin' } ]);
annotate BetTrackerService.Matches      with @(restrict: [
  { grant: 'READ' }, { grant: 'WRITE', to: 'admin' } ]);
