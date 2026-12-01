-- Backup completo previo a aplicar migraciones de Fases 3, 4 y 5.
-- Preserva todas las filas de producción en un schema aislado antes de cualquier DDL.
BEGIN;

CREATE SCHEMA IF NOT EXISTS backup_pre_v5;

DROP TABLE IF EXISTS backup_pre_v5.inventory_items;
DROP TABLE IF EXISTS backup_pre_v5.locations;
DROP TABLE IF EXISTS backup_pre_v5.categories;
DROP TABLE IF EXISTS backup_pre_v5.rooms;

CREATE TABLE backup_pre_v5.rooms AS SELECT * FROM public.rooms;
CREATE TABLE backup_pre_v5.categories AS SELECT * FROM public.categories;
CREATE TABLE backup_pre_v5.locations AS SELECT * FROM public.locations;
CREATE TABLE backup_pre_v5.inventory_items AS SELECT * FROM public.inventory_items;

COMMIT;
