-- À exécuter UNE fois dans SQL Editor, après schema.sql
create table public.commandes (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  objet text not null check (char_length(objet) <= 300),
  montant int check (montant > 0),
  statut text not null default 'devis' check (statut in ('devis','a_payer','a_verifier','valide','refuse')),
  moyen text, reference text, preuve text, fichier text,
  created_at timestamptz default now(),
  check (statut <> 'valide' or (fichier is not null and montant is not null))
);
alter table public.commandes enable row level security;
create policy "commandes lecture" on public.commandes for select using (user_id = auth.uid() or public.is_admin());
create policy "commandes creation" on public.commandes for insert with check
  (user_id = auth.uid() and statut = 'devis' and montant is null and fichier is null);
create policy "commandes admin" on public.commandes for update using (public.is_admin()) with check (public.is_admin());

-- Le client ne peut que déclarer son paiement, jamais valider
create function public.declarer_paiement(cid bigint, p_moyen text, p_reference text, p_preuve text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if coalesce(p_moyen,'') <> 'especes' and coalesce(p_reference,'') = '' and p_preuve is null then
    raise exception 'Indiquez une référence ou joignez une preuve';
  end if;
  if p_preuve is not null and split_part(p_preuve,'/',1) <> auth.uid()::text then
    raise exception 'Preuve non autorisée';
  end if;
  update commandes set statut = 'a_verifier', moyen = p_moyen, reference = p_reference, preuve = p_preuve
   where id = cid and user_id = auth.uid() and statut in ('a_payer','refuse');
  if not found then raise exception 'Commande non payable'; end if;
end $$;

insert into storage.buckets (id, name, public) values ('preuves','preuves',false) on conflict do nothing;
create policy "preuve envoi" on storage.objects for insert with check
  (bucket_id = 'preuves' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "preuve lecture" on storage.objects for select using
  (bucket_id = 'preuves' and (public.is_admin() or (storage.foldername(name))[1] = auth.uid()::text));
-- Le plan privé n'est lisible par le client qu'après validation
create policy "plan debloque" on storage.objects for select using
  (bucket_id = 'plans-prives' and exists (select 1 from public.commandes c
    where c.user_id = auth.uid() and c.statut = 'valide' and c.fichier = storage.objects.name));
