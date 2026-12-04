-- =====================================================================
-- 27 · Detran MA: Analista de Trânsito e Combo das 2 apostilas
--  - edital do Analista de Trânsito (Concurso Unificado do Maranhão, Edital nº 02/2026, banca FCC)
--  - produto "Apostila Bizurada Detran MA · Analista de Trânsito" (R$ 27,90)
--  - produto "Combo Detran MA · 2 Apostilas Bizuradas" (R$ 49,90): Assistente + Analista
--  - combos: quem compra o combo recebe também os produtos de dentro dele
--    (vale para a compra pela Kiwify, para a liberação manual e para o reembolso)
-- Os 2 produtos novos começam FORA de venda: cole o link e o ID da Kiwify no painel e marque "À venda".
-- Pode rodar mais de uma vez.
-- =====================================================================

-- 1. Edital do Analista de Trânsito (prova à tarde, no mesmo dia do Assistente)
insert into editais (slug, nome, orgao, cargo, banca, esfera, escolaridade, situacao, publicado, carreira, n_alternativas, data_prova, duracao_min, observacoes)
select 'detran-ma-analista-transito', 'Detran MA · Analista de Trânsito', 'Detran MA', 'Analista de Trânsito', 'FCC',
       'estadual', 'superior', 'aberto', true, 'estaduais', 5, date '2027-04-11', 240,
       'Concurso Unificado do Maranhão (Edital nº 02/2026). Nível superior, 30 vagas. Inscrições de 05/01 a 04/02/2027. Prova objetiva à tarde com 50 questões (20 de conhecimentos gerais e 30 de conhecimentos específicos) e redação. Confira sempre no edital oficial da FCC.'
where not exists (select 1 from editais where slug = 'detran-ma-analista-transito');

-- 2. Combos: quais produtos cada combo libera
create table if not exists combo_itens (
  combo_id   uuid not null references produtos(id) on delete cascade,
  produto_id uuid not null references produtos(id) on delete cascade,
  primary key (combo_id, produto_id),
  check (combo_id <> produto_id)
);
alter table combo_itens enable row level security;
drop policy if exists "combo_itens: todos leem" on combo_itens;
create policy "combo_itens: todos leem" on combo_itens for select using (true);
drop policy if exists "combo_itens: professor edita" on combo_itens;
create policy "combo_itens: professor edita" on combo_itens for all using (eh_professor()) with check (eh_professor());

-- matrícula num combo cria (ou encerra) as matrículas dos produtos de dentro dele, com a mesma referência da compra
create or replace function _matricula_combo() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_ref text;
begin
  if pg_trigger_depth() > 8 then return new; end if;            -- trava de segurança (combo dentro de combo em círculo)
  if not exists (select 1 from combo_itens where combo_id = new.produto_id) then return new; end if;
  v_ref := coalesce(new.checkout_ref, 'combo:' || new.id::text);
  if tg_op = 'INSERT' then
    insert into matriculas (aluno_id, produto_id, turma_id, status, origem, checkout_ref)
    select new.aluno_id, ci.produto_id, proxima_turma(ci.produto_id), new.status, new.origem, v_ref
      from combo_itens ci
     where ci.combo_id = new.produto_id
       and not exists (select 1 from matriculas m
                        where m.aluno_id = new.aluno_id and m.produto_id = ci.produto_id and m.checkout_ref = v_ref);
  elsif new.status is distinct from old.status then
    update matriculas m set status = new.status
      from combo_itens ci
     where ci.combo_id = new.produto_id and m.produto_id = ci.produto_id
       and m.aluno_id = new.aluno_id and m.checkout_ref = v_ref;
  end if;
  return new;
end $$;
revoke execute on function _matricula_combo() from public, anon, authenticated;

drop trigger if exists matriculas_combo on matriculas;
create trigger matriculas_combo after insert or update of status on matriculas
  for each row execute function _matricula_combo();

-- 3. Apostila do Analista de Trânsito
insert into produtos (slug, nome, tipo, descricao, preco, beneficios, ordem, venda_aberta, carreira, edital_id)
select 'apostila-bizurada-detran-ma-analista', 'Apostila Bizurada Detran MA · Analista de Trânsito', 'curso',
       'Apostila esquematizada e grifada para o cargo de Analista de Trânsito do Detran MA (nível superior, banca FCC): o conteúdo do edital direto ao ponto, com bizus de prova e questões no padrão da banca.',
       'R$ 27,90 ou 6x de R$ 5,24',
       array['Teoria direta ao ponto, organizada pelo edital de Analista de Trânsito',
             'Legislação de trânsito destacada (CTB e normas correlatas)',
             'Questões da FCC comentadas',
             'Bizus e macetes de prova',
             'Resumos, quadros, esquemas e mapas',
             'PDF com o seu nome, para estudar no celular ou imprimir'],
       20, false, 'estaduais', e.id
  from editais e where e.slug = 'detran-ma-analista-transito'
on conflict (slug) do nothing;

-- 4. Combo das 2 apostilas
insert into produtos (slug, nome, tipo, descricao, preco, beneficios, selo, ordem, venda_aberta, carreira, edital_id)
select 'combo-apostilas-detran-ma', 'Combo Detran MA · 2 Apostilas Bizuradas', 'curso',
       'As duas Apostilas Bizuradas do Detran MA, Assistente de Trânsito (nível médio) e Analista de Trânsito (nível superior), num preço só. As provas são no mesmo dia, em turnos diferentes, e o edital permite concorrer a um cargo de nível médio e a um de nível superior.',
       'R$ 49,90',
       array['Apostila Bizurada Detran MA · Assistente de Trânsito (nível médio)',
             'Apostila Bizurada Detran MA · Analista de Trânsito (nível superior)',
             'Economia de R$ 5,90 em relação às duas apostilas separadas',
             'As duas provas em 11/04/2027: Assistente de manhã, Analista à tarde',
             'Os dois PDFs com o seu nome, liberados na sua área do aluno'],
       'Combo', 19, false, 'estaduais', e.id
  from editais e where e.slug = 'detran-ma-assistente-transito'
on conflict (slug) do nothing;

-- o combo libera as duas apostilas
insert into combo_itens (combo_id, produto_id)
select c.id, p.id from produtos c, produtos p
 where c.slug = 'combo-apostilas-detran-ma'
   and p.slug in ('apostila-bizurada-detran-ma', 'apostila-bizurada-detran-ma-analista')
on conflict do nothing;

-- editais: a apostila do Analista libera o edital do Analista; o combo, os dois
insert into produto_editais (produto_id, edital_id)
select p.id, e.id from produtos p, editais e
 where (p.slug = 'apostila-bizurada-detran-ma-analista' and e.slug = 'detran-ma-analista-transito')
    or (p.slug = 'combo-apostilas-detran-ma' and e.slug in ('detran-ma-assistente-transito', 'detran-ma-analista-transito'))
on conflict do nothing;

-- 5. Ordem na loja e na página do Detran: Combo, Apostila Assistente, Apostila Analista, Simulados, Caderno, História
update produtos set ordem = case slug
    when 'combo-apostilas-detran-ma' then 19
    when 'apostila-bizurada-detran-ma' then 20
    when 'apostila-bizurada-detran-ma-analista' then 21
    when 'simulados-detran-ma' then 22
    when 'caderno-500-questoes-detran-ma' then 23
    when 'historia-maranhao-detran-ma' then 24 end
 where slug in ('combo-apostilas-detran-ma', 'apostila-bizurada-detran-ma', 'apostila-bizurada-detran-ma-analista',
                'simulados-detran-ma', 'caderno-500-questoes-detran-ma', 'historia-maranhao-detran-ma');

notify pgrst, 'reload schema';

-- conferência: 5 linhas, todas "ok"
select 'edital do Analista' as item, case when exists (select 1 from editais where slug = 'detran-ma-analista-transito' and publicado) then 'ok' else 'FALTA' end as situacao
union all
select 'apostila do Analista', case when exists (select 1 from produtos where slug = 'apostila-bizurada-detran-ma-analista') then 'ok' else 'FALTA' end
union all
select 'combo das 2 apostilas', case when exists (select 1 from produtos where slug = 'combo-apostilas-detran-ma') then 'ok' else 'FALTA' end
union all
select 'combo libera as 2 apostilas', case when (select count(*) from combo_itens ci join produtos c on c.id = ci.combo_id where c.slug = 'combo-apostilas-detran-ma') = 2 then 'ok' else 'FALTA' end
union all
select 'regra do combo nas matrículas', case when exists (select 1 from pg_trigger where tgname = 'matriculas_combo') then 'ok' else 'FALTA' end;
