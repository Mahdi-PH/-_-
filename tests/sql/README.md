SQL scenario tests (run against a throwaway local PostgreSQL 16, never a real project):
  psql -d kc -f 00_supabase_stub.sql; psql -d kc -f ../../supabase/schema.sql; then 01..05 in order.
They check: client cannot write xp/rating, XP formula, daily/hourly caps, queue + matchmaking, result majority, forfeit, timeout, void, Elo parity with the JS reference (deltas 9,11,-8,-13).
