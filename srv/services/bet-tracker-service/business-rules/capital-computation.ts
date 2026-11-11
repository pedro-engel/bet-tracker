const CapitalComputation = {
  // Calculates the capital delta for a given bet result
  computeDelta(result: string, stake: number, potentialReturn: number): number {
    switch (result) {
      case 'WIN':        return potentialReturn - stake;
      case 'LOSS':       return -stake;
      case 'HALF_WIN':   return (potentialReturn - stake) / 2;
      case 'HALF_LOSS':  return -stake / 2;
      case 'VOID':
      case 'CANCELLED':
      default:           return 0;
    }
  },
};

export default CapitalComputation;
