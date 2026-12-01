export interface ShoppingListItem {
  id: string;
  inventory_item_id?: string;
  custom_name?: string;
  quantity_to_buy: number;
  unit: string;
  is_checked: boolean;
  notes?: string;
  created_at: Date;
  updated_at: Date;
  created_by?: string;
  updated_by?: string;
  inventory_item_name?: string;
  current_stock?: number;
  min_stock?: number;
}

export interface CreateShoppingListItemDTO {
  inventory_item_id?: string;
  custom_name?: string;
  quantity_to_buy: number;
  unit?: string;
  notes?: string;
}

export interface UpdateShoppingListItemDTO {
  quantity_to_buy?: number;
  is_checked?: boolean;
  notes?: string;
}

export interface RestockSuggestion {
  inventory_item_id: string;
  name: string;
  current_stock: number;
  min_stock: number;
  suggested_quantity: number;
  unit: string;
}

export interface CommitPurchaseResult {
  success: boolean;
  committedCount: number;
  restockedItems: number;
  error?: string;
}
