import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ShoppingListService } from './shopping-list.service';
import { ShoppingListRepository } from '@/features/shopping-list/domain/ports';
import { InventoryRepository } from '@/features/inventory/domain/ports';
import { InventoryItem } from '@/features/inventory/domain/entities';
import { ShoppingListItem } from '@/features/shopping-list/domain/entities';

function makeInventoryItem(overrides: Partial<InventoryItem> = {}): InventoryItem {
  return {
    id: 'inv-1',
    name: 'Leche',
    category_id: 'cat-1',
    location_id: 'loc-1',
    stock_quantity: 1,
    min_stock: 4,
    unit: 'litro',
    is_active: true,
    created_at: new Date(),
    updated_at: new Date(),
    ...overrides,
  };
}

function makeShoppingItem(overrides: Partial<ShoppingListItem> = {}): ShoppingListItem {
  return {
    id: 'shop-1',
    inventory_item_id: 'inv-1',
    quantity_to_buy: 3,
    unit: 'litro',
    is_checked: true,
    created_at: new Date(),
    updated_at: new Date(),
    ...overrides,
  };
}

describe('ShoppingListService', () => {
  let shoppingRepo: ShoppingListRepository;
  let inventoryRepo: InventoryRepository;
  let service: ShoppingListService;

  beforeEach(() => {
    shoppingRepo = {
      findAll: vi.fn().mockResolvedValue([]),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
      deleteMany: vi.fn(),
    };
    inventoryRepo = {
      findById: vi.fn(),
      findAll: vi.fn().mockResolvedValue([]),
      create: vi.fn(),
      createMany: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
      updateStock: vi.fn(),
      findMissing: vi.fn(),
      search: vi.fn(),
      findByCategory: vi.fn(),
      findByLocation: vi.fn(),
      findByBarcode: vi.fn(),
      getMovements: vi.fn().mockResolvedValue([]),
    };
    service = new ShoppingListService(shoppingRepo, inventoryRepo, 'Ana', 'u1');
  });

  it('sugiere artículos con stock por debajo del mínimo o agotados', async () => {
    vi.mocked(inventoryRepo.findAll).mockResolvedValue([
      makeInventoryItem({ id: 'inv-1', stock_quantity: 1, min_stock: 4 }),
      makeInventoryItem({ id: 'inv-2', stock_quantity: 0, min_stock: 0 }),
      makeInventoryItem({ id: 'inv-3', stock_quantity: 5, min_stock: 2 }),
    ]);

    const suggestions = await service.getRestockSuggestions();
    expect(suggestions).toHaveLength(2);
    expect(suggestions[0]).toMatchObject({
      inventory_item_id: 'inv-1',
      suggested_quantity: 3,
    });
    expect(suggestions[1]).toMatchObject({
      inventory_item_id: 'inv-2',
      suggested_quantity: 1,
    });
  });

  it('rechaza agregar ítem manual sin nombre o con cantidad <= 0', async () => {
    const emptyName = await service.addItem({ custom_name: '  ', quantity_to_buy: 1 });
    expect(emptyName.success).toBe(false);

    const badQty = await service.addItem({ custom_name: 'Pan', quantity_to_buy: 0 });
    expect(badQty.success).toBe(false);
  });

  it('commitPurchasedItems incrementa el stock exacto en inventory_items y limpia comprados', async () => {
    vi.mocked(shoppingRepo.findAll).mockResolvedValue([
      makeShoppingItem({ id: 's1', inventory_item_id: 'inv-1', quantity_to_buy: 3, is_checked: true }),
      makeShoppingItem({ id: 's2', inventory_item_id: undefined, custom_name: 'Pan', quantity_to_buy: 2, is_checked: true }),
      makeShoppingItem({ id: 's3', inventory_item_id: 'inv-2', quantity_to_buy: 1, is_checked: false }),
    ]);

    const res = await service.commitPurchasedItems();
    expect(res.success).toBe(true);
    expect(res.committedCount).toBe(2);
    expect(res.restockedItems).toBe(1);
    expect(inventoryRepo.updateStock).toHaveBeenCalledTimes(1);
    expect(inventoryRepo.updateStock).toHaveBeenCalledWith('inv-1', 3, {
      updatedBy: 'Ana',
      userId: 'u1',
    });
    expect(shoppingRepo.deleteMany).toHaveBeenCalledWith(['s1', 's2']);
  });
});
