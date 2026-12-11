ALTER TABLE inventory_items
  ADD COLUMN IF NOT EXISTS expires_at DATE;

CREATE INDEX IF NOT EXISTS idx_inventory_items_expires_at
  ON inventory_items (expires_at)
  WHERE expires_at IS NOT NULL AND is_active = true;
