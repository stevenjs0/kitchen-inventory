'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Category } from '@/features/categories/domain/entities';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tag, Pencil, Trash2, Loader2 } from 'lucide-react';
import {
  deleteCategory,
  getCategoryItemCount,
} from '@/lib/actions/categories.actions';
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

interface CategoryListProps {
  categories: Category[];
}

export function CategoryList({ categories }: CategoryListProps) {
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [itemCount, setItemCount] = useState<number>(0);
  const [loadingCount, setLoadingCount] = useState<boolean>(false);
  const [targetCategoryId, setTargetCategoryId] = useState<string>('');

  const handleOpenDelete = async (category: Category) => {
    setDeletingId(category.id);
    setLoadingCount(true);
    const others = categories.filter((c) => c.id !== category.id);
    setTargetCategoryId(others[0]?.id ?? '');
    try {
      const count = await getCategoryItemCount(category.id);
      setItemCount(count);
    } catch {
      setItemCount(0);
    } finally {
      setLoadingCount(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const result = await deleteCategory(
        id,
        itemCount > 0 ? targetCategoryId : undefined,
      );
      if (result.success) {
        toast.success('Categoría eliminada correctamente');
      } else {
        toast.error(result.error || 'Error al eliminar la categoría');
      }
    } catch {
      toast.error('Error inesperado al eliminar la categoría');
    } finally {
      setDeletingId(null);
      setItemCount(0);
    }
  };

  if (categories.length === 0) {
    return (
      <div className="text-center py-12 border-2 border-dashed rounded-xl text-muted-foreground">
        <p>No hay categorías definidas</p>
      </div>
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {categories.map((category) => {
        const otherCategories = categories.filter((c) => c.id !== category.id);

        return (
          <Card
            key={category.id}
            className="overflow-hidden border-none shadow-sm hover:shadow-md transition-all group"
          >
            <div
              className="h-1.5 w-full opacity-70 group-hover:opacity-100 transition-opacity"
              style={{ backgroundColor: category.color || '#6B7280' }}
            />
            <CardContent className="p-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Tag className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors shrink-0" />
                  <h3 className="font-bold text-sm group-hover:text-primary transition-colors tracking-tight truncate">
                    {category.name}
                  </h3>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <Link href={`/categories/${category.id}/edit`}>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-muted-foreground hover:text-primary"
                      aria-label={`Editar ${category.name}`}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                  </Link>
                  <AlertDialog
                    onOpenChange={(open) => {
                      if (!open) {
                        setDeletingId(null);
                        setItemCount(0);
                      }
                    }}
                  >
                    <AlertDialogTrigger
                      onClick={() => handleOpenDelete(category)}
                      aria-label={`Eliminar ${category.name}`}
                      className="inline-flex items-center justify-center h-8 w-8 rounded-md text-muted-foreground hover:text-destructive hover:bg-accent transition-colors"
                    >
                      {deletingId === category.id && loadingCount ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Trash2 className="h-3.5 w-3.5" />
                      )}
                    </AlertDialogTrigger>
                    <AlertDialogContent size="sm">
                      <AlertDialogHeader>
                        <AlertDialogTitle>¿Eliminar categoría?</AlertDialogTitle>
                        <AlertDialogDescription>
                          {loadingCount ? (
                            'Verificando artículos asociados...'
                          ) : itemCount > 0 ? (
                            `Esta categoría tiene ${itemCount} artículo(s) asociado(s). Se reasignarán a la categoría destino antes de eliminar.`
                          ) : (
                            `Esta acción eliminará la categoría ${category.name}. Esta operación no se puede deshacer.`
                          )}
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      {!loadingCount && itemCount > 0 && (
                        <div className="py-2 space-y-1.5">
                          <label
                            htmlFor={`reassign-cat-${category.id}`}
                            className="text-xs font-medium text-foreground"
                          >
                            Categoría destino
                          </label>
                          {otherCategories.length > 0 ? (
                            <select
                              id={`reassign-cat-${category.id}`}
                              value={targetCategoryId}
                              onChange={(e) => setTargetCategoryId(e.target.value)}
                              className="w-full h-9 rounded-md border bg-background px-2 text-sm"
                            >
                              {otherCategories.map((other) => (
                                <option key={other.id} value={other.id}>
                                  {other.name}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <p className="text-xs text-destructive">
                              No hay otra categoría disponible para reasignar los artículos.
                            </p>
                          )}
                        </div>
                      )}
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                        <AlertDialogAction
                          onClick={() => handleDelete(category.id)}
                          disabled={
                            loadingCount ||
                            (itemCount > 0 && otherCategories.length === 0)
                          }
                          className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                        >
                          {itemCount > 0 ? 'Reasignar y eliminar' : 'Eliminar'}
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </div>
              {category.description && (
                <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                  {category.description}
                </p>
              )}
              {category.updated_by && (
                <p className="text-[10px] text-muted-foreground/60 pt-1">
                  Últ. modificación por {category.updated_by}
                </p>
              )}
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
