namespace bettracker;

using { cuid, managed } from '@sap/cds/common';

/* =======================
   ENUM TYPES
   ======================= */

type BetType : String enum {
  SINGLE;
  MULTIPLE;
  SYSTEM;
};

type BetDirection : String enum {
  BACK;
  LAY;
};

type BetResult : String enum {
  PENDING;
  WIN;
  LOSS;
  VOID;
  HALF_WIN;
  HALF_LOSS;
  CANCELLED;
};


/* =======================
   MASTER DATA
   ======================= */

entity Users : cuid, managed {
  name      : String(100);
  email     : String(100);
  bankrolls : Composition of many Bankrolls on bankrolls.user = $self;
}

entity Bankrolls : cuid, managed {
  user     : Association to Users;
  name     : String(100);
  currency : String(3) default 'BRL';
  bets     : Composition of many Bets on bets.bankroll = $self;
}

entity Tipsters : cuid {
  name : String(100);
}

entity Bookmakers : cuid {
  name : String(100);
}

entity Competitions : cuid {
  name    : String(100);
  sport   : String(50);
  country : String(50);
}

entity Teams : cuid {
  name : String(100);
}


/* =======================
   MATCHES
   ======================= */

entity Matches : cuid {
  homeTeam    : Association to Teams;
  awayTeam    : Association to Teams;
  competition : Association to Competitions;
  startTime   : Timestamp;
}


/* =======================
   CORE: BETS
   ======================= */

entity Bets : cuid, managed {
  user         : Association to Users;
  bankroll     : Association to Bankrolls;
  tipster      : Association to Tipsters;
  bookmaker    : Association to Bookmakers;

  betType      : BetType;
  betDirection : BetDirection default 'BACK';
  stake        : Decimal(10,2);
  totalOdds    : Decimal(10,2);
  potentialReturn : Decimal(10,2);

  result       : BetResult default 'PENDING';

  placedAt     : Timestamp;
  settledAt    : Timestamp;

  notes        : String(500);

  selections   : Composition of many Selections
                 on selections.bet = $self;
}


/* =======================
   SELECTIONS (CHILDREN)
   ======================= */

entity Selections : cuid {
  bet         : Association to Bets;
  match       : Association to Matches;        // null for non-match bets
  competition : Association to Competitions;   // set when bet is on a tournament-level market

  description : String(200);  // e.g. "Neymar - Top Scorer of Copa do Brasil"
  sport       : String(50);
  marketType  : String(50);
  pick        : String(100);
  odds        : Decimal(10,2);
  result      : BetResult default 'PENDING';
}
