using { bettracker as db } from '../db/schema';

service BetTrackerService {
  entity Users        as projection on db.Users;
  entity Bankrolls    as projection on db.Bankrolls;
  entity Bets         as projection on db.Bets;
  entity Selections   as projection on db.Selections;
  entity Bookmakers   as projection on db.Bookmakers;
  entity Tipsters     as projection on db.Tipsters;
  entity Matches      as projection on db.Matches;
  entity Teams        as projection on db.Teams;
  entity Competitions as projection on db.Competitions;
}
