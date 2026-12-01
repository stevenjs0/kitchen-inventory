import { describe, it, expect, vi, beforeEach } from 'vitest';
import { CategoriesService } from './categories.service';
import { CategoryRepository } from '@/features/categories/domain/ports';
import { Category } from '@/features/categories/domain/entities';

function makeCategory(overrides: Partial<Category> = {}): Category {
  return {
    id: 'cat-1',
    name: 'Lácteos',
    room_id: 'room-1',
    created_at: new Date('2026-01-01'),
    updated_at: new Date('2026-01-01'),
    ...overrides,
  };
}

function makeMockRepo(): CategoryRepository {
  return {
    findById: vi.fn(),
    findAll: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    findByName: vi.fn(),
    findByRoomId: vi.fn(),
  };
}

describe('CategoriesService', () => {
  let repo: CategoryRepository;
  let service: CategoriesService;

  beforeEach(() => {
    repo = makeMockRepo();
    service = new CategoriesService(repo, 'Ana', 'uid-1');
  });

  it('rechaza nombre vacío', async () => {
    const res = await service.createCategory({ name: '', room_id: 'room-1' });
    expect(res.success).toBe(false);
    expect(res.error).toBe('El nombre es requerido');
  });

  it('rechaza nombre duplicado en el mismo ambiente', async () => {
    vi.mocked(repo.findByName).mockResolvedValue(makeCategory());
    const res = await service.createCategory({
      name: 'Lácteos',
      room_id: 'room-1',
    });
    expect(res.success).toBe(false);
    expect(res.error).toContain('Ya existe una categoría');
  });

  it('crea categoría correctamente', async () => {
    const cat = makeCategory();
    vi.mocked(repo.findByName).mockResolvedValue(null);
    vi.mocked(repo.create).mockResolvedValue(cat);

    const res = await service.createCategory({
      name: 'Lácteos',
      room_id: 'room-1',
    });
    expect(res.success).toBe(true);
    expect(res.data).toEqual(cat);
  });

  it('propaga error en deleteCategory', async () => {
    vi.mocked(repo.delete).mockRejectedValue(new Error('FK constraint'));
    const res = await service.deleteCategory('cat-1');
    expect(res.success).toBe(false);
    expect(res.error).toBe('FK constraint');
  });
});
