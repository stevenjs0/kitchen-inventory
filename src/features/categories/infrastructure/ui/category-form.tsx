'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createCategory, updateCategory } from '@/lib/actions/categories.actions';
import { Category } from '@/features/categories/domain/entities';
import { Room } from '@/features/rooms/domain/entities';
import { RoomSelect } from '@/features/rooms/infrastructure/ui/room-select';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { toast } from 'sonner';
import { Loader2, ChevronLeft, Save } from 'lucide-react';
import Link from 'next/link';

interface CategoryFormProps {
  rooms: Room[];
  category?: Category;
}

export function CategoryForm({ rooms, category }: CategoryFormProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: category?.name ?? '',
    description: category?.description ?? '',
    color: category?.color ?? '#3b82f6',
    room_id: category?.room_id ?? rooms[0]?.id ?? '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const payload = {
        ...formData,
        description: formData.description || undefined,
      };
      const result = category
        ? await updateCategory(category.id, payload)
        : await createCategory(payload);
      if (result.success) {
        toast.success(
          category
            ? 'Categoría actualizada correctamente'
            : 'Categoría creada correctamente',
        );
        router.push('/categories');
      } else {
        toast.error(result.error || 'Error al guardar la categoría');
      }
    } catch {
      toast.error('Error inesperado al guardar la categoría');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="border-none shadow-none bg-transparent">
      <form onSubmit={handleSubmit}>
        <CardHeader className="px-0 pt-0">
          <div className="flex items-center gap-2 mb-2">
            <Link href="/categories">
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 rounded-full"
                aria-label="Volver a categorías"
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
            </Link>
            <CardTitle className="text-xl font-bold">
              {category ? 'Editar Categoría' : 'Nueva Categoría'}
            </CardTitle>
          </div>
        </CardHeader>
        <CardContent className="px-0 space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Nombre</Label>
            <Input
              id="name"
              placeholder="Ej. Legumbres, Lácteos, etc."
              value={formData.name}
              onChange={(e) =>
                setFormData({ ...formData, name: e.target.value })
              }
              required
              disabled={loading}
              className="h-11 bg-muted/50 border-none focus-visible:ring-1 focus-visible:ring-primary rounded-xl"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Descripción (Opcional)</Label>
            <Textarea
              id="description"
              placeholder="Breve descripción de la categoría..."
              value={formData.description}
              onChange={(e) =>
                setFormData({ ...formData, description: e.target.value })
              }
              disabled={loading}
              className="bg-muted/50 border-none focus-visible:ring-1 focus-visible:ring-primary rounded-xl min-h-25"
            />
          </div>

          <div className="space-y-2">
            <Label>Ambiente</Label>
            <RoomSelect
              rooms={rooms}
              selectedId={formData.room_id}
              onSelect={(room) => setFormData({ ...formData, room_id: room.id })}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="color">Color distintivo</Label>
            <div className="flex gap-3 items-center">
              <input
                id="color"
                type="color"
                value={formData.color}
                onChange={(e) =>
                  setFormData({ ...formData, color: e.target.value })
                }
                disabled={loading}
                className="h-10 w-20 rounded cursor-pointer bg-transparent"
              />
              <span className="text-xs text-muted-foreground font-mono uppercase">
                {formData.color}
              </span>
            </div>
          </div>
        </CardContent>
        <CardFooter className="px-0 pt-6">
          <Button
            type="submit"
            className="w-full h-12 rounded-xl text-base font-semibold shadow-lg shadow-primary/20 transition-all hover:shadow-primary/30 active:scale-[0.98]"
            disabled={loading}
          >
            {loading ? (
              <>
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                Guardando...
              </>
            ) : (
              <>
                <Save className="mr-2 h-5 w-5" />
                Guardar Categoría
              </>
            )}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
