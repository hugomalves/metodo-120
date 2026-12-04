-- Método 120 · produtos da loja: Reta Final PM PE (destaque) + Extensivo Carreiras Policiais (7 cursos em PDF)
-- Rodar uma vez no SQL Editor. Rodar de novo não duplica nem apaga o que você editou no painel.
-- Preço e link da Kiwify: completar depois em Painel → Produtos e loja (até lá, o botão aparece como "Em breve").

-- Reta Final PM PE 2026 · Soldado: ligada ao edital (libera aulas, minissimulados e simulados dele) e em destaque
insert into produtos (slug, nome, tipo, descricao, beneficios, selo, ordem, venda_aberta, destaque, edital_id)
select 'reta-final-pmpe', 'Reta Final PM PE 2026 · Soldado', 'curso',
       'Preparação até a prova de 21 de fevereiro de 2027 (Instituto AOCP): plano diário de 2 horas com as 6 disciplinas do edital, aulas em PDF, minissimulados e simulados no padrão da banca.',
       array['Plano de estudo diário até o dia da prova, com reta final nas últimas semanas',
             'Aulas em PDF das 6 disciplinas do edital: teoria e questões',
             'Minissimulado em cada aula, com gabarito comentado',
             'Simulados completos no padrão AOCP, com a regra de corte do edital (30% por bloco, sem zerar disciplina)',
             'Banco de questões da AOCP liberado e caderno de erros'],
       'Reta final', 0, true, true, id
  from editais where slug = 'pmpe-2026-soldado'
on conflict (slug) do nothing;

insert into produto_editais (produto_id, edital_id)
select p.id, e.id from produtos p, editais e where p.slug = 'reta-final-pmpe' and e.slug = 'pmpe-2026-soldado'
on conflict do nothing;

insert into produtos (slug, nome, tipo, descricao, beneficios, selo, ordem, venda_aberta)
values
 ('extensivo-prf', 'Extensivo Carreiras Policiais · PRF', 'curso',
  'Preparação de 1 ano, 2 horas por dia, para Policial Rodoviário Federal: base policial comum a todas as carreiras e a trilha específica da PRF.',
  array['Plano de estudo diário de 2 horas, por 1 ano', 'Base policial comum: o que cai em todas as carreiras', 'Trilha PRF: Legislação de Trânsito e Física', 'Aulas em PDF com questões e minissimulado em cada aula', 'Revisões programadas e simulados no padrão da banca'],
  'Extensivo', 1, true),
 ('extensivo-pf', 'Extensivo Carreiras Policiais · PF', 'curso',
  'Preparação de 1 ano, 2 horas por dia, para a Polícia Federal: base policial comum a todas as carreiras e a trilha específica da PF.',
  array['Plano de estudo diário de 2 horas, por 1 ano', 'Base policial comum: o que cai em todas as carreiras', 'Trilha PF: Tecnologia da Informação e Contabilidade', 'Aulas em PDF com questões e minissimulado em cada aula', 'Revisões programadas e simulados no padrão da banca'],
  'Extensivo', 2, true),
 ('extensivo-policia-civil', 'Extensivo Carreiras Policiais · Polícia Civil', 'curso',
  'Preparação de 1 ano, 2 horas por dia, para a Polícia Civil: base policial comum a todas as carreiras e a trilha específica da Polícia Civil.',
  array['Plano de estudo diário de 2 horas, por 1 ano', 'Base policial comum: o que cai em todas as carreiras', 'Trilha Polícia Civil: Contabilidade e Medicina Legal', 'Aulas em PDF com questões e minissimulado em cada aula', 'Revisões programadas e simulados no padrão da banca'],
  'Extensivo', 3, true),
 ('extensivo-policia-militar', 'Extensivo Carreiras Policiais · Polícia Militar', 'curso',
  'Preparação de 1 ano, 2 horas por dia, para a Polícia Militar: base policial comum a todas as carreiras e a trilha específica da PM.',
  array['Plano de estudo diário de 2 horas, por 1 ano', 'Base policial comum: o que cai em todas as carreiras', 'Trilha PM: Geografia e História do estado e Atualidades', 'Aulas em PDF com questões e minissimulado em cada aula', 'Revisões programadas e simulados no padrão da banca'],
  'Extensivo', 4, true),
 ('extensivo-policia-penal', 'Extensivo Carreiras Policiais · Polícia Penal', 'curso',
  'Preparação de 1 ano, 2 horas por dia, para a Polícia Penal estadual e federal: base policial comum a todas as carreiras e a trilha específica da Polícia Penal.',
  array['Plano de estudo diário de 2 horas, por 1 ano', 'Base policial comum: o que cai em todas as carreiras', 'Trilha Polícia Penal: Lei de Execução Penal (LEP)', 'Aulas em PDF com questões e minissimulado em cada aula', 'Revisões programadas e simulados no padrão da banca'],
  'Extensivo', 5, true),
 ('extensivo-prf-administrativo', 'Extensivo Carreiras Policiais · PRF Administrativo', 'curso',
  'Preparação de 1 ano, 2 horas por dia, para os cargos administrativos da PRF: base comum e a trilha específica do cargo administrativo.',
  array['Plano de estudo diário de 2 horas, por 1 ano', 'Base comum: o que mais cai nas provas', 'Trilha PRF Administrativo: conhecimentos específicos do cargo', 'Aulas em PDF com questões e minissimulado em cada aula', 'Revisões programadas e simulados no padrão da banca'],
  'Extensivo', 6, true),
 ('extensivo-guardas-municipais', 'Extensivo Carreiras Policiais · Guardas Municipais', 'curso',
  'Preparação de 1 ano, 2 horas por dia, para as Guardas Municipais: base policial comum a todas as carreiras e a trilha específica das Guardas.',
  array['Plano de estudo diário de 2 horas, por 1 ano', 'Base policial comum: o que cai em todas as carreiras', 'Trilha Guardas Municipais: Estatuto Geral das Guardas Municipais e legislação do município', 'Aulas em PDF com questões e minissimulado em cada aula', 'Revisões programadas e simulados no padrão da banca'],
  'Extensivo', 7, true)
on conflict (slug) do nothing;

-- conferência: devem aparecer os 8 produtos (Reta Final primeiro)
select ordem, nome, case when destaque then 'destaque' else '' end as destaque,
       case when checkout_url is null then 'falta o link da Kiwify' else 'pronto para vender' end as situacao
  from produtos where slug like 'extensivo-%' or slug = 'reta-final-pmpe' order by ordem;
