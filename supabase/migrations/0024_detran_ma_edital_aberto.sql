-- =====================================================================
-- 25 · Detran MA: edital aberto (Edital 02/2026 do Concurso Unificado do Maranhão, banca FCC)
-- Assistente de Trânsito · nível médio · prova objetiva em 11/04/2027 (manhã), 50 questões de 5 alternativas, 4 horas.
-- Inscrições de 05/01 a 04/02/2027. Confira sempre no edital oficial da FCC.
-- Pode rodar mais de uma vez.
-- =====================================================================
update editais
   set situacao = 'aberto', data_prova = date '2027-04-11', banca = 'FCC', escolaridade = 'medio',
       n_alternativas = 5, duracao_min = 240, publicado = true, carreira = 'estaduais',
       observacoes = coalesce(observacoes, 'Edital 02/2026 do Concurso Unificado do Maranhão. Inscrições de 05/01 a 04/02/2027. Prova objetiva com 50 questões (20 de conhecimentos gerais e 30 de conhecimentos específicos).')
 where slug = 'detran-ma-assistente-transito';

-- conferência
select nome, situacao, data_prova, banca, escolaridade from editais where slug = 'detran-ma-assistente-transito';
