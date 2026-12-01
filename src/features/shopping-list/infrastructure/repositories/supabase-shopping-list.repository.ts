import { SupabaseClient } from '@supabase/supabase-js';
import {
  ShoppingListItem,
  CreateShoppingListItemDTO,
  UpdateShoppingListItemDTO,
} from '@/features/shopping-list/domain/entities';
import { ShoppingListRepository } from '@/features/shopping-list/domain/ports';
import type { MutationContext } from '@/features/inventory/domain/ports';

interface ShoppingListItemDB {
  id: string;
  inventory_item_id?: string | null;
  custom_name?: string | null;
  quantity_to_buy: number;
  unit: string;
  is_checked: boolean;
  notes?: string | null;
  created_at: string;
  updated_at: string;
  created_by?: string | null;
  updated_by?: string | null;
  inventory_items?: {
    name: string;
    stock_quantity: number;
    min_stock: number;
  } | null;
}

export class SupabaseShoppingListRepository implements ShoppingListRepository {
  constructor(private db: SupabaseClient) {}

  private toEntity(data: ShoppingListItemDB): ShoppingListItem {
    return {
      id: data.id,
      inventory_item_id: data.inventory_item_id ?? undefined,
      custom_name: data.custom_name ?? undefined,
      quantity_to_buy: data.quantity_to_buy,
      unit: data.unit,
      is_checked: data.is_checked,
      notes: data.notes ?? undefined,
      created_at: new Date(data.created_at),
      updated_at: new Date(data.updated_at),
      created_by: data.created_by ?? undefined,
      updated_by: data.updated_by ?? undefined,
      inventory_item_name: data.inventory_items?.name ?? undefined,
      current_stock: data.inventory_items?.stock_quantity ?? undefined,
      min_stock: data.inventory_items?.min_stock ?? undefined,
    };
  }

  async findAll(): Promise<ShoppingListItem[]> {
    const { data, error } = await this.db
      .from('shopping_list_items')
      .select('*, inventory_items(name, stock_quantity, min_stock)')
      .order('is_checked', { ascending: true })
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data
      ? (data as ShoppingListItemDB[]).map((row) => this.toEntity(row))
      : [];
  }

  async create(
    data: CreateShoppingListItemDTO,
    ctx?: MutationContext,
  ): Promise<ShoppingListItem> {
    const { data: result, error } = await this.db
      .from('shopping_list_items')
      .insert({
        inventory_item_id: data.inventory_item_id ?? null,
        custom_name: data.custom_name ?? null,
        quantity_to_buy: data.quantity_to_buy,
        unit: data.unit || 'unidad',
        notes: data.notes ?? null,
        created_by: ctx?.createdBy ?? ctx?.updatedBy ?? null,
        updated_by: ctx?.updatedBy ?? ctx?.createdBy ?? null,
        created_by_uid: ctx?.userId ?? null,
        updated_by_uid: ctx?.userId ?? null,
      })
      .select('*, inventory_items(name, stock_quantity, min_stock)')
      .single();

    if (error) throw error;
    return this.toEntity(result as ShoppingListItemDB);
  }

  async update(
    id: string,
    data: UpdateShoppingListItemDTO,
    ctx?: MutationContext,
  ): Promise<ShoppingListItem> {
    const { data: result, error } = await this.db
      .from('shopping_list_items')
      .update({
        ...data,
        updated_at: new Date().toISOString(),
        updated_by: ctx?.updatedBy ?? null,
        updated_by_uid: ctx?.userId ?? null,
      })
      .eq('id', id)
      .select('*, inventory_items(name, stock_quantity, min_stock)')
      .single();

    if (error) throw error;
    return this.toEntity(result as ShoppingListItemDB);
  }

  async delete(id: string): Promise<void> {
    const { error } = await this.db
      .from('shopping_list_items')
      .delete()
      .eq('id', id);
    if (error) throw error;
  }

  async deleteMany(ids: string[]): Promise<void> {
    if (ids.length === 0) return;
    const { error } = await this.db
      .from('shopping_list_items')
      .delete()
      .in('id', ids);
    if (error) throw error;
  }
}
