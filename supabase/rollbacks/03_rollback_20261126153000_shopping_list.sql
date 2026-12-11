-- Rollback de 20261126153000_shopping_list.sql
-- Elimina políticas, índice y tabla shopping_list_items sin tocar tablas existentes.
BEGIN;

DROP POLICY IF EXISTS "shopping_list_delete_authenticated" ON public.shopping_list_items;
DROP POLICY IF EXISTS "shopping_list_update_authenticated" ON public.shopping_list_items;
DROP POLICY IF EXISTS "shopping_list_insert_authenticated" ON public.shopping_list_items;
DROP POLICY IF EXISTS "shopping_list_select_authenticated" ON public.shopping_list_items;
DROP INDEX IF EXISTS public.idx_shopping_list_checked;
DROP TABLE IF EXISTS public.shopping_list_items;

COMMIT;
