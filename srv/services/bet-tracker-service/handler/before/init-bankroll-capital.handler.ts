import BankrollCreation from '../../business-rules/bankroll-creation';

const InitBankrollCapitalHandler = {
  // Ensures a new bankroll's currentCapital starts from its initialCapital
  init(data: any): void {
    BankrollCreation.applyInitialCapital(data);
  },
};

export default InitBankrollCapitalHandler;
