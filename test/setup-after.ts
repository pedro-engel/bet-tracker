import cds from '@sap/cds';

// Runs in each test worker's process (unlike globalSetup, which runs in a
// separate process). Existing integration tests exercise business logic, not
// authorization, so default unauthenticated requests to a privileged user.
// Dedicated authorization tests pass explicit users to override this.
(cds as any).User.default = (cds as any).User.Privileged;
