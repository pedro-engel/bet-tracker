type SelectionResult = { result: string };

const BetResultComputation = {
  // Derives the overall bet result from its selections based on bet type
  compute(betType: string, selections: SelectionResult[]): string {
    if (betType === 'SINGLE') return selections[0].result;
    return this._computeFromMultiple(selections.map(s => s.result));
  },

  // Applies priority rules to derive result for MULTIPLE and SYSTEM bets
  _computeFromMultiple(results: string[]): string {
    if (results.every(r => r === 'CANCELLED')) return 'VOID';
    if (results.some(r => r === 'LOSS'))       return 'LOSS';
    if (results.some(r => r === 'HALF_LOSS'))  return 'HALF_LOSS';
    if (results.some(r => r === 'HALF_WIN'))   return 'HALF_WIN';
    const decisive = results.filter(r => r !== 'VOID' && r !== 'CANCELLED');
    if (decisive.length === 0) return 'VOID';
    return 'WIN';
  },
};

export default BetResultComputation;
