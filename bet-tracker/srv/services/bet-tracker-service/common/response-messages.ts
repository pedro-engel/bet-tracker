export const BET_RESPONSE_MESSAGES = {
  NO_SELECTIONS:                      'At least one selection is required',
  INVALID_STAKE:                      'Stake must be greater than zero',
  BET_NOT_FOUND:                      'Bet not found',
  BET_ALREADY_SETTLED:                'Bet has already been settled',
  INVALID_SELECTION_IDS:              "Selection IDs do not match the bet's selections",
  SELECTION_RESULT_CANNOT_BE_PENDING: 'Selection result cannot be PENDING',
  BANKROLL_NOT_FOUND:                 'Bankroll not found',
};

export const REFERENCE_DATA_MESSAGES = {
  TEAM_IN_USE:        'Team cannot be deleted: it is used in one or more matches',
  MATCH_IN_USE:       'Match cannot be deleted: it is used in one or more selections',
  BOOKMAKER_IN_USE:   'Bookmaker cannot be deleted: it is used in one or more bets',
  TIPSTER_IN_USE:     'Tipster cannot be deleted: it is used in one or more bets',
  COMPETITION_IN_USE: 'Competition cannot be deleted: it is used in one or more matches or selections',
  SPORT_IN_USE:       'Sport cannot be deleted: it is used in one or more selections',
  MARKET_IN_USE:      'Market cannot be deleted: it is used in one or more selections',
};
