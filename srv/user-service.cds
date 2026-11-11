using { bettracker as db } from '../db/schema';

type TipsterStats {
  id            : UUID;
  name          : String;
  totalBets     : Integer;
  wins          : Integer;
  losses        : Integer;
  halfWins      : Integer;
  halfLosses    : Integer;
  voids         : Integer;
  cancelled     : Integer;
  totalStaked   : Decimal(10,2);
  totalReturned : Decimal(10,2);
  profit        : Decimal(10,2);
  roi           : Decimal(10,4);
  winRate       : Decimal(10,4);
}

type BookmakerStats {
  id            : UUID;
  name          : String;
  totalBets     : Integer;
  wins          : Integer;
  losses        : Integer;
  halfWins      : Integer;
  halfLosses    : Integer;
  voids         : Integer;
  cancelled     : Integer;
  totalStaked   : Decimal(10,2);
  totalReturned : Decimal(10,2);
  profit        : Decimal(10,2);
  roi           : Decimal(10,4);
  winRate       : Decimal(10,4);
}

type BankrollStats {
  bankrollID    : UUID;
  bankrollName  : String(100);
  currency      : String(3);
  totalBets     : Integer;
  settledBets   : Integer;
  pendingBets   : Integer;
  wins          : Integer;
  losses        : Integer;
  halfWins      : Integer;
  halfLosses    : Integer;
  voids         : Integer;
  cancelled     : Integer;
  totalStaked   : Decimal(10,2);
  totalReturned : Decimal(10,2);
  profit        : Decimal(10,2);
  roi           : Decimal(10,4);
  winRate       : Decimal(10,4);
  averageOdds   : Decimal(10,4);
  byTipster     : array of TipsterStats;
  byBookmaker   : array of BookmakerStats;
}

service BetTrackerService {
  entity Users        as projection on db.Users;
  entity Bankrolls    as projection on db.Bankrolls
    actions {
      function getBankrollStats() returns BankrollStats;
    };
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
  entity Sports       as projection on db.Sports;
  entity MarketTypes  as projection on db.MarketTypes;

  action createBet(
    userID        : UUID,
    bankrollID    : UUID,
    tipsterID     : UUID,
    bookmakerID   : UUID,
    betType       : db.BetType,
    stake         : Decimal(10,2),
    placedAt      : Timestamp,
    notes         : String(500),
    selections    : many {
      matchID       : UUID;
      competitionID : UUID;
      description   : String(200);
      sportID       : UUID;
      marketTypeID  : UUID;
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
