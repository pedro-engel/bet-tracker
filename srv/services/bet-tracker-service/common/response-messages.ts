export const BET_RESPONSE_MESSAGES = {
  NO_SELECTIONS:                      'At least one selection is required',
  INVALID_STAKE:                      'Stake must be greater than zero',
  BET_NOT_FOUND:                      'Bet not found',
  BET_ALREADY_SETTLED:                'Bet has already been settled',
  INVALID_SELECTION_IDS:              "Selection IDs do not match the bet's selections",
  SELECTION_RESULT_CANNOT_BE_PENDING: 'Selection result cannot be PENDING',
  INVALID_SELECTION_RESULT:           'Selection result must be one of WIN, LOSS, VOID, HALF_WIN, HALF_LOSS, CANCELLED',
  BANKROLL_NOT_FOUND:                 'Bankroll not found',
  COMPETITION_HAS_LINKED_BETS:        'Cannot delete competition: it has linked bets',
  TIPSTER_HAS_LINKED_BETS:            'Cannot delete tipster: it has linked bets',
  BOOKMAKER_HAS_LINKED_BETS:          'Cannot delete bookmaker: it has linked bets',
  TEAM_HAS_LINKED_MATCHES:            'Cannot delete team: it is used in matches',
};
