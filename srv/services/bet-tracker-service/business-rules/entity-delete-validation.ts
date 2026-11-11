import { CompetitionRepository } from '../repositories/competition.repository';
import { TipsterRepository } from '../repositories/tipster.repository';
import { BookmakerRepository } from '../repositories/bookmaker.repository';
import { TeamRepository } from '../repositories/team.repository';
import { ErrorCompetitionHasLinkedBets } from '../common/errors/error-competition-has-linked-bets';
import { ErrorTipsterHasLinkedBets } from '../common/errors/error-tipster-has-linked-bets';
import { ErrorBookmakerHasLinkedBets } from '../common/errors/error-bookmaker-has-linked-bets';
import { ErrorTeamHasLinkedMatches } from '../common/errors/error-team-has-linked-matches';

const EntityDeleteValidation = {
  // Throws if the competition has any linked bets (direct or via match)
  async validateCompetitionDelete(id: string): Promise<void> {
    const count = await CompetitionRepository.countLinkedBets(id);
    if (count > 0) throw new ErrorCompetitionHasLinkedBets();
  },

  // Throws if the tipster has any linked bets
  async validateTipsterDelete(id: string): Promise<void> {
    const count = await TipsterRepository.countLinkedBets(id);
    if (count > 0) throw new ErrorTipsterHasLinkedBets();
  },

  // Throws if the bookmaker has any linked bets
  async validateBookmakerDelete(id: string): Promise<void> {
    const count = await BookmakerRepository.countLinkedBets(id);
    if (count > 0) throw new ErrorBookmakerHasLinkedBets();
  },

  // Throws if the team is used as home or away in any match
  async validateTeamDelete(id: string): Promise<void> {
    const count = await TeamRepository.countLinkedMatches(id);
    if (count > 0) throw new ErrorTeamHasLinkedMatches();
  },
};

export default EntityDeleteValidation;
