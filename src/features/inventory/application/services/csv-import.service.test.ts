import { describe, it, expect, vi, beforeEach } from 'vitest';
import { CsvImportService } from './csv-import.service';
import { RoomsService } from '@/features/rooms/application/services/rooms.service';
import { CategoriesService } from '@/features/categories/application/services/categories.service';
import { LocationsService } from '@/features/locations/application/services/locations.service';
import { InventoryService } from '@/features/inventory/application/services/inventory.service';

describe('CsvImportService', () => {
  let roomsService: RoomsService;
  let categoriesService: CategoriesService;
  let locationsService: LocationsService;
  let inventoryService: InventoryService;
  let importer: CsvImportService;

  beforeEach(() => {
    roomsService = {
      getAllRooms: vi.fn().mockResolvedValue([]),
      createRoom: vi.fn().mockResolvedValue({
        success: true,
        data: { id: 'room-1', name: 'Cocina' },
      }),
    } as unknown as RoomsService;

    categoriesService = {
      getAllCategories: vi.fn().mockResolvedValue([]),
      createCategory: vi.fn().mockResolvedValue({
        success: true,
        data: { id: 'cat-1', name: 'Secos', room_id: 'room-1' },
      }),
    } as unknown as CategoriesService;

    locationsService = {
      getAllLocations: vi.fn().mockResolvedValue([]),
      createLocation: vi.fn().mockResolvedValue({
        success: true,
        data: {
          id: 'loc-1',
          name: 'Alacena - Medio',
          section: 'Alacena',
          level: 'Medio',
          room_id: 'room-1',
        },
      }),
    } as unknown as LocationsService;

    inventoryService = {
      getAllItems: vi.fn().mockResolvedValue([]),
      createManyItems: vi.fn().mockResolvedValue({
        success: true,
        data: [{ id: 'item-1', name: 'Arroz' }],
      }),
      updateItem: vi.fn().mockResolvedValue({ success: true }),
    } as unknown as InventoryService;

    importer = new CsvImportService(
      roomsService,
      categoriesService,
      locationsService,
      inventoryService,
    );
  });

  it('falla cuando el CSV no tiene filas de datos', async () => {
    const res = await importer.importItems(
      'nombre,categoria,ambiente,ubicacion_seccion,ubicacion_nivel,stock_actual,stock_minimo,unidad\n',
    );
    expect(res.success).toBe(false);
    expect(res.errors).toContain('No data rows found in CSV');
  });

  it('falla cuando excede el límite de 500 filas', async () => {
    const header =
      'nombre,categoria,ambiente,ubicacion_seccion,ubicacion_nivel,stock_actual,stock_minimo,unidad';
    const rows = Array.from({ length: 501 }, (_, i) => `Item${i},Cat,Cocina,Alacena,Alto,1,1,u`);
    const res = await importer.importItems([header, ...rows].join('\n'));
    expect(res.success).toBe(false);
    expect(res.errors).toContain('CSV exceeds 500 row limit');
  });

  it('omite filas sin nombre y registra error', async () => {
    const csv =
      'nombre,categoria,ambiente,ubicacion_seccion,ubicacion_nivel,stock_actual,stock_minimo,unidad\n,Secos,Cocina,Alacena,Medio,1,1,kg';
    const res = await importer.importItems(csv);
    expect(res.skipped).toBe(1);
    expect(res.errors).toContain('Row skipped: missing item name');
  });

  it('soporta BOM UTF-8 y crea room/category/location e items nuevos', async () => {
    const csv =
      '\uFEFFnombre,categoria,ambiente,ubicacion_seccion,ubicacion_nivel,stock_actual,stock_minimo,unidad\nArroz,Secos,Cocina,Alacena,Medio,3,1,kg';
    const res = await importer.importItems(csv);

    expect(res.success).toBe(true);
    expect(res.created).toBe(1);
    expect(roomsService.createRoom).toHaveBeenCalledTimes(1);
    expect(categoriesService.createCategory).toHaveBeenCalledTimes(1);
    expect(locationsService.createLocation).toHaveBeenCalledTimes(1);
    expect(inventoryService.createManyItems).toHaveBeenCalledTimes(1);
  });

  it('actualiza un item existente en lugar de duplicarlo', async () => {
    vi.mocked(roomsService.getAllRooms).mockResolvedValue([
      {
        id: 'room-1',
        name: 'Cocina',
        icon: 'utensils',
        color: '#000',
        created_at: new Date(),
        updated_at: new Date(),
      },
    ]);
    vi.mocked(categoriesService.getAllCategories).mockResolvedValue([
      {
        id: 'cat-1',
        name: 'Secos',
        room_id: 'room-1',
        created_at: new Date(),
        updated_at: new Date(),
      },
    ]);
    vi.mocked(locationsService.getAllLocations).mockResolvedValue([
      {
        id: 'loc-1',
        name: 'Alacena - Medio',
        section: 'Alacena',
        level: 'Medio',
        full_path: 'Alacena / Medio',
        room_id: 'room-1',
        created_at: new Date(),
        updated_at: new Date(),
      },
    ]);
    vi.mocked(inventoryService.getAllItems).mockResolvedValue([
      {
        id: 'item-existing',
        name: 'Arroz',
        category_id: 'cat-1',
        location_id: 'loc-1',
        stock_quantity: 1,
        min_stock: 1,
        unit: 'kg',
        is_active: true,
        created_at: new Date(),
        updated_at: new Date(),
      },
    ]);

    const csv =
      'nombre,categoria,ambiente,ubicacion_seccion,ubicacion_nivel,stock_actual,stock_minimo,unidad\nArroz,Secos,Cocina,Alacena,Medio,5,2,kg';
    const res = await importer.importItems(csv);

    expect(res.success).toBe(true);
    expect(res.updated).toBe(1);
    expect(res.created).toBe(0);
    expect(inventoryService.updateItem).toHaveBeenCalledWith(
      'item-existing',
      expect.objectContaining({ stock_quantity: 5, min_stock: 2 }),
    );
  });
});
