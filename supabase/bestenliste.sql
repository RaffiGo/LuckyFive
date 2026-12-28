-- Online-Bestenliste. Einmal im SQL Editor von Supabase ausführen.
create table public.scores (
  id uuid primary key,
  name text not null check (char_length(btrim(name)) between 1 and 14),
  -- Mehr als 8 Millionen Punkte sind in fünf Runden nicht möglich.
  score integer not null check (score between 100 and 8000000 and score % 100 = 0),
  created_at timestamptz not null default now()
);
create index scores_rang on public.scores (score desc, created_at);

-- Das Spiel darf nur lesen und neu eintragen, nichts ändern oder löschen.
alter table public.scores enable row level security;
revoke all on public.scores from anon, authenticated;
grant select (name, score, created_at) on public.scores to anon;
grant insert (id, name, score) on public.scores to anon;
create policy "Alle lesen" on public.scores for select to anon using (true);
create policy "Alle eintragen" on public.scores for insert to anon with check (true);
