import { InventoryItem } from '@/features/inventory/domain/entities';
import { ExportRepository } from '@/features/inventory/domain/ports';
import { Room } from '@/features/rooms/domain/entities';

const CSV_HEADERS = [
  'nombre',
  'categoria',
  'ambiente',
  'ubicacion_seccion',
  'ubicacion_nivel',
  'ubicacion_lado',
  'ubicacion_posicion',
  'stock_actual',
  'stock_minimo',
  'unidad',
  'notas',
  'fecha_vencimiento',
] as const;

function escapeCsvField(value: string): string {
  // Prefix cells that start with formula triggers to prevent CSV injection
  const sanitized = /^[=+\-@]/.test(value) ? `'${value}` : value;
  if (sanitized.includes(',') || sanitized.includes('"') || sanitized.includes('\n') || sanitized.includes('\r')) {
    return `"${sanitized.replace(/"/g, '""')}"`;
  }
  return sanitized;
}

export class CsvExportRepository implements ExportRepository {
  private rooms: Room[];

  constructor(rooms: Room[] = []) {
    this.rooms = rooms;
  }

  private getRoomName(roomId?: string): string {
    if (!roomId) return '';
    return this.rooms.find((r) => r.id === roomId)?.name || '';
  }

  exportItems(items: InventoryItem[]): string {
    const headerRow = CSV_HEADERS.join(',');
    const dataRows = items.map((item) => {
      const roomId = item.category?.room_id || item.location?.room_id;
      return [
        escapeCsvField(item.name),
        escapeCsvField(item.category?.name || ''),
        escapeCsvField(this.getRoomName(roomId)),
        escapeCsvField(item.location?.section || ''),
        escapeCsvField(item.location?.level || ''),
        escapeCsvField(item.location?.side || ''),
        escapeCsvField(item.location?.position || ''),
        String(item.stock_quantity),
        String(item.min_stock),
        escapeCsvField(item.unit || ''),
        escapeCsvField(item.notes || ''),
        escapeCsvField(item.expires_at || ''),
      ].join(',');
    });

    return [headerRow, ...dataRows].join('\n');
  }

  getContentType(): string {
    return 'text/csv; charset=utf-8';
  }

  getFileExtension(): string {
    return 'csv';
  }
}
