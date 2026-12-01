-- Rollback de 20261201160000_stock_movements.sql
-- Revierte función RPC y tabla de historial de movimientos sin afectar inventory_items.
BEGIN;

DROP FUNCTION IF EXISTS public.adjust_inventory_stock(UUID, INTEGER, TEXT, TEXT, UUID);
DROP POLICY IF EXISTS "stock_movements_insert_authenticated" ON public.stock_movements;
DROP POLICY IF EXISTS "stock_movements_select_authenticated" ON public.stock_movements;
DROP INDEX IF EXISTS public.idx_stock_movements_item_created;
DROP TABLE IF EXISTS public.stock_movements;

COMMIT;
