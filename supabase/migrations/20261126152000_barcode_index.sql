-- Índice parcial para búsquedas rápidas por código de barras en ítems activos.
CREATE INDEX IF NOT EXISTS idx_inventory_items_barcode
  ON inventory_items (barcode)
  WHERE barcode IS NOT NULL AND is_active = true;
