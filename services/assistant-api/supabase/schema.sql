-- Base des conversations de l'assistant : projet Supabase `irizee-assistant`
-- (Paris). Ce fichier est la copie des migrations appliquées le 24/12/2026 ;
-- il sert à reconstruire la base ailleurs, pas à être rejoué sur l'existante.

-- Seul le service (clé secrète, côté serveur) lit et écrit : RLS activé sans
-- aucune règle, donc ni la clé publique ni un compte connecté n'ont accès à
-- ces tables.

create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  cree_le timestamptz not null default now(),
  maj_le timestamptz not null default now(),
  page_type text,
  page_chemin text,
  etat text not null default 'ia' check (etat in ('ia', 'attente', 'direct', 'email', 'close')),
  email text check (email is null or char_length(email) <= 254),
  demande text check (demande is null or char_length(demande) <= 600),
  demande_le timestamptz,
  commande text check (commande is null or char_length(commande) <= 40),
  commande_resume jsonb,
  client_vu_le timestamptz,
  equipe_lu boolean not null default true,
  nb_questions integer not null default 0,
  premiere_question text check (premiere_question is null or char_length(premiere_question) <= 600),
  -- Thème de la dernière question posée à l'assistant (voir lib/themes.js).
  theme text check (theme is null or char_length(theme) <= 30)
);

create table public.messages (
  id bigint generated always as identity primary key,
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  role text not null check (role in ('client', 'ia', 'equipe', 'systeme')),
  texte text not null check (char_length(texte) between 1 and 4000),
  cree_le timestamptz not null default now(),
  -- Seules les questions posées à l'assistant portent un thème ; ce que le
  -- visiteur écrit à l'équipe pendant un relais n'en porte pas.
  theme text check (theme is null or char_length(theme) <= 30),
  sans_reponse boolean not null default false
);
create index messages_conversation_idx on public.messages (conversation_id, id);
create index messages_client_idx on public.messages (cree_le) where role = 'client';

create table public.evenements (
  id bigint generated always as identity primary key,
  conversation_id uuid references public.conversations (id) on delete cascade,
  type text not null check (char_length(type) <= 40),
  detail jsonb,
  cree_le timestamptz not null default now()
);
create index evenements_type_idx on public.evenements (type, cree_le);
create index evenements_conversation_idx on public.evenements (conversation_id);

create table public.reglages (
  cle text primary key,
  valeur jsonb not null,
  maj_le timestamptz not null default now()
);
insert into public.reglages (cle, valeur) values ('equipe', '{"disponible": false, "vu_le": null}');

create index conversations_etat_idx on public.conversations (etat, maj_le desc);
create index conversations_maj_idx on public.conversations (maj_le desc);

-- Chaque message remet la conversation en haut de la liste.
create function public.toucher_conversation() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  update public.conversations set maj_le = now() where id = new.conversation_id;
  return new;
end $$;
create trigger messages_toucher after insert on public.messages
for each row execute function public.toucher_conversation();

alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.evenements enable row level security;
alter table public.reglages enable row level security;

revoke all on public.conversations, public.messages, public.evenements, public.reglages from anon, authenticated;
revoke execute on function public.toucher_conversation() from public, anon, authenticated;

-- Suivi par thème, lu par la page de l'équipe : une ligne par thème depuis une
-- date. Un relais ou un ajout au panier prend le thème de la dernière question
-- posée avant lui dans la conversation.
create function public.suivi_themes(depuis timestamptz)
returns table (theme text, questions bigint, sans_reponse bigint, relais bigint, paniers bigint)
language sql stable security invoker set search_path = '' as $$
  with q as (
    select m.theme,
           count(*) as questions,
           count(*) filter (where m.sans_reponse) as sans_reponse
    from public.messages m
    where m.role = 'client' and m.theme is not null and m.cree_le >= depuis
    group by 1
  ), e as (
    select coalesce((
             select m.theme from public.messages m
             where m.conversation_id = ev.conversation_id and m.role = 'client' and m.theme is not null
               and m.cree_le <= ev.cree_le
             order by m.id desc limit 1), 'autre') as theme,
           count(*) filter (where ev.type = 'relais_demande') as relais,
           count(*) filter (where ev.type = 'panier') as paniers
    from public.evenements ev
    where ev.cree_le >= depuis and ev.type in ('relais_demande', 'panier')
    group by 1
  )
  select coalesce(q.theme, e.theme), coalesce(q.questions, 0), coalesce(q.sans_reponse, 0),
         coalesce(e.relais, 0), coalesce(e.paniers, 0)
  from q full join e on e.theme = q.theme;
$$;
revoke execute on function public.suivi_themes(timestamptz) from public, anon, authenticated;

-- Les personnes autorisées à ouvrir la page de l'équipe. Avoir un compte
-- dans l'authentification ne suffit pas : l'adresse doit être ici.
create table public.equipe (
  email text primary key check (email = lower(email) and email like '%_@_%'),
  ajoute_le timestamptz not null default now()
);
alter table public.equipe enable row level security;

-- Conservation : 90 jours après le dernier message, purge chaque nuit.
create function public.purger_assistant() returns void
language sql security invoker set search_path = '' as $$
  delete from public.conversations where maj_le < now() - interval '90 days';
  delete from public.evenements where conversation_id is null and cree_le < now() - interval '90 days';
$$;
revoke execute on function public.purger_assistant() from public, anon, authenticated;

create extension if not exists pg_cron;
select cron.schedule('purger-assistant', '15 3 * * *', 'select public.purger_assistant()');
