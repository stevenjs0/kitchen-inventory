CREATE TABLE IF NOT EXISTS shopping_list_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  inventory_item_id UUID REFERENCES inventory_items(id) ON DELETE CASCADE,
  custom_name TEXT,
  quantity_to_buy INTEGER NOT NULL DEFAULT 1 CHECK (quantity_to_buy > 0),
  unit VARCHAR(50) NOT NULL DEFAULT 'unidad',
  is_checked BOOLEAN NOT NULL DEFAULT false,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by TEXT,
  updated_by TEXT,
  created_by_uid UUID,
  updated_by_uid UUID,
  CONSTRAINT shopping_list_item_has_target CHECK (
    inventory_item_id IS NOT NULL OR (custom_name IS NOT NULL AND length(trim(custom_name)) > 0)
  )
);

CREATE INDEX IF NOT EXISTS idx_shopping_list_checked
  ON shopping_list_items (is_checked, created_at);

ALTER TABLE shopping_list_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE shopping_list_items FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "shopping_list_select_authenticated" ON shopping_list_items;
CREATE POLICY "shopping_list_select_authenticated"
  ON shopping_list_items FOR SELECT
  USING (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "shopping_list_insert_authenticated" ON shopping_list_items;
CREATE POLICY "shopping_list_insert_authenticated"
  ON shopping_list_items FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "shopping_list_update_authenticated" ON shopping_list_items;
CREATE POLICY "shopping_list_update_authenticated"
  ON shopping_list_items FOR UPDATE
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "shopping_list_delete_authenticated" ON shopping_list_items;
CREATE POLICY "shopping_list_delete_authenticated"
  ON shopping_list_items FOR DELETE
  USING (auth.uid() IS NOT NULL);
