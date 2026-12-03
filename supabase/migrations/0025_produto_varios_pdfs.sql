-- =====================================================================
-- 26 · Vários PDFs no mesmo produto (ex.: 5 simulados = 10 PDFs, prova e gabarito)
-- O professor envia quantos PDFs quiser no produto; quem comprou vê a lista e abre cada um
-- com o nome, o CPF e o telefone na marca d'água.
-- Pode rodar mais de uma vez.
-- =====================================================================
create table if not exists produto_arquivos (
  id         uuid primary key default gen_random_uuid(),
  produto_id uuid not null references produtos(id) on delete cascade,
  titulo     text not null check (length(titulo) between 1 and 160),
  pdf_path   text not null,
  ordem      int  not null default 0,
  criado_em  timestamptz not null default now()
);
create index if not exists produto_arquivos_produto on produto_arquivos (produto_id, ordem);
alter table produto_arquivos enable row level security;
drop policy if exists "produto_arquivos: professor" on produto_arquivos;
create policy "produto_arquivos: professor" on produto_arquivos for all using (eh_professor()) with check (eh_professor());

-- o aluno comprou este produto (acesso vigente) e ele tem algum PDF (o principal ou os da lista)?
create or replace function pode_baixar_pdf(p_produto uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from matriculas m join produtos p on p.id = m.produto_id
     where m.aluno_id = auth.uid() and m.status = 'ativa' and p.id = p_produto
       and (p.acesso_ate is null or p.acesso_ate >= _hoje())
       and (exists (select 1 from produto_pdfs d where d.produto_id = p.id)
            or exists (select 1 from produto_arquivos a where a.produto_id = p.id)));
$$;

create or replace function meus_pdfs() returns table (produto_id uuid, nome text)
language sql stable security definer set search_path = public as $$
  select p.id, p.nome from matriculas m join produtos p on p.id = m.produto_id
   where m.aluno_id = auth.uid() and m.status = 'ativa' and (p.acesso_ate is null or p.acesso_ate >= _hoje())
     and (exists (select 1 from produto_pdfs d where d.produto_id = p.id)
          or exists (select 1 from produto_arquivos a where a.produto_id = p.id))
   group by p.id, p.nome, p.ordem order by p.ordem, p.nome;
$$;

-- a lista de PDFs que o aluno vê (só os títulos; o arquivo sai pela rota com marca d'água)
create or replace function arquivos_do_produto(p_produto uuid) returns table (arquivo_id uuid, titulo text)
language sql stable security definer set search_path = public as $$
  select x.arquivo_id, x.titulo from (
    select null::uuid as arquivo_id, coalesce(nullif(d.nome_arquivo, ''), 'PDF principal') as titulo, -1 as ordem, ''::text as nome
      from produto_pdfs d where d.produto_id = p_produto
    union all
    select a.id, a.titulo, a.ordem, a.titulo from produto_arquivos a where a.produto_id = p_produto
  ) x
  where pode_baixar_pdf(p_produto)
  order by x.ordem, x.nome;
$$;

revoke execute on function pode_baixar_pdf(uuid) from public, anon;
revoke execute on function meus_pdfs() from public, anon;
revoke execute on function arquivos_do_produto(uuid) from public, anon;
grant execute on function pode_baixar_pdf(uuid) to authenticated;
grant execute on function meus_pdfs() to authenticated;
grant execute on function arquivos_do_produto(uuid) to authenticated;

notify pgrst, 'reload schema';

-- conferência: deve mostrar pronto = true
select to_regclass('public.produto_arquivos') is not null as pronto;
