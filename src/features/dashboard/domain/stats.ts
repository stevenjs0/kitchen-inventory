import { InventoryItem, type StockStatus } from '@/features/inventory/domain/entities';
import { getExpirationStatus } from '@/features/inventory/domain/expiration';
import { Room } from '@/features/rooms/domain/entities';

export interface DashboardKpis {
  total: number;
  outOfStock: number;
  lowStock: number;
  expiringSoonOrExpired: number;
}

// Se agrupa por conteo de ítems: sumar stock_quantity cruzaría unidades
// incompatibles (litros + unidades) dentro del mismo grupo.
export interface StockByCategory {
  categoryId: string;
  name: string;
  color: string;
  itemCount: number;
}

export interface StockByRoom {
  roomId: string;
  name: string;
  color: string;
  itemCount: number;
}

export interface StockByLocation {
  locationId: string;
  name: string;
  color: string;
  itemCount: number;
}

/** Fila del gráfico de estados; `status` usa el enum canónico del dominio. */
export interface StockStatusEntry {
  status: StockStatus;
  count: number;
  label: string;
}

export function aggregateStockByCategory(
  items: InventoryItem[],
): StockByCategory[] {
  const acc = new Map<string, StockByCategory>();
  for (const item of items) {
    if (!item.category) continue;
    const existing = acc.get(item.category.id);
    if (existing) {
      existing.itemCount += 1;
    } else {
      acc.set(item.category.id, {
        categoryId: item.category.id,
        name: item.category.name,
        color: item.category.color ?? '#6B7280',
        itemCount: 1,
      });
    }
  }
  return [...acc.values()].sort((a, b) => b.itemCount - a.itemCount);
}

export function aggregateStockByRoom(
  items: InventoryItem[],
  rooms: Room[],
): StockByRoom[] {
  const roomById = new Map(rooms.map((room) => [room.id, room]));
  const acc = new Map<string, StockByRoom>();
  for (const item of items) {
    const roomId = item.location?.room_id ?? item.category?.room_id;
    const room = roomId ? roomById.get(roomId) : undefined;
    if (!room) continue;
    const existing = acc.get(room.id);
    if (existing) {
      existing.itemCount += 1;
    } else {
      acc.set(room.id, {
        roomId: room.id,
        name: room.name,
        color: room.color ?? '#6B7280',
        itemCount: 1,
      });
    }
  }
  return [...acc.values()].sort((a, b) => b.itemCount - a.itemCount);
}

export function aggregateStockByLocation(
  items: InventoryItem[],
  rooms: Room[],
): StockByLocation[] {
  const roomById = new Map(rooms.map((room) => [room.id, room]));
  const acc = new Map<string, StockByLocation>();
  for (const item of items) {
    const loc = item.location;
    if (!loc) continue;
    const existing = acc.get(loc.id);
    if (existing) {
      existing.itemCount += 1;
    } else {
      const room = loc.room_id ? roomById.get(loc.room_id) : undefined;
      acc.set(loc.id, {
        locationId: loc.id,
        name: loc.name,
        color: room?.color ?? '#6B7280',
        itemCount: 1,
      });
    }
  }
  return [...acc.values()].sort((a, b) => b.itemCount - a.itemCount);
}

export function aggregateStockStatus(items: InventoryItem[]): StockStatusEntry[] {
  let normal = 0;
  let low = 0;
  let out = 0;

  for (const item of items) {
    if (item.stock_quantity <= 0) {
      out += 1;
    } else if (item.stock_quantity < item.min_stock) {
      low += 1;
    } else {
      normal += 1;
    }
  }

  const result: StockStatusEntry[] = [
    { status: 'normal', count: normal, label: 'Normal' },
    { status: 'low', count: low, label: 'Bajo' },
    { status: 'out', count: out, label: 'Agotado' },
  ];
  return result.filter((entry) => entry.count > 0);
}

export function computeDashboardKpis(
  items: InventoryItem[],
  referenceDate: Date = new Date(),
): DashboardKpis {
  let outOfStock = 0;
  let lowStock = 0;
  let expiringSoonOrExpired = 0;

  for (const item of items) {
    if (item.stock_quantity <= 0) {
      outOfStock += 1;
    } else if (item.stock_quantity < item.min_stock) {
      lowStock += 1;
    }

    const exp = getExpirationStatus(item.expires_at, referenceDate);
    if (exp.status === 'expired' || exp.status === 'expiring_soon') {
      expiringSoonOrExpired += 1;
    }
  }

  return {
    total: items.length,
    outOfStock,
    lowStock,
    expiringSoonOrExpired,
  };
}

export function getRestockPriorityItems(
  items: InventoryItem[],
  limit = 5,
): InventoryItem[] {
  return items
    .filter(
      (item) =>
        item.stock_quantity <= 0 || item.stock_quantity < item.min_stock,
    )
    .sort((a, b) => {
      if (a.stock_quantity === 0 && b.stock_quantity > 0) return -1;
      if (b.stock_quantity === 0 && a.stock_quantity > 0) return 1;
      const deficitA = a.min_stock - a.stock_quantity;
      const deficitB = b.min_stock - b.stock_quantity;
      return deficitB - deficitA;
    })
    .slice(0, limit);
}
