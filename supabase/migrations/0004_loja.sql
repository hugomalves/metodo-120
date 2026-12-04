-- =====================================================================
-- 0004 · Loja dentro do site
-- • produtos com categoria, descrição, preço, benefícios e edital (Curso em PDF, Reta Final,
--   Pacote de simulados, Mentoria individual, Banco completo)
-- • simulados: o aluno vê todos; abre os gratuitos e os dos produtos que comprou (o resto fica com cadeado)
-- • minissimulado por aula (simulado ligado à aula: PDF de questões + cartão + gabarito comentado)
-- Rodar depois da 0003. Pode rodar de novo sem problema.
-- =====================================================================

-- produtos: novo tipo 'simulados' e campos de vitrine
alter table produtos drop constraint if exists produtos_tipo_check;
alter table produtos add constraint produtos_tipo_check check (tipo in ('curso', 'banco', 'mentoria', 'simulados'));
alter table produtos add column if not exists descricao  text check (length(descricao) <= 600);
alter table produtos add column if not exists preco      text check (length(preco) <= 60);         -- 'R$ 197' ou '12x de R$ 19,70'
alter table produtos add column if not exists beneficios text[] not null default '{}';
alter table produtos add column if not exists edital_id  uuid references editais(id) on delete set null;
alter table produtos add column if not exists destaque   boolean not null default false;            -- ex.: Reta Final na vitrine
alter table produtos add column if not exists selo       text check (length(selo) <= 30);           -- 'Reta final', 'Mais vendido'
alter table produtos add column if not exists ordem      int not null default 0;

-- simulados: gratuito, título, ordem e (para minissimulados) a aula
alter table simulados add column if not exists titulo   text check (length(titulo) <= 120);
alter table simulados add column if not exists gratuito boolean not null default false;
alter table simulados add column if not exists ordem    int not null default 0;
alter table simulados add column if not exists aula_id  uuid references aulas(id) on delete set null;
create index if not exists simulados_aula on simulados (aula_id);

-- o aluno tem um produto ativo (no prazo) deste tipo? (para um edital, se informado)
create or replace function tem_produto(p_tipo text, p_edital uuid default null) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from matriculas m join produtos p on p.id = m.produto_id
     where m.aluno_id = auth.uid() and m.status = 'ativa' and p.tipo = p_tipo
       and (p.acesso_ate is null or p.acesso_ate >= _hoje())
       and (p_edital is null or p.edital_id is null or p.edital_id = p_edital));
$$;

-- pode abrir o simulado? gratuitos: qualquer conta. Minissimulado de aula: quem tem o curso.
-- Simulados gerais: quem comprou o pacote de simulados ou o curso (do mesmo edital).
create or replace function pode_abrir_simulado(p_simulado uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select eh_professor() or exists (
    select 1 from simulados s
     where s.id = p_simulado and s.liberado and auth.uid() is not null
       and (s.gratuito
            or (s.aula_id is not null and tem_matricula_ativa())
            or (s.aula_id is null and (tem_produto('simulados', s.edital_id) or tem_produto('curso', s.edital_id)))));
$$;

-- simulados: todos com conta veem a lista (para mostrar o cadeado); o conteúdo é protegido abaixo
drop policy if exists "simulados: alunos leem liberados" on simulados;
create policy "simulados: alunos leem liberados" on simulados for select using ((liberado and auth.uid() is not null) or eh_professor());

-- envio do cartão: precisa poder abrir o simulado
create or replace function enviar_cartao(p_simulado uuid, p_respostas text)
returns table (acertos int, em_branco int, erros int, nota numeric, conta_evolucao boolean, gabarito text)
language plpgsql security definer set search_path = public as $$
declare
  v_gab text; v_n int; v_tipo text; v_nalt int; v_acertos int := 0; v_branco int := 0; v_erros int; v_nota numeric;
  v_conta boolean; v_validas text; i int;
begin
  if auth.uid() is null then raise exception 'Faça login para enviar.'; end if;
  if not pode_abrir_simulado(p_simulado) then raise exception 'Este simulado faz parte de um produto que você ainda não tem.'; end if;

  select s.n_questoes, s.tipo_questao, s.n_alternativas, g.respostas into v_n, v_tipo, v_nalt, v_gab
    from simulados s join gabaritos g on g.simulado_id = s.id
   where s.id = p_simulado and s.liberado;
  if v_gab is null then raise exception 'Este simulado ainda não está disponível.'; end if;

  v_validas := case when v_tipo = 'certo_errado' then 'CE' when v_nalt = 4 then 'ABCD' else 'ABCDE' end;
  p_respostas := upper(coalesce(p_respostas, ''));
  if length(p_respostas) <> v_n or p_respostas !~ ('^[' || v_validas || '-]+$') then
    raise exception 'O cartão precisa ter % respostas (%, ou - para em branco).', v_n,
      case when v_tipo = 'certo_errado' then 'C ou E' else 'A a ' || right(v_validas, 1) end;
  end if;

  for i in 1..v_n loop
    if substr(p_respostas, i, 1) = '-' then v_branco := v_branco + 1;
    elsif substr(p_respostas, i, 1) = substr(v_gab, i, 1) then v_acertos := v_acertos + 1;
    end if;
  end loop;
  v_erros := v_n - v_acertos - v_branco;
  v_nota := case when v_tipo = 'certo_errado' then v_acertos - v_erros else v_acertos end;

  v_conta := not exists (select 1 from envios e
                          where e.aluno_id = auth.uid() and e.simulado_id = p_simulado and e.conta_evolucao);

  insert into envios (aluno_id, simulado_id, respostas, acertos, em_branco, nota, conta_evolucao)
  values (auth.uid(), p_simulado, p_respostas, v_acertos, v_branco, v_nota, v_conta);
  delete from rascunhos_cartao where aluno_id = auth.uid() and simulado_id = p_simulado;
  perform _marcar_dia_estudo(auth.uid());

  return query select v_acertos, v_branco, v_erros, v_nota, v_conta, v_gab;
end $$;

-- arquivos: PDF da prova de um simulado abre para quem pode abrir o simulado;
-- gabarito comentado, só depois de enviar o cartão; demais materiais (aulas), para quem tem o curso
do $$ begin
  drop policy if exists "materiais: aluno ativo lê" on storage.objects;
  create policy "materiais: aluno ativo lê" on storage.objects for select using (
    bucket_id = 'materiais' and (
      eh_professor()
      or exists (select 1 from simulados s where s.prova_pdf_path = storage.objects.name and pode_abrir_simulado(s.id))
      or exists (select 1 from simulados s join envios e on e.simulado_id = s.id
                  where s.gabarito_pdf_path = storage.objects.name and e.aluno_id = auth.uid())
      or (tem_matricula_ativa() and name not like 'gabaritos/%'
          and not exists (select 1 from simulados s where s.gabarito_pdf_path = storage.objects.name))));
end $$;

-- catálogo de aulas para quem ainda não comprou: só títulos (sem PDF nem vídeo), para mostrar com cadeado
create or replace function catalogo_aulas()
returns table (aula_id uuid, modulo_id uuid, modulo_numero int, modulo_titulo text, disciplina text,
               numero int, titulo text, duracao_min int, tem_mini boolean)
language sql stable security definer set search_path = public as $$
  select a.id, m.id, m.numero, m.titulo, m.disciplina, a.numero, a.titulo, a.duracao_min,
         exists (select 1 from simulados s where s.aula_id = a.id and s.liberado)
    from aulas a join modulos m on m.id = a.modulo_id
   where a.publicada and auth.uid() is not null
   order by m.disciplina nulls last, m.numero, a.numero;
$$;

notify pgrst, 'reload schema';

select 'loja pronta' as resultado,
       (select count(*) from produtos) as produtos,
       (select count(*) from simulados) as simulados;
