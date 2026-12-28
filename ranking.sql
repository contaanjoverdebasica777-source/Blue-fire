-- Ranking do Contra Squad. Cole no Supabase: SQL Editor > New query > Run.
create table if not exists public.ranking_cs (
  user_id uuid primary key references auth.users(id) on delete cascade,
  nome text not null,
  pontos int not null default 0,
  vitorias int not null default 0,
  abates int not null default 0,
  atualizado timestamptz not null default now()
);
alter table public.ranking_cs enable row level security;
drop policy if exists "ver ranking cs" on public.ranking_cs;
create policy "ver ranking cs" on public.ranking_cs for select to authenticated using (true);
grant select on public.ranking_cs to authenticated;

-- só esta função grava; no máximo um resultado por minuto para cada jogador
create or replace function public.registrar_cs(p_nome text, p_venceu boolean, p_abates int)
returns void language plpgsql security definer set search_path = public as $$
declare
  k int := least(greatest(coalesce(p_abates, 0), 0), 50);
  v int := case when p_venceu then 1 else 0 end;
begin
  if auth.uid() is null then raise exception 'sem login'; end if;
  insert into ranking_cs as r (user_id, nome, pontos, vitorias, abates)
  values (auth.uid(), left(coalesce(p_nome, 'Jogador'), 32), v * 25 + k * 2, v, k)
  on conflict (user_id) do update set
    nome = excluded.nome,
    pontos = r.pontos + excluded.pontos,
    vitorias = r.vitorias + excluded.vitorias,
    abates = r.abates + excluded.abates,
    atualizado = now()
  where r.atualizado < now() - interval '60 seconds';
end $$;
revoke execute on function public.registrar_cs(text, boolean, int) from public, anon;
grant execute on function public.registrar_cs(text, boolean, int) to authenticated;
