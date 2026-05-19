using { bettracker as db } from '../db/schema';

service BetTrackerService {
  entity Users        as projection on db.Users;
  entity Bankrolls    as projection on db.Bankrolls;
  entity Bets         as projection on db.Bets {
    *,
    @readonly result,
    @readonly settledAt
  };
  entity Selections   as projection on db.Selections;
  entity Bookmakers   as projection on db.Bookmakers;
  entity Tipsters     as projection on db.Tipsters;
  entity Matches      as projection on db.Matches;
  entity Teams        as projection on db.Teams;
  entity Competitions as projection on db.Competitions;

  action createBet(
    userID        : UUID,
    bankrollID    : UUID,
    tipsterID     : UUID,
    bookmakerID   : UUID,
    betType       : db.BetType,
    betDirection  : db.BetDirection,
    stake         : Decimal(10,2),
    placedAt      : Timestamp,
    notes         : String(500),
    selections    : many {
      matchID       : UUID;
      competitionID : UUID;
      description   : String(200);
      sport         : String(50);
      marketType    : String(50);
      pick          : String(100);
      odds          : Decimal(10,2);
    }
  ) returns Bets;

  action updateBetResult(
    betId      : UUID,
    selections : many {
      id     : UUID;
      result : db.BetResult;
    }
  ) returns Bets;
}
