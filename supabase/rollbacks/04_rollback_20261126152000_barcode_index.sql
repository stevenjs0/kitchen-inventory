-- Rollback de 20261126152000_barcode_index.sql
-- Elimina el índice parcial de barcode conservando la columna original y sus datos.
BEGIN;

DROP INDEX IF EXISTS public.idx_inventory_items_barcode;

COMMIT;
