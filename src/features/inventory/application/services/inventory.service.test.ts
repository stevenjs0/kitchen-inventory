import { describe, it, expect, vi, beforeEach } from 'vitest';
import { InventoryService } from './inventory.service';
import { InventoryRepository } from '@/features/inventory/domain/ports';
import { InventoryItem } from '@/features/inventory/domain/entities';
import {
  InsufficientStockError,
  ItemNotFoundError,
} from '@/features/inventory/domain/errors';

function makeItem(overrides: Partial<InventoryItem> = {}): InventoryItem {
  return {
    id: 'item-1',
    name: 'Arroz',
    category_id: 'cat-1',
    location_id: 'loc-1',
    stock_quantity: 5,
    min_stock: 2,
    unit: 'kg',
    is_active: true,
    created_at: new Date('2026-01-01'),
    updated_at: new Date('2026-01-01'),
    ...overrides,
  };
}

function makeMockRepo(): InventoryRepository {
  return {
    findById: vi.fn(),
    findAll: vi.fn(),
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
}

describe('InventoryService', () => {
  let repo: InventoryRepository;
  let service: InventoryService;

  beforeEach(() => {
    repo = makeMockRepo();
    service = new InventoryService(repo, 'Ana', 'uid-1');
  });

  describe('createItem', () => {
    it('rechaza nombre vacío', async () => {
      const res = await service.createItem({
        name: '   ',
        category_id: 'cat-1',
        location_id: 'loc-1',
        stock_quantity: 1,
        min_stock: 1,
      });
      expect(res.success).toBe(false);
      expect(res.error).toBe('El nombre es requerido');
      expect(repo.create).not.toHaveBeenCalled();
    });

    it('rechaza stock negativo', async () => {
      const res = await service.createItem({
        name: 'Arroz',
        category_id: 'cat-1',
        location_id: 'loc-1',
        stock_quantity: -1,
        min_stock: 1,
      });
      expect(res.success).toBe(false);
      expect(res.error).toBe('El stock no puede ser negativo');
    });

    it('crea item con contexto de auditoría', async () => {
      const created = makeItem();
      vi.mocked(repo.create).mockResolvedValue(created);

      const res = await service.createItem({
        name: 'Arroz',
        category_id: 'cat-1',
        location_id: 'loc-1',
        stock_quantity: 5,
        min_stock: 2,
      });

      expect(res.success).toBe(true);
      expect(res.data).toEqual(created);
      expect(repo.create).toHaveBeenCalledWith(expect.any(Object), {
        createdBy: 'Ana',
        updatedBy: 'Ana',
        userId: 'uid-1',
      });
    });
  });

  describe('updateItem', () => {
    it('rechaza nombre vacío cuando se provee', async () => {
      const res = await service.updateItem('item-1', { name: '  ' });
      expect(res.success).toBe(false);
      expect(res.error).toBe('El nombre no puede estar vacío');
      expect(repo.findById).not.toHaveBeenCalled();
    });

    it('rechaza stock_quantity negativo', async () => {
      const res = await service.updateItem('item-1', { stock_quantity: -2 });
      expect(res.success).toBe(false);
      expect(res.error).toBe('El stock no puede ser negativo');
    });

    it('rechaza min_stock negativo', async () => {
      const res = await service.updateItem('item-1', { min_stock: -1 });
      expect(res.success).toBe(false);
      expect(res.error).toBe('El stock mínimo no puede ser negativo');
    });

    it('retorna error si el item no existe', async () => {
      vi.mocked(repo.findById).mockResolvedValue(null);
      const res = await service.updateItem('missing', { name: 'Fideos' });
      expect(res.success).toBe(false);
      expect(res.error).toBe('Item no encontrado');
    });

    it('actualiza item existente correctamente', async () => {
      const existing = makeItem();
      const updated = makeItem({ name: 'Fideos' });
      vi.mocked(repo.findById).mockResolvedValue(existing);
      vi.mocked(repo.update).mockResolvedValue(updated);

      const res = await service.updateItem('item-1', { name: 'Fideos' });
      expect(res.success).toBe(true);
      expect(res.data?.name).toBe('Fideos');
    });
  });

  describe('updateStock', () => {
    it('retorna estado autoritativo cuando InsufficientStockError', async () => {
      const current = makeItem({ stock_quantity: 0 });
      vi.mocked(repo.updateStock).mockRejectedValue(
        new InsufficientStockError(current),
      );

      const res = await service.updateStock('item-1', -1);
      expect(res.success).toBe(false);
      expect(res.data).toEqual(current);
    });

    it('retorna error cuando ItemNotFoundError', async () => {
      vi.mocked(repo.updateStock).mockRejectedValue(new ItemNotFoundError());
      const res = await service.updateStock('item-1', 1);
      expect(res.success).toBe(false);
      expect(res.error).toBeDefined();
    });
  });

  describe('searchItems', () => {
    it('retorna vacío si query tiene menos de 2 caracteres', async () => {
      const res = await service.searchItems('a');
      expect(res).toEqual([]);
      expect(repo.search).not.toHaveBeenCalled();
    });

    it('delega al repositorio con query válida', async () => {
      const items = [makeItem()];
      vi.mocked(repo.search).mockResolvedValue(items);
      const res = await service.searchItems('arr');
      expect(res).toEqual(items);
      expect(repo.search).toHaveBeenCalledWith('arr');
    });
  });
});
