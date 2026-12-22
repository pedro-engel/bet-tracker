import { BetRepository } from '../repositories/bet.repository';
import { SelectionRepository } from '../repositories/selection.repository';
import BetValidation from './bet-validation';

type SelectionInput = {
  matchID?: string;
  competitionID?: string;
  description?: string;
  sportID: string;
  marketTypeID: string;
  pick: string;
  odds: number;
};

type CreateBetInput = {
  userID: string;
  bankrollID: string;
  tipsterID: string;
  bookmakerID: string;
  betType: string;
  stake: number;
  placedAt: string;
  notes?: string;
  selections: SelectionInput[];
};

const BetCreation = {
  async create(data: CreateBetInput): Promise<unknown> {
    const { userID, bankrollID, tipsterID, bookmakerID,
            betType, stake, placedAt, notes, selections } = data;

    BetValidation.validateSelections(selections);
    BetValidation.validateSelectionCountForType(betType, selections.length);
    BetValidation.validateOdds(selections);
    BetValidation.validateStake(stake);

    const totalOdds       = selections.reduce((acc, s) => acc * s.odds, 1);
    const potentialReturn = stake * totalOdds;

    const betID = await BetRepository.createBet({
      user_ID      : userID,
      bankroll_ID  : bankrollID,
      tipster_ID   : tipsterID,
      bookmaker_ID : bookmakerID,
      betType,
      stake,
      totalOdds,
      potentialReturn,
      result       : 'PENDING',
      placedAt,
      notes,
    });

    await SelectionRepository.createSelections(selections, betID);

    return BetRepository.getBetById(betID);
  },
};
export default BetCreation;
