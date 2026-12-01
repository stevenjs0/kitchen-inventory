import { describe, expect, it } from 'vitest';
import { InventoryItem } from '@/features/inventory/domain/entities';
import { Room } from '@/features/rooms/domain/entities';
import {
  aggregateStockByCategory,
  aggregateStockByLocation,
  aggregateStockByRoom,
  aggregateStockStatus,
  computeDashboardKpis,
  getRestockPriorityItems,
} from '@/features/dashboard/domain/stats';

function makeItem(
  overrides: Partial<InventoryItem> & { id: string },
): InventoryItem {
  return {
    name: 'Item',
    category_id: 'cat',
    location_id: 'loc',
    stock_quantity: 1,
    min_stock: 1,
    unit: 'unidad',
    is_active: true,
    created_at: new Date(),
    updated_at: new Date(),
    ...overrides,
  };
}

describe('aggregateStockByCategory', () => {
  it('counts items per category, sorted by item count desc', () => {
    const items = [
      makeItem({
        id: 'a',
        stock_quantity: 2,
        unit: 'litro',
        category: { id: 'cat1', name: 'A', color: '#ffffff' },
      }),
      makeItem({
        id: 'b',
        stock_quantity: 5,
        unit: 'unidad',
        category: { id: 'cat1', name: 'A', color: '#ffffff' },
      }),
      makeItem({
        id: 'c',
        stock_quantity: 3,
        unit: 'litro',
        category: { id: 'cat2', name: 'B', color: '#000000' },
      }),
      makeItem({ id: 'd', stock_quantity: 7, category: undefined }),
    ];

    const result = aggregateStockByCategory(items);

    expect(result).toEqual([
      { categoryId: 'cat1', name: 'A', color: '#ffffff', itemCount: 2 },
      { categoryId: 'cat2', name: 'B', color: '#000000', itemCount: 1 },
    ]);
  });
});

describe('aggregateStockByRoom', () => {
  it('groups by room and falls back to category room', () => {
    const rooms: Room[] = [
      {
        id: 'room1',
        name: 'Cocina',
        icon: 'ChefHat',
        color: '#F97316',
        created_at: new Date(),
        updated_at: new Date(),
      },
    ];

    const items = [
      makeItem({
        id: 'a',
        stock_quantity: 4,
        location: {
          id: 'loc1',
          name: 'Alacena',
          section: 'Alacena',
          level: '1',
          full_path: 'Alacena 1',
          room_id: 'room1',
        },
      }),
      makeItem({
        id: 'b',
        stock_quantity: 1,
        category: { id: 'cat1', name: 'Granos', room_id: 'room1' },
      }),
      makeItem({ id: 'c', stock_quantity: 9, location: undefined }),
    ];

    const result = aggregateStockByRoom(items, rooms);

    expect(result).toEqual([
      { roomId: 'room1', name: 'Cocina', color: '#F97316', itemCount: 2 },
    ]);
  });
});

describe('aggregateStockByLocation', () => {
  it('groups by location and derives color from its room', () => {
    const rooms: Room[] = [
      {
        id: 'room1',
        name: 'Cocina',
        icon: 'ChefHat',
        color: '#F97316',
        created_at: new Date(),
        updated_at: new Date(),
      },
    ];

    const items = [
      makeItem({
        id: 'a',
        stock_quantity: 4,
        location: {
          id: 'loc1',
          name: 'Alacena',
          section: 'Alacena',
          level: '1',
          full_path: 'Alacena 1',
          room_id: 'room1',
        },
      }),
      makeItem({
        id: 'b',
        stock_quantity: 1,
        location: {
          id: 'loc1',
          name: 'Alacena',
          section: 'Alacena',
          level: '1',
          full_path: 'Alacena 1',
          room_id: 'room1',
        },
      }),
      makeItem({ id: 'c', stock_quantity: 9, location: undefined }),
    ];

    const result = aggregateStockByLocation(items, rooms);

    expect(result).toEqual([
      {
        locationId: 'loc1',
        name: 'Alacena',
        color: '#F97316',
        itemCount: 2,
      },
    ]);
  });

  it('falls back to a default color when the room is unknown', () => {
    const items = [
      makeItem({
        id: 'a',
        stock_quantity: 2,
        location: {
          id: 'loc2',
          name: 'Nevera',
          section: 'Nevera',
          level: '1',
          full_path: 'Nevera 1',
          room_id: 'missing',
        },
      }),
    ];

    const result = aggregateStockByLocation(items, []);

    expect(result).toEqual([
      {
        locationId: 'loc2',
        name: 'Nevera',
        color: '#6B7280',
        itemCount: 1,
      },
    ]);
  });
});

describe('aggregateStockStatus', () => {
  it('classifies normal, low and out and filters zero counts', () => {
    const items = [
      makeItem({ id: 'a', stock_quantity: 5, min_stock: 1 }),
      makeItem({ id: 'b', stock_quantity: 0, min_stock: 2 }),
      makeItem({ id: 'c', stock_quantity: 1, min_stock: 3 }),
    ];

    const result = aggregateStockStatus(items);

    expect(result).toEqual([
      { status: 'normal', count: 1, label: 'Normal' },
      { status: 'low', count: 1, label: 'Bajo' },
      { status: 'out', count: 1, label: 'Agotado' },
    ]);
  });
});

describe('computeDashboardKpis', () => {
  it('computes empty KPIs when there are no items', () => {
    expect(computeDashboardKpis([], new Date('2026-06-10T12:00:00Z'))).toEqual({
      total: 0,
      outOfStock: 0,
      lowStock: 0,
      expiringSoonOrExpired: 0,
    });
  });

  it('computes outOfStock, lowStock and expiringSoonOrExpired counts', () => {
    const ref = new Date('2026-06-10T12:00:00Z');
    const items = [
      makeItem({ id: 'a', stock_quantity: 0, min_stock: 2, expires_at: '2026-06-09' }),
      makeItem({ id: 'b', stock_quantity: 1, min_stock: 3, expires_at: '2026-06-12' }),
      makeItem({ id: 'c', stock_quantity: 5, min_stock: 2, expires_at: '2026-07-01' }),
    ];

    expect(computeDashboardKpis(items, ref)).toEqual({
      total: 3,
      outOfStock: 1,
      lowStock: 1,
      expiringSoonOrExpired: 2,
    });
  });
});

describe('getRestockPriorityItems', () => {
  it('prioritizes out-of-stock items and larger deficits up to limit', () => {
    const items = [
      makeItem({ id: 'ok', stock_quantity: 5, min_stock: 2 }),
      makeItem({ id: 'low1', stock_quantity: 1, min_stock: 2 }),
      makeItem({ id: 'out1', stock_quantity: 0, min_stock: 3 }),
      makeItem({ id: 'low2', stock_quantity: 1, min_stock: 5 }),
    ];

    const res = getRestockPriorityItems(items, 2);
    expect(res.map((i) => i.id)).toEqual(['out1', 'low2']);
  });
});
