-- =====================================================================
-- 23 · Detran MA na vitrine: edital, faixa azul, oferta do momento e materiais grátis por edital
-- Pode rodar mais de uma vez.
-- =====================================================================

-- 1. Edital do Detran MA (aparece no menu Editais e na seção de editais do início)
--    Situação "previsto": quando o edital sair, mude para "aberto" e coloque a data da prova no painel (Editais).
insert into editais (slug, nome, orgao, cargo, banca, esfera, escolaridade, situacao, publicado, carreira, n_alternativas)
select 'detran-ma-assistente-transito', 'Detran MA · Assistente de Trânsito', 'Detran MA', 'Assistente de Trânsito', 'FCC (último concurso)',
       'estadual', 'medio', 'previsto', true, 'estaduais', 5
where not exists (select 1 from editais where slug = 'detran-ma-assistente-transito' or nome ilike '%detran%ma%');

update editais set publicado = true, carreira = 'estaduais'
 where slug = 'detran-ma-assistente-transito' or nome ilike '%detran%ma%';

-- 2. Os 4 produtos do Detran MA ficam ligados a esse edital
update produtos p
   set edital_id = e.id
  from (select id from editais where slug = 'detran-ma-assistente-transito' or nome ilike '%detran%ma%'
         order by (slug = 'detran-ma-assistente-transito') desc limit 1) e
 where p.slug in ('apostila-bizurada-detran-ma', 'simulados-detran-ma', 'caderno-500-questoes-detran-ma', 'historia-maranhao-detran-ma')
   and p.edital_id is null;

insert into produto_editais (produto_id, edital_id)
select p.id, p.edital_id from produtos p
 where p.slug = 'apostila-bizurada-detran-ma' and p.edital_id is not null
on conflict do nothing;

-- 3. Materiais grátis separados por edital (abas na página Materiais grátis)
alter table materiais_gratuitos add column if not exists edital_id uuid references editais(id) on delete set null;
-- os materiais que já existem são da PM PE (dá para trocar no painel, em Materiais grátis)
update materiais_gratuitos set edital_id = (select id from editais where slug = 'pmpe-2026-soldado')
 where edital_id is null and exists (select 1 from editais where slug = 'pmpe-2026-soldado');

-- 4. Faixa azul do topo e botão "Oferta": Detran MA (dá para trocar no painel, em Produtos e loja > Destaques do site)
insert into configuracoes (chave, valor)
values ('vitrine_destaque', '{"edital": "detran-ma-assistente-transito", "oferta": "/detran-ma"}'::jsonb)
on conflict (chave) do nothing;

-- conferência
select (select count(*) from editais where slug = 'detran-ma-assistente-transito' and publicado) as edital_detran,
       (select count(*) from produtos where slug like '%detran-ma%' and edital_id is not null) as produtos_ligados,
       (select valor from configuracoes where chave = 'vitrine_destaque') as destaque;
