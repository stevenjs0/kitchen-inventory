import { SupabaseClient } from '@supabase/supabase-js';
import {
  InventoryItem,
  CreateInventoryItemDTO,
  UpdateInventoryItemDTO,
  InventoryFilters,
  StockMovement,
  StockMovementReason,
} from '@/features/inventory/domain/entities';
import {
  InventoryRepository,
  MutationContext,
} from '@/features/inventory/domain/ports';
import {
  InsufficientStockError,
  ItemNotFoundError,
} from '@/features/inventory/domain/errors';

interface CategoryDB {
  id: string;
  name: string;
  description?: string | null;
  color?: string | null;
  room_id?: string | null;
}

interface LocationDB {
  id: string;
  name: string;
  section: string;
  side?: string | null;
  position?: string | null;
  level: string;
  full_path?: string | null;
  room_id?: string | null;
}

interface InventoryItemDB {
  id: string;
  name: string;
  category_id: string;
  location_id: string;
  stock_quantity: number;
  min_stock: number;
  unit: string;
  notes?: string | null;
  barcode?: string | null;
  expires_at?: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  last_stock_update?: string | null;
  created_by?: string | null;
  updated_by?: string | null;
  categories?: CategoryDB | null;
  locations?: LocationDB | null;
}

export class SupabaseInventoryRepository implements InventoryRepository {
  constructor(private db: SupabaseClient) {}

  private normalizeSearchValue(value: string | null | undefined): string {
    return value?.toLowerCase().trim() ?? '';
  }

  private matchesSearch(item: InventoryItem, searchValue: string): boolean {
    if (!searchValue) return true;

    const searchFields = [
      item.name,
      item.notes,
      item.barcode,
      item.category?.name,
      item.location?.full_path,
      item.location?.name,
      item.location?.section,
    ];

    return searchFields.some((field) =>
      this.normalizeSearchValue(field).includes(searchValue),
    );
  }

  private formatLocationPath(location: LocationDB): string {
    const computedPath = [
      location.section,
      location.side,
      location.position,
      location.level,
    ]
      .filter((segment): segment is string => Boolean(segment))
      .join(' / ');

    return location.full_path ?? (computedPath || location.name);
  }

  private toEntity(data: InventoryItemDB): InventoryItem {
    return {
      id: data.id,
      name: data.name,
      category_id: data.category_id,
      location_id: data.location_id,
      stock_quantity: data.stock_quantity,
      min_stock: data.min_stock,
      unit: data.unit,
      notes: data.notes ?? undefined,
      barcode: data.barcode ?? undefined,
      expires_at: data.expires_at ?? undefined,
      is_active: data.is_active,
      created_at: new Date(data.created_at),
      updated_at: new Date(data.updated_at),
      last_stock_update: data.last_stock_update
        ? new Date(data.last_stock_update)
        : undefined,
      created_by: data.created_by ?? undefined,
      updated_by: data.updated_by ?? undefined,
    category: data.categories
      ? {
          id: data.categories.id,
          name: data.categories.name,
          description: data.categories.description ?? undefined,
          color: data.categories.color ?? undefined,
          room_id: data.categories.room_id ?? undefined,
        }
      : undefined,
    location: data.locations
      ? {
          id: data.locations.id,
          name: data.locations.name,
          section: data.locations.section,
          side: data.locations.side ?? undefined,
          position: data.locations.position ?? undefined,
          level: data.locations.level,
          full_path: this.formatLocationPath(data.locations),
          room_id: data.locations.room_id ?? undefined,
        }
      : undefined,
    };
  }

  async findById(id: string): Promise<InventoryItem | null> {
    const { data, error } = await this.db
      .from('inventory_items')
      .select('*, categories(*), locations(*)')
      .eq('id', id)
      .eq('is_active', true)
      .maybeSingle();

    if (error) throw error;
    if (!data) return null;
    return this.toEntity(data as InventoryItemDB);
  }

  async findAll(filters?: InventoryFilters): Promise<InventoryItem[]> {
    let query = this.db
      .from('inventory_items')
      .select('*, categories(*), locations(*)')
      .eq('is_active', true);

    if (filters?.category_id) {
      query = query.eq('category_id', filters.category_id);
    }

  if (filters?.location_id) {
    query = query.eq('location_id', filters.location_id);
  }

  if (filters?.room_id) {
    query = query.or(`categories.room_id.eq.${filters.room_id},locations.room_id.eq.${filters.room_id}`);
  }

    if (filters?.stock_status === 'out') {
      query = query.eq('stock_quantity', 0);
    }

    const { data, error } = await query.order('created_at', { ascending: false });
    if (error) throw error;
    const items = data
      ? (data as InventoryItemDB[]).map((item) => this.toEntity(item))
      : [];

    const searchValue = this.normalizeSearchValue(filters?.search);
    const filteredItems = searchValue
      ? items.filter((item) => this.matchesSearch(item, searchValue))
      : items;

    if (filters?.stock_status === 'low') {
      return filteredItems.filter(
        (item) =>
          item.stock_quantity > 0 && item.stock_quantity < item.min_stock,
      );
    }

    return filteredItems;
  }

  async create(data: CreateInventoryItemDTO, ctx?: MutationContext): Promise<InventoryItem> {
    const { data: result, error } = await this.db
      .from('inventory_items')
      .insert({
        ...data,
        unit: data.unit || 'unidad',
        created_by: ctx?.createdBy ?? ctx?.updatedBy ?? null,
        updated_by: ctx?.updatedBy ?? ctx?.createdBy ?? null,
        created_by_uid: ctx?.userId ?? null,
        updated_by_uid: ctx?.userId ?? null,
      })
      .select('*, categories(*), locations(*)')
      .single();

    if (error) throw error;
    return this.toEntity(result as InventoryItemDB);
  }

  async createMany(
    data: CreateInventoryItemDTO[],
    ctx?: MutationContext,
  ): Promise<InventoryItem[]> {
    if (data.length === 0) return [];

    const { data: result, error } = await this.db
      .from('inventory_items')
      .insert(
        data.map((item) => ({
          ...item,
          unit: item.unit || 'unidad',
          created_by: ctx?.createdBy ?? ctx?.updatedBy ?? null,
          updated_by: ctx?.updatedBy ?? ctx?.createdBy ?? null,
          created_by_uid: ctx?.userId ?? null,
          updated_by_uid: ctx?.userId ?? null,
        })),
      )
      .select('*, categories(*), locations(*)');

    if (error) throw error;
    return (result ?? []).map((item) => this.toEntity(item as InventoryItemDB));
  }

  async update(
    id: string,
    data: UpdateInventoryItemDTO,
    ctx?: MutationContext,
  ): Promise<InventoryItem> {
    const { data: result, error } = await this.db
      .from('inventory_items')
      .update({
        ...data,
        updated_by: ctx?.updatedBy ?? null,
        updated_by_uid: ctx?.userId ?? null,
      })
      .eq('id', id)
      .eq('is_active', true)
      .select('*, categories(*), locations(*)')
      .maybeSingle();

    if (error) throw error;
    if (!result) throw new ItemNotFoundError();
    return this.toEntity(result as InventoryItemDB);
  }

  async delete(id: string): Promise<void> {
    const { error } = await this.db
      .from('inventory_items')
      .update({ is_active: false })
      .eq('id', id);

    if (error) throw error;
  }

  async updateStock(id: string, delta: number, ctx?: MutationContext): Promise<InventoryItem> {
    // Usar RPC transaccional (UPDATE + INSERT en stock_movements) cuando exista;
    // si aún no se aplicó la migración en Supabase, hacer fallback al loop CAS.
    const { error: rpcError } = await this.db.rpc('adjust_inventory_stock', {
      p_item_id: id,
      p_delta: delta,
      p_reason: 'manual',
      p_user_name: ctx?.updatedBy ?? null,
      p_user_uid: ctx?.userId ?? null,
    });

    if (!rpcError) {
      const updated = await this.findById(id);
      if (!updated) throw new ItemNotFoundError();
      return updated;
    }

    if (rpcError.message?.includes('ITEM_NOT_FOUND')) {
      throw new ItemNotFoundError();
    }

    if (rpcError.message?.includes('INSUFFICIENT_STOCK')) {
      const current = await this.findById(id);
      if (!current) throw new ItemNotFoundError();
      throw new InsufficientStockError(current);
    }

    const rpcMissing =
      rpcError.code === 'PGRST202' || rpcError.code === '42883';
    if (!rpcMissing) {
      throw rpcError;
    }

    const MAX_ATTEMPTS = 5;

    for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
      const { data: current, error: readError } = await this.db
        .from('inventory_items')
        .select('*, categories(*), locations(*)')
        .eq('id', id)
        .eq('is_active', true)
        .maybeSingle();

      if (readError) throw readError;
      if (!current) throw new ItemNotFoundError();

      const currentEntity = this.toEntity(current as InventoryItemDB);
      const nextStock = currentEntity.stock_quantity + delta;
      if (nextStock < 0) throw new InsufficientStockError(currentEntity);

      const { data: result, error } = await this.db
        .from('inventory_items')
        .update({
          stock_quantity: nextStock,
          last_stock_update: new Date().toISOString(),
          updated_by: ctx?.updatedBy ?? null,
          updated_by_uid: ctx?.userId ?? null,
        })
        .eq('id', id)
        .eq('stock_quantity', currentEntity.stock_quantity)
        .select('*, categories(*), locations(*)')
        .maybeSingle();

      if (error) throw error;
      if (result) return this.toEntity(result as InventoryItemDB);
    }

    throw new Error('No se pudo actualizar el stock, intentá de nuevo');
  }

  async findMissing(): Promise<InventoryItem[]> {
    const { data, error } = await this.db
      .from('inventory_items')
      .select('*, categories(*), locations(*)')
      .eq('stock_quantity', 0)
      .eq('is_active', true)
      .order('locations.section', { ascending: true });

    if (error) throw error;
    return data
      ? (data as InventoryItemDB[]).map((item) => this.toEntity(item))
      : [];
  }

  async search(query: string): Promise<InventoryItem[]> {
    const normalizedQuery = this.normalizeSearchValue(query);

    if (normalizedQuery.length < 2) {
      return [];
    }

    const items = await this.findAll();
    return items.filter((item) => this.matchesSearch(item, normalizedQuery));
  }

  async findByCategory(categoryId: string): Promise<InventoryItem[]> {
    const { data, error } = await this.db
      .from('inventory_items')
      .select('*, categories(*), locations(*)')
      .eq('category_id', categoryId)
      .eq('is_active', true);

    if (error) throw error;
    return data
      ? (data as InventoryItemDB[]).map((item) => this.toEntity(item))
      : [];
  }

  async findByLocation(locationId: string): Promise<InventoryItem[]> {
    const { data, error } = await this.db
      .from('inventory_items')
      .select('*, categories(*), locations(*)')
      .eq('location_id', locationId)
      .eq('is_active', true);

    if (error) throw error;
    return data
      ? (data as InventoryItemDB[]).map((item) => this.toEntity(item))
      : [];
  }

  async findByBarcode(barcode: string): Promise<InventoryItem | null> {
    const trimmed = barcode.trim();
    if (!trimmed) return null;

    const { data, error } = await this.db
      .from('inventory_items')
      .select('*, categories(*), locations(*)')
      .eq('barcode', trimmed)
      .eq('is_active', true)
      .maybeSingle();

    if (error) throw error;
    if (!data) return null;
    return this.toEntity(data as InventoryItemDB);
  }

  async getMovements(itemId: string, limit = 20): Promise<StockMovement[]> {
    const { data, error } = await this.db
      .from('stock_movements')
      .select('id, item_id, delta, previous_stock, new_stock, reason, created_at, created_by')
      .eq('item_id', itemId)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) {
      if (error.code === 'PGRST205' || error.code === '42P01') {
        return [];
      }
      throw error;
    }

    return (data ?? []).map((row) => ({
      id: row.id as string,
      item_id: row.item_id as string,
      delta: row.delta as number,
      previous_stock: row.previous_stock as number,
      new_stock: row.new_stock as number,
      reason: (row.reason as StockMovementReason) ?? 'manual',
      created_at: new Date(row.created_at as string),
      created_by: (row.created_by as string | null) ?? undefined,
    }));
  }
}
