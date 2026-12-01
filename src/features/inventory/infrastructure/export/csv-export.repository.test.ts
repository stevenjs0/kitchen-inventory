import { describe, it, expect } from 'vitest';
import { CsvExportRepository } from './csv-export.repository';
import { InventoryItem } from '@/features/inventory/domain/entities';
import { Room } from '@/features/rooms/domain/entities';

function makeItem(overrides: Partial<InventoryItem> = {}): InventoryItem {
  return {
    id: '1',
    name: 'Aceite de Oliva',
    category_id: 'c1',
    location_id: 'l1',
    stock_quantity: 2,
    min_stock: 1,
    unit: 'botella',
    notes: 'Extra virgen',
    is_active: true,
    created_at: new Date('2026-01-01'),
    updated_at: new Date('2026-01-01'),
    category: { id: 'c1', name: 'Aceites', room_id: 'r1' },
    location: {
      id: 'l1',
      name: 'Alacena 1',
      section: 'Alacena',
      level: 'Medio',
      side: 'Izquierdo',
      position: 'Adelante',
      full_path: 'Alacena / Izquierdo / Adelante / Medio',
      room_id: 'r1',
    },
    ...overrides,
  };
}

describe('CsvExportRepository', () => {
  const rooms: Room[] = [
    {
      id: 'r1',
      name: 'Cocina',
      icon: 'utensils',
      color: '#ef4444',
      created_at: new Date(),
      updated_at: new Date(),
    },
  ];

  it('exporta encabezados y filas correctamente', () => {
    const repo = new CsvExportRepository(rooms);
    const csv = repo.exportItems([makeItem()]);
    const lines = csv.split('\n');

    expect(lines).toHaveLength(2);
    expect(lines[0]).toBe(
      'nombre,categoria,ambiente,ubicacion_seccion,ubicacion_nivel,ubicacion_lado,ubicacion_posicion,stock_actual,stock_minimo,unidad,notas,fecha_vencimiento',
    );
    expect(lines[1]).toBe(
      'Aceite de Oliva,Aceites,Cocina,Alacena,Medio,Izquierdo,Adelante,2,1,botella,Extra virgen,',
    );
  });

  it('escapa comas y comillas dobles según RFC 4180', () => {
    const repo = new CsvExportRepository(rooms);
    const csv = repo.exportItems([
      makeItem({ name: 'Sal, "Fina"', notes: 'Línea 1\nLínea 2' }),
    ]);

    expect(csv).toContain('"Sal, ""Fina"""');
    expect(csv).toContain('"Línea 1\nLínea 2"');
  });

  it('neutraliza fórmulas potencialmente peligrosas (=, +, -, @)', () => {
    const repo = new CsvExportRepository(rooms);
    const csv = repo.exportItems([
      makeItem({ name: '=SUM(A1)', notes: '+cmd' }),
      makeItem({ name: '-1+1', notes: '@hack' }),
    ]);

    expect(csv).toContain("'=SUM(A1)");
    expect(csv).toContain("'+cmd");
    expect(csv).toContain("'-1+1");
    expect(csv).toContain("'@hack");
  });
});
