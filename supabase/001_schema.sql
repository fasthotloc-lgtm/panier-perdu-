-- Panier Perdu : schéma initial (étape 2)
-- À coller dans Supabase > SQL Editor > New query, puis « Run ».

create extension if not exists pgcrypto;

-- 1. Boutiques : une par commerçant
create table public.boutiques (
  id uuid primary key default gen_random_uuid(),
  proprietaire uuid not null references auth.users(id) on delete cascade,
  nom text not null check (char_length(nom) between 1 and 80),
  url text check (char_length(url) <= 200),
  cle_connexion text not null unique default encode(gen_random_bytes(24), 'hex'),
  code_promo_actif boolean not null default false,
  code_promo text check (char_length(code_promo) <= 30),
  code_promo_pourcentage int check (code_promo_pourcentage between 1 and 50),
  cree_le timestamptz not null default now()
);
create index boutiques_proprietaire on public.boutiques (proprietaire);

-- 2. Abonnements : alimentés par le webhook Stripe
create table public.abonnements (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  utilisateur uuid references auth.users(id) on delete set null,
  stripe_customer_id text,
  stripe_subscription_id text unique,
  formule text check (formule in ('mensuel', 'annuel')),
  statut text not null default 'actif' check (statut in ('actif', 'impaye', 'resilie')),
  boutique_url text,
  cree_le timestamptz not null default now(),
  maj_le timestamptz not null default now()
);
create index abonnements_email on public.abonnements (lower(email));

-- 3. Paniers abandonnés, relances et récupérations
create table public.paniers (
  id uuid primary key default gen_random_uuid(),
  boutique uuid not null references public.boutiques(id) on delete cascade,
  reference_externe text not null,
  email text not null,
  prenom text,
  contenu jsonb not null default '[]'::jsonb,
  montant numeric(10, 2) not null default 0 check (montant >= 0),
  lien_reprise text,
  abandonne_le timestamptz not null default now(),
  relance1_le timestamptz,
  relance2_le timestamptz,
  statut text not null default 'en_attente' check (statut in ('en_attente', 'relance', 'recupere', 'ignore')),
  recupere_le timestamptz,
  montant_recupere numeric(10, 2),
  unique (boutique, reference_externe)
);
create index paniers_boutique_statut on public.paniers (boutique, statut);

-- 4. Désinscriptions (RGPD) : plus jamais de relance pour ces emails
create table public.desinscriptions (
  boutique uuid not null references public.boutiques(id) on delete cascade,
  email text not null,
  le timestamptz not null default now(),
  primary key (boutique, email)
);

-- Sécurité : chaque commerçant ne voit que ses données.
-- Les écritures sensibles (paniers, abonnements) passent par le serveur avec la clé secrète.
alter table public.boutiques enable row level security;
alter table public.abonnements enable row level security;
alter table public.paniers enable row level security;
alter table public.desinscriptions enable row level security;

create policy "boutiques du proprietaire" on public.boutiques
  for all using (proprietaire = auth.uid()) with check (proprietaire = auth.uid());

create policy "abonnements du titulaire" on public.abonnements
  for select using (utilisateur = auth.uid());

create policy "paniers du proprietaire" on public.paniers
  for select using (exists (
    select 1 from public.boutiques b where b.id = paniers.boutique and b.proprietaire = auth.uid()
  ));

create policy "desinscriptions du proprietaire" on public.desinscriptions
  for select using (exists (
    select 1 from public.boutiques b where b.id = desinscriptions.boutique and b.proprietaire = auth.uid()
  ));
