import { describe, it, expect, vi, beforeEach } from 'vitest';
import { LocationsService } from './locations.service';
import { LocationRepository } from '@/features/locations/domain/ports';
import { Location } from '@/features/locations/domain/entities';

function makeLocation(overrides: Partial<Location> = {}): Location {
  return {
    id: 'loc-1',
    name: 'Alacena Alta',
    section: 'Alacena',
    level: 'Alto',
    full_path: 'Alacena / Alto',
    room_id: 'room-1',
    created_at: new Date('2026-01-01'),
    updated_at: new Date('2026-01-01'),
    ...overrides,
  };
}

function makeMockRepo(): LocationRepository {
  return {
    findById: vi.fn(),
    findAll: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    findByName: vi.fn(),
    findBySection: vi.fn(),
    findByRoomId: vi.fn(),
  };
}

describe('LocationsService', () => {
  let repo: LocationRepository;
  let service: LocationsService;

  beforeEach(() => {
    repo = makeMockRepo();
    service = new LocationsService(repo, 'Ana', 'uid-1');
  });

  it('rechaza nombre vacío', async () => {
    const res = await service.createLocation({
      name: ' ',
      section: 'Alacena',
      level: 'Alto',
      room_id: 'room-1',
    });
    expect(res.success).toBe(false);
    expect(res.error).toBe('El nombre es requerido');
  });

  it('rechaza sección vacía', async () => {
    const res = await service.createLocation({
      name: 'Estante 1',
      section: '',
      level: 'Alto',
      room_id: 'room-1',
    });
    expect(res.success).toBe(false);
    expect(res.error).toBe('La sección es requerida');
  });

  it('rechaza nombre duplicado en el mismo ambiente', async () => {
    vi.mocked(repo.findByName).mockResolvedValue(makeLocation());
    const res = await service.createLocation({
      name: 'Alacena Alta',
      section: 'Alacena',
      level: 'Alto',
      room_id: 'room-1',
    });
    expect(res.success).toBe(false);
    expect(res.error).toContain('Ya existe una ubicación');
  });

  it('propaga error en deleteLocation', async () => {
    vi.mocked(repo.delete).mockRejectedValue(new Error('DB error'));
    const res = await service.deleteLocation('loc-1');
    expect(res.success).toBe(false);
    expect(res.error).toBe('DB error');
  });
});
