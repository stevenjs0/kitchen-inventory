CREATE TABLE IF NOT EXISTS stock_movements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  item_id UUID NOT NULL REFERENCES inventory_items(id) ON DELETE CASCADE,
  delta INTEGER NOT NULL,
  previous_stock INTEGER NOT NULL CHECK (previous_stock >= 0),
  new_stock INTEGER NOT NULL CHECK (new_stock >= 0),
  reason TEXT NOT NULL DEFAULT 'manual' CHECK (
    reason IN ('manual', 'purchase', 'edit', 'import', 'undo')
  ),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by TEXT,
  created_by_uid UUID
);

CREATE INDEX IF NOT EXISTS idx_stock_movements_item_created
  ON stock_movements (item_id, created_at DESC);

ALTER TABLE stock_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE stock_movements FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "stock_movements_select_authenticated" ON stock_movements;
CREATE POLICY "stock_movements_select_authenticated"
  ON stock_movements FOR SELECT
  USING (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "stock_movements_insert_authenticated" ON stock_movements;
CREATE POLICY "stock_movements_insert_authenticated"
  ON stock_movements FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE OR REPLACE FUNCTION adjust_inventory_stock(
  p_item_id UUID,
  p_delta INTEGER,
  p_reason TEXT DEFAULT 'manual',
  p_user_name TEXT DEFAULT NULL,
  p_user_uid UUID DEFAULT NULL
)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY INVOKER
AS $$
DECLARE
  v_prev INTEGER;
  v_next INTEGER;
BEGIN
  SELECT stock_quantity
    INTO v_prev
    FROM inventory_items
   WHERE id = p_item_id
     AND is_active = true
     FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'ITEM_NOT_FOUND';
  END IF;

  v_next := v_prev + p_delta;
  IF v_next < 0 THEN
    RAISE EXCEPTION 'INSUFFICIENT_STOCK';
  END IF;

  UPDATE inventory_items
     SET stock_quantity = v_next,
         last_stock_update = NOW(),
         updated_by = COALESCE(p_user_name, updated_by),
         updated_by_uid = COALESCE(p_user_uid, updated_by_uid)
   WHERE id = p_item_id;

  INSERT INTO stock_movements (
    item_id,
    delta,
    previous_stock,
    new_stock,
    reason,
    created_by,
    created_by_uid
  )
  VALUES (
    p_item_id,
    p_delta,
    v_prev,
    v_next,
    COALESCE(p_reason, 'manual'),
    p_user_name,
    p_user_uid
  );

  RETURN v_next;
END;
$$;
