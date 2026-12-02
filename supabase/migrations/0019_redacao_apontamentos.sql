-- =====================================================================
-- 0019 · Redação: "onde melhorar" trecho a trecho e meta para a próxima redação
-- apontamentos = [{ "criterio": "c4", "trecho": "...", "problema": "...", "sugestao": "..." }]
-- Pode rodar mais de uma vez.
-- =====================================================================
alter table redacoes    add column if not exists apontamentos jsonb not null default '[]';
alter table redacoes    add column if not exists proxima text check (proxima is null or char_length(proxima) <= 600);
alter table redacoes_ia add column if not exists apontamentos jsonb not null default '[]';
alter table redacoes_ia add column if not exists proxima text;

-- conferência: deve mostrar 4
select count(*) as colunas_novas from information_schema.columns
 where table_schema = 'public' and table_name in ('redacoes', 'redacoes_ia') and column_name in ('apontamentos', 'proxima');
