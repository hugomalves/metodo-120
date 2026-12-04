-- =====================================================================
-- 0003 · Notícias da vitrine (carrossel no destaque principal)
-- O professor cadastra no painel; a vitrine mostra as publicadas, em ordem.
-- Rodar depois da 0001 e da 0002. Pode rodar de novo sem problema.
-- =====================================================================

create table if not exists noticias (
  id            uuid primary key default gen_random_uuid(),
  rotulo        text check (length(rotulo) <= 30),            -- 'Edital aberto', 'Novidade'…
  titulo        text not null check (length(titulo) between 3 and 120),
  resumo        text check (length(resumo) <= 280),
  link          text check (link is null or link ~ '^(https://|/)'),
  botao         text check (length(botao) <= 30),             -- texto do botão ('Ver o edital')
  imagem_path   text,                                         -- no bucket público 'vitrine'
  ordem         int not null default 0,
  publicada     boolean not null default false,
  publicada_em  date not null default (now() at time zone 'America/Sao_Paulo')::date,
  criado_em     timestamptz not null default now()
);
create index if not exists noticias_vitrine on noticias (ordem, publicada_em desc) where publicada;

alter table noticias enable row level security;
drop policy if exists "notícias: todos leem as publicadas" on noticias;
create policy "notícias: todos leem as publicadas" on noticias for select using (publicada or eh_professor());
drop policy if exists "notícias: professor edita" on noticias;
create policy "notícias: professor edita" on noticias for all using (eh_professor()) with check (eh_professor());
grant select on noticias to anon, authenticated;
grant insert, update, delete on noticias to authenticated;

-- imagens da vitrine: bucket PÚBLICO (qualquer visitante vê), só o professor envia
insert into storage.buckets (id, name, public) values ('vitrine', 'vitrine', true)
on conflict (id) do update set public = true;
do $$ begin
  drop policy if exists "vitrine: todos leem" on storage.objects;
  create policy "vitrine: todos leem" on storage.objects for select using (bucket_id = 'vitrine');
  drop policy if exists "vitrine: professor envia" on storage.objects;
  create policy "vitrine: professor envia" on storage.objects for insert with check (bucket_id = 'vitrine' and eh_professor());
  drop policy if exists "vitrine: professor altera" on storage.objects;
  create policy "vitrine: professor altera" on storage.objects for update using (bucket_id = 'vitrine' and eh_professor());
  drop policy if exists "vitrine: professor apaga" on storage.objects;
  create policy "vitrine: professor apaga" on storage.objects for delete using (bucket_id = 'vitrine' and eh_professor());
end $$;

-- primeira notícia de exemplo (o professor edita ou apaga no painel)
insert into noticias (rotulo, titulo, resumo, link, botao, ordem, publicada)
select 'Edital aberto', 'PM PE 2026: 1.250 vagas para Soldado',
       'Prova em 21 de fevereiro de 2027, banca Instituto AOCP. Treine com o plano de estudo e simulados no formato da prova.',
       '/entrar?modo=criar', 'Começar a treinar', 1, true
 where not exists (select 1 from noticias);

notify pgrst, 'reload schema';

select count(*) as noticias_publicadas from noticias where publicada;
