-- =====================================================================
-- 21 · Kiwify: liberar TODOS os produtos de uma mesma compra (order bump)
-- Antes, o site liberava só o primeiro produto de cada pedido.
-- Agora cada produto do pedido é liberado (e conferido) separadamente.
-- Pode rodar mais de uma vez.
-- =====================================================================

-- 1. compras de quem ainda não tem cadastro: um pedido pode ter vários produtos
alter table compras_pendentes drop constraint if exists compras_pendentes_order_id_key;
create unique index if not exists compras_pendentes_pedido_produto on compras_pendentes (order_id, produto_id);

-- 2. libera um produto do pedido; repetir o mesmo produto do mesmo pedido não duplica
create or replace function kiwify_compra_aprovada(p_email text, p_produto_kiwify text, p_order text)
returns text
language plpgsql security definer set search_path = public as $$
declare v_prod uuid; v_aluno uuid; v_turma uuid;
begin
  select id into v_prod from produtos where kiwify_product_id = p_produto_kiwify;
  if v_prod is null then return 'produto desconhecido'; end if;
  if exists (select 1 from matriculas where checkout_ref = p_order and produto_id = v_prod) then return 'já processado'; end if;

  select u.id into v_aluno from auth.users u join perfis p on p.id = u.id
   where lower(u.email) = lower(trim(p_email)) and p.papel = 'aluno';
  if v_aluno is null then
    insert into compras_pendentes (email, produto_id, order_id) values (lower(trim(p_email)), v_prod, p_order)
    on conflict (order_id, produto_id) do nothing;
    return 'aguardando cadastro';
  end if;

  v_turma := proxima_turma(v_prod);
  insert into matriculas (aluno_id, produto_id, turma_id, origem, checkout_ref)
  values (v_aluno, v_prod, v_turma, 'checkout', p_order);
  update perfis set turma_id = coalesce(v_turma, turma_id) where id = v_aluno;
  perform _seguir_edital_do_produto(v_aluno, v_prod);
  return 'acesso liberado';
end $$;

revoke execute on function kiwify_compra_aprovada(text, text, text) from public, anon, authenticated;
grant execute on function kiwify_compra_aprovada(text, text, text) to service_role;

-- conferência: deve mostrar pronto = true
select exists (select 1 from pg_indexes where indexname = 'compras_pendentes_pedido_produto') as pronto;
