'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Location } from '@/features/locations/domain/entities';
import { cn } from '@/lib/utils';
import { MapPin, Pencil, Trash2, Loader2 } from 'lucide-react';
import {
  deleteLocation,
  getLocationItemCount,
} from '@/lib/actions/locations.actions';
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

interface LocationTreeProps {
  locations: Location[];
  onLocationSelect?: (location: Location) => void;
}

export function LocationTree({
  locations,
  onLocationSelect,
}: LocationTreeProps) {
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [itemCount, setItemCount] = useState<number>(0);
  const [loadingCount, setLoadingCount] = useState<boolean>(false);
  const [targetLocationId, setTargetLocationId] = useState<string>('');

  const handleOpenDelete = async (location: Location) => {
    setDeletingId(location.id);
    setLoadingCount(true);
    const others = locations.filter((l) => l.id !== location.id);
    setTargetLocationId(others[0]?.id ?? '');
    try {
      const count = await getLocationItemCount(location.id);
      setItemCount(count);
    } catch {
      setItemCount(0);
    } finally {
      setLoadingCount(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const result = await deleteLocation(
        id,
        itemCount > 0 ? targetLocationId : undefined,
      );
      if (result.success) {
        toast.success('Ubicación eliminada correctamente');
      } else {
        toast.error(result.error || 'Error al eliminar la ubicación');
      }
    } catch {
      toast.error('Error inesperado al eliminar la ubicación');
    } finally {
      setDeletingId(null);
      setItemCount(0);
    }
  };

  const groupedBySection = locations.reduce(
    (acc, loc) => {
      if (!acc[loc.section]) {
        acc[loc.section] = [];
      }
      acc[loc.section].push(loc);
      return acc;
    },
    {} as Record<string, Location[]>,
  );

  return (
    <div className="space-y-8">
      {Object.entries(groupedBySection).map(([section, sectionLocations]) => (
        <div key={section} className="space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-widest text-muted-foreground ml-1 flex items-center gap-2">
            <div className="h-1 w-1 rounded-full bg-primary" /> {section}
          </h3>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:gap-5">
            {sectionLocations.map((location) => {
              const otherLocations = locations.filter((l) => l.id !== location.id);

              return (
                <div key={location.id} className="group relative">
                  <button
                    type="button"
                    onClick={() => onLocationSelect?.(location)}
                    className={cn(
                      'w-full p-4 bg-background border rounded-xl text-left hover:border-primary hover:shadow-md transition-all',
                      onLocationSelect ? 'cursor-pointer' : 'cursor-default',
                    )}
                  >
                    <div className="flex items-center gap-2 mb-1 pr-14">
                      <MapPin className="h-3 w-3 text-muted-foreground group-hover:text-primary transition-colors shrink-0" />
                      <div className="font-semibold text-sm group-hover:text-primary transition-colors truncate">
                        {location.name}
                      </div>
                    </div>
                    <div className="text-[10px] text-muted-foreground font-medium uppercase tracking-wider flex items-center gap-2">
                      {location.side && <span>{location.side}</span>}
                      {location.position && <span>• {location.position}</span>}
                      <span className="px-1.5 py-0.5 rounded bg-muted text-primary ml-auto">
                        {location.level}
                      </span>
                    </div>
                    {location.updated_by && (
                      <div className="text-[9px] text-muted-foreground/50 mt-1">
                        por {location.updated_by}
                      </div>
                    )}
                  </button>
                  <div className="absolute top-2 right-2 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <Link
                      href={`/locations/${location.id}/edit`}
                      aria-label={`Editar ${location.name}`}
                      className="p-2 bg-background border rounded-lg text-muted-foreground hover:text-primary hover:border-primary transition-colors"
                    >
                      <Pencil className="h-3 w-3" />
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
                        onClick={(e) => {
                          e.stopPropagation();
                          handleOpenDelete(location);
                        }}
                        aria-label={`Eliminar ${location.name}`}
                        className="p-2 bg-background border rounded-lg text-muted-foreground hover:text-destructive hover:border-destructive transition-colors"
                      >
                        {deletingId === location.id && loadingCount ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <Trash2 className="h-3 w-3" />
                        )}
                      </AlertDialogTrigger>
                      <AlertDialogContent size="sm">
                        <AlertDialogHeader>
                          <AlertDialogTitle>¿Eliminar ubicación?</AlertDialogTitle>
                          <AlertDialogDescription>
                            {loadingCount ? (
                              'Verificando artículos asociados...'
                            ) : itemCount > 0 ? (
                              `Esta ubicación tiene ${itemCount} artículo(s) asociado(s). Se reasignarán a la ubicación destino antes de eliminar.`
                            ) : (
                              `Esta acción eliminará la ubicación ${location.name}. Esta operación no se puede deshacer.`
                            )}
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        {!loadingCount && itemCount > 0 && (
                          <div className="py-2 space-y-1.5">
                            <label
                              htmlFor={`reassign-loc-${location.id}`}
                              className="text-xs font-medium text-foreground"
                            >
                              Ubicación destino
                            </label>
                            {otherLocations.length > 0 ? (
                              <select
                                id={`reassign-loc-${location.id}`}
                                value={targetLocationId}
                                onChange={(e) => setTargetLocationId(e.target.value)}
                                className="w-full h-9 rounded-md border bg-background px-2 text-sm"
                              >
                                {otherLocations.map((other) => (
                                  <option key={other.id} value={other.id}>
                                    {other.name}
                                  </option>
                                ))}
                              </select>
                            ) : (
                              <p className="text-xs text-destructive">
                                No hay otra ubicación disponible para reasignar los artículos.
                              </p>
                            )}
                          </div>
                        )}
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancelar</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() => handleDelete(location.id)}
                            disabled={
                              loadingCount ||
                              (itemCount > 0 && otherLocations.length === 0)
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
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
