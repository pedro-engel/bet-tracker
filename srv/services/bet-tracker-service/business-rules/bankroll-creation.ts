// Domain rule for initialising a bankroll's capital on creation.
// A new bankroll's running balance (currentCapital) must start at its
// initialCapital, otherwise profit/progression is computed off a wrong base.

type BankrollDraft = {
  initialCapital?: number | string | null;
  currentCapital?: number | string | null;
};

const BankrollCreation = {
  // Mutates the incoming bankroll data so currentCapital mirrors initialCapital
  // unless the caller explicitly provided a currentCapital.
  applyInitialCapital(data: BankrollDraft): void {
    const initial = Number(data.initialCapital ?? 0);
    if (data.currentCapital === undefined || data.currentCapital === null) {
      data.currentCapital = initial;
    }
  },
};

export default BankrollCreation;
