-- Rollback de 20261126153500_expiration_date.sql
-- Elimina índice y columna expires_at de inventory_items sin perder el resto de los datos.
BEGIN;

DROP INDEX IF EXISTS public.idx_inventory_items_expires_at;
ALTER TABLE public.inventory_items DROP COLUMN IF EXISTS expires_at;

COMMIT;
