import { describe, it, expect, vi, beforeEach } from 'vitest';
import { RoomsService } from './rooms.service';
import { RoomRepository } from '@/features/rooms/domain/ports';
import { Room } from '@/features/rooms/domain/entities';

function makeRoom(overrides: Partial<Room> = {}): Room {
  return {
    id: 'room-1',
    name: 'Cocina',
    icon: 'utensils',
    color: '#ef4444',
    created_at: new Date('2026-01-01'),
    updated_at: new Date('2026-01-01'),
    ...overrides,
  };
}

function makeMockRepo(): RoomRepository {
  return {
    findById: vi.fn(),
    findAll: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    findByName: vi.fn(),
  };
}

describe('RoomsService', () => {
  let repo: RoomRepository;
  let service: RoomsService;

  beforeEach(() => {
    repo = makeMockRepo();
    service = new RoomsService(repo, 'Ana', 'uid-1');
  });

  it('rechaza nombre vacío', async () => {
    const res = await service.createRoom({
      name: '',
      icon: 'home',
      color: '#000',
    });
    expect(res.success).toBe(false);
    expect(res.error).toBe('El nombre es requerido');
  });

  it('rechaza ambiente duplicado', async () => {
    vi.mocked(repo.findByName).mockResolvedValue(makeRoom());
    const res = await service.createRoom({
      name: 'Cocina',
      icon: 'utensils',
      color: '#ef4444',
    });
    expect(res.success).toBe(false);
    expect(res.error).toBe('Ya existe un ambiente con ese nombre');
  });

  it('crea ambiente correctamente', async () => {
    const room = makeRoom();
    vi.mocked(repo.findByName).mockResolvedValue(null);
    vi.mocked(repo.create).mockResolvedValue(room);

    const res = await service.createRoom({
      name: 'Cocina',
      icon: 'utensils',
      color: '#ef4444',
    });
    expect(res.success).toBe(true);
    expect(res.data).toEqual(room);
  });

  it('propaga error en deleteRoom', async () => {
    vi.mocked(repo.delete).mockRejectedValue(new Error('Restricted'));
    const res = await service.deleteRoom('room-1');
    expect(res.success).toBe(false);
    expect(res.error).toBe('Restricted');
  });
});
