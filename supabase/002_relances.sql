-- Panier Perdu : envoi automatique des relances (étape 4)
-- À coller dans Supabase > SQL Editor > New query, puis « Run ». Une seule fois.

-- 1. Réglages internes (jeton secret partagé entre la base et le site)
create table if not exists public.reglages (
  cle text primary key,
  valeur text not null
);
alter table public.reglages enable row level security;
grant all on public.reglages to service_role;
insert into public.reglages (cle, valeur)
values ('jeton_cron', encode(gen_random_bytes(32), 'hex'))
on conflict (cle) do nothing;

-- 2. Minuterie : toutes les 10 minutes, la base demande au site d'envoyer les relances dues
create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.unschedule('relances') where exists (select 1 from cron.job where jobname = 'relances');
select cron.schedule(
  'relances',
  '*/10 * * * *',
  $$
  select net.http_post(
    url := 'https://panier-perdu-lime-seven.vercel.app/api/relances',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-jeton', (select valeur from public.reglages where cle = 'jeton_cron')
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 60000
  );
  $$
);
