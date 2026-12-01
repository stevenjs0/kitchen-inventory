'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Room } from '@/features/rooms/domain/entities';
import { ROOM_ICON_MAP } from './constants';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { MapPin, Pencil, Trash2, Loader2 } from 'lucide-react';
import { deleteRoom } from '@/lib/actions/rooms.actions';
import { toast } from 'sonner';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';

const ICON_MAP = ROOM_ICON_MAP;

interface RoomListProps {
  rooms: Room[];
}

export function RoomList({ rooms }: RoomListProps) {
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    try {
      const result = await deleteRoom(id);
      if (result.success) {
        toast.success('Ambiente eliminado correctamente');
      } else {
        toast.error(result.error || 'No se pudo eliminar el ambiente');
      }
    } catch {
      toast.error('Error inesperado al eliminar el ambiente');
    } finally {
      setDeletingId(null);
    }
  };

  if (rooms.length === 0) {
    return (
      <div className="text-center py-12 border-2 border-dashed rounded-xl text-muted-foreground">
        <p>No hay ambientes definidos</p>
      </div>
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {rooms.map((room) => {
        const IconComponent = ICON_MAP[room.icon] || MapPin;

        return (
          <Card key={room.id} className="overflow-hidden border-none shadow-sm hover:shadow-md transition-all group">
            <div
              className="h-1.5 w-full opacity-70 group-hover:opacity-100 transition-opacity"
              style={{ backgroundColor: room.color || '#6B7280' }}
            />
            <CardContent className="p-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <IconComponent
                    className="h-5 w-5 text-muted-foreground group-hover:text-primary transition-colors shrink-0"
                  />
                  <h3 className="font-bold text-sm group-hover:text-primary transition-colors tracking-tight truncate">
                    {room.name}
                  </h3>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <Link href={`/rooms/${room.id}/edit`}>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-muted-foreground hover:text-primary"
                      aria-label={`Editar ${room.name}`}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                  </Link>
                  <AlertDialog>
                    <AlertDialogTrigger
                      aria-label={`Eliminar ${room.name}`}
                      className="inline-flex items-center justify-center h-8 w-8 rounded-md text-muted-foreground hover:text-destructive hover:bg-accent transition-colors"
                    >
                      {deletingId === room.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Trash2 className="h-3.5 w-3.5" />
                      )}
                    </AlertDialogTrigger>
                    <AlertDialogContent size="sm">
                      <AlertDialogHeader>
                        <AlertDialogTitle>¿Eliminar ambiente?</AlertDialogTitle>
                        <AlertDialogDescription>
                          Esta acción eliminará el ambiente {room.name}. Si tiene categorías o ubicaciones asociadas no se podrá eliminar.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                        <AlertDialogAction
                          onClick={() => handleDelete(room.id)}
                          className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                        >
                          Eliminar
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </div>
              {room.description && (
                <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                  {room.description}
                </p>
              )}
              {room.updated_by && (
                <p className="text-[10px] text-muted-foreground/60 pt-1">
                  Últ. modificación por {room.updated_by}
                </p>
              )}
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
