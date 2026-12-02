-- =====================================================================
-- 22 · Nova carreira "Concursos Estaduais" (Detran e outros órgãos dos estados)
-- Aparece no painel (Produtos e Editais) e vira um quadro novo na aba Notícias.
-- Os 4 produtos do Detran MA passam para essa carreira.
-- Pode rodar mais de uma vez.
-- =====================================================================
do $$
declare t text; r record;
begin
  foreach t in array array['produtos', 'editais', 'noticias_concursos', 'noticias_imagens'] loop
    if to_regclass('public.' || t) is null then continue; end if;
    -- tira a regra antiga (só 4 carreiras) e põe a nova, com Concursos Estaduais
    for r in select conname from pg_constraint
              where contype = 'c' and conrelid = ('public.' || t)::regclass
                and pg_get_constraintdef(oid) ilike '%carreira%'
    loop
      execute format('alter table public.%I drop constraint %I', t, r.conname);
    end loop;
    execute format('alter table public.%I add constraint %I check (%s)', t, t || '_carreira_check',
      case when t = 'noticias_concursos' then '' else 'carreira is null or ' end
      || 'carreira in (''federais'',''civis'',''militares'',''guardas'',''estaduais'')');
  end loop;
end $$;

update produtos set carreira = 'estaduais'
 where slug in ('apostila-bizurada-detran-ma', 'simulados-detran-ma', 'caderno-500-questoes-detran-ma', 'historia-maranhao-detran-ma');

-- conferência: os produtos do Detran MA devem aparecer com carreira = estaduais
select nome, carreira from produtos where slug like '%detran-ma%' order by ordem;
