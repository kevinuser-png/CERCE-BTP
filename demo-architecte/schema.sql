-- =====================================================
-- Atelier Démo : schéma Supabase (à coller dans SQL Editor)
-- =====================================================

-- 1. PROFILS (un par compte, lié à l'authentification Supabase)
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  nom text not null,
  tel text,
  role text not null default 'client' check (role in ('client','admin')),
  created_at timestamptz default now()
);

-- Création automatique du profil à l'inscription (role = client toujours)
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, nom, tel)
  values (new.id, coalesce(new.raw_user_meta_data->>'nom', 'Client'), new.raw_user_meta_data->>'tel');
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Fonction utilitaire : l'utilisateur connecté est-il admin ?
create function public.is_admin() returns boolean
language sql security definer set search_path = public stable as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

-- 2. BÂTIMENTS (catalogue public)
create table public.plans (
  id bigint generated always as identity primary key,
  nom text not null,
  type text not null check (type in ('Maison','Villa','Immeuble')),
  surface int not null check (surface > 0),
  chambres int not null check (chambres >= 0),
  etages int not null check (etages >= 1),
  texte text not null,
  source text,
  images text[] not null default '{}',
  created_at timestamptz default now()
);

-- 3. DEMANDES DE PLAN SUR MESURE
create table public.demandes (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  nom text not null,
  tel text not null,
  lieu text not null,
  dim text not null,
  chambres int not null check (chambres >= 1),
  etages int not null check (etages >= 1),
  budget text,
  description text not null,
  statut int not null default 0 check (statut between 0 and 3), -- Contact, Négociation, Devis, Commande
  created_at timestamptz default now()
);

-- 4. AVIS (visibles seulement après validation par l'admin)
create table public.avis (
  id bigint generated always as identity primary key,
  user_id uuid references auth.users(id) on delete set null default auth.uid(),
  nom text not null,
  note int not null check (note between 1 and 5),
  texte text not null check (char_length(texte) <= 1000),
  valide boolean not null default false,
  created_at timestamptz default now()
);

-- 5. MESSAGES (une conversation par client : conversation_id = id du client)
create table public.messages (
  id bigint generated always as identity primary key,
  conversation_id uuid not null references auth.users(id) on delete cascade,
  sender_id uuid not null references auth.users(id) default auth.uid(),
  texte text not null check (char_length(texte) <= 2000),
  plan_id bigint references public.plans(id),
  created_at timestamptz default now()
);

-- =====================================================
-- SÉCURITÉ : Row Level Security (RLS)
-- =====================================================
alter table public.profiles  enable row level security;
alter table public.plans     enable row level security;
alter table public.demandes  enable row level security;
alter table public.avis      enable row level security;
alter table public.messages  enable row level security;

-- profiles : chacun voit le sien, l'admin voit tout ; le rôle n'est jamais modifiable par le client
create policy "profil lecture" on public.profiles for select
  using (id = auth.uid() or public.is_admin());
create policy "profil modif" on public.profiles for update
  using (id = auth.uid()) with check (id = auth.uid());
revoke update on public.profiles from authenticated;
grant update (nom, tel) on public.profiles to authenticated;

-- plans : lecture publique, écriture admin uniquement
create policy "plans lecture" on public.plans for select using (true);
create policy "plans admin" on public.plans for all
  using (public.is_admin()) with check (public.is_admin());

-- demandes : le client voit et crée les siennes ; l'admin voit tout et change le statut
create policy "demandes client lecture" on public.demandes for select
  using (user_id = auth.uid() or public.is_admin());
create policy "demandes client creation" on public.demandes for insert
  with check (user_id = auth.uid());
create policy "demandes admin modif" on public.demandes for update
  using (public.is_admin()) with check (public.is_admin());

-- avis : public = validés seulement ; connecté peut en proposer ; admin modère
create policy "avis lecture" on public.avis for select
  using (valide or public.is_admin());
create policy "avis creation" on public.avis for insert
  with check (user_id = auth.uid() and valide = false);
create policy "avis admin" on public.avis for update
  using (public.is_admin()) with check (public.is_admin());
create policy "avis admin suppression" on public.avis for delete
  using (public.is_admin());

-- messages : visibles par le client concerné et l'admin
create policy "messages lecture" on public.messages for select
  using (conversation_id = auth.uid() or public.is_admin());
create policy "messages envoi" on public.messages for insert
  with check (sender_id = auth.uid() and (conversation_id = auth.uid() or public.is_admin()));

-- Chat en temps réel
alter publication supabase_realtime add table public.messages;

-- =====================================================
-- STOCKAGE DES IMAGES
-- =====================================================
-- 'photos'        : public (photos de présentation des villas)
-- 'plans-prives'  : privé (plans réservés à l'architecte)
insert into storage.buckets (id, name, public) values
  ('photos', 'photos', true),
  ('plans-prives', 'plans-prives', false)
on conflict do nothing;

create policy "photos admin" on storage.objects for all
  using (bucket_id = 'photos' and public.is_admin())
  with check (bucket_id = 'photos' and public.is_admin());
create policy "plans prives admin" on storage.objects for all
  using (bucket_id = 'plans-prives' and public.is_admin())
  with check (bucket_id = 'plans-prives' and public.is_admin());

-- =====================================================
-- APRÈS TON PREMIER COMPTE : le passer en admin (à faire une seule fois)
-- update public.profiles set role = 'admin' where id = '<ton-uuid>';
-- =====================================================
