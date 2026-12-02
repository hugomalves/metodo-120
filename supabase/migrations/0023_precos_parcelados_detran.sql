-- =====================================================================
-- 24 · Preços do Detran MA com o parcelamento da Kiwify
-- (o texto do preço também pode ser mudado no painel, em Produtos e loja > "Preço (como aparece)")
-- Pode rodar mais de uma vez.
-- =====================================================================
update produtos set preco = 'R$ 27,90 ou 6x de R$ 5,24' where slug = 'apostila-bizurada-detran-ma';
update produtos set preco = 'R$ 19,90 ou 4x de R$ 5,42' where slug = 'simulados-detran-ma';
update produtos set preco = 'R$ 14,90 ou 3x de R$ 5,32' where slug = 'caderno-500-questoes-detran-ma';
update produtos set preco = 'R$ 9,90 ou 2x de R$ 5,21'  where slug = 'historia-maranhao-detran-ma';

-- conferência: 4 linhas com o parcelamento
select nome, preco from produtos where slug like '%detran-ma%' order by ordem;
