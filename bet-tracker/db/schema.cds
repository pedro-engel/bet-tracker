namespace bettracker;

using { cuid, managed } from '@sap/cds/common';

/* =======================
   ENUM TYPES
   ======================= */

type BetType : String enum {
  SINGLE;
  MULTIPLE;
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
  user           : Association to Users;
  name           : String(100);
  currency       : String(3) default 'BRL';
  initialCapital : Decimal(14,2) default 0;
  currentCapital : Decimal(14,2) default 0;
  bets           : Composition of many Bets on bets.bankroll = $self;
}

@assert.unique: {name: [name]}
entity Tipsters : cuid {
  name : String(100);
}

@assert.unique: {name: [name]}
entity Bookmakers : cuid {
  name : String(100);
}

entity Competitions : cuid {
  name    : String(100);
  sport   : String(50);
  country : String(50);
}

@assert.unique: {name: [name]}
entity Teams : cuid {
  name : String(100);
}

@assert.unique: {name: [name]}
entity Sports : cuid {
  name : String(100);
}

@assert.unique: {name: [name]}
entity Markets : cuid {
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

  betType      : BetType @mandatory;
  stake        : Decimal(10,4) @mandatory;
  totalOdds    : Decimal(10,4) @mandatory;
  potentialReturn : Decimal(10,4) @mandatory;

  result       : BetResult default 'PENDING';

  placedAt     : Timestamp @mandatory;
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
  sport       : Association to Sports;
  market      : Association to Markets;
  pick        : String(100) @mandatory;
  odds        : Decimal(10,4) @mandatory;
  result      : BetResult default 'PENDING';
}
