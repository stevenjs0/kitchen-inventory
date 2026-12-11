'use client';

import { useState, useTransition } from 'react';
import {
  ShoppingListItem,
  RestockSuggestion,
} from '@/features/shopping-list/domain/entities';
import {
  addShoppingListItem,
  toggleShoppingListItem,
  updateShoppingListQuantity,
  removeShoppingListItem,
  syncRestockSuggestions,
  commitPurchasedItems,
} from '@/lib/actions/shopping-list.actions';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { toast } from 'sonner';
import {
  Check,
  Plus,
  Minus,
  Trash2,
  Sparkles,
  ShoppingBag,
  Loader2,
} from 'lucide-react';

interface ShoppingListClientProps {
  initialItems: ShoppingListItem[];
  suggestions: RestockSuggestion[];
  migrationPending?: boolean;
}

export function ShoppingListClient({
  initialItems,
  suggestions,
  migrationPending = false,
}: ShoppingListClientProps) {
  const [items, setItems] = useState<ShoppingListItem[]>(initialItems);
  const [customName, setCustomName] = useState('');
  const [customQty, setCustomQty] = useState('1');
  const [customUnit, setCustomUnit] = useState('unidad');
  const [isPending, startTransition] = useTransition();

  const checkedCount = items.filter((item) => item.is_checked).length;
  const pendingCount = items.length - checkedCount;

  const handleToggle = (item: ShoppingListItem) => {
    const nextChecked = !item.is_checked;
    setItems((prev) =>
      prev.map((row) =>
        row.id === item.id ? { ...row, is_checked: nextChecked } : row,
      ),
    );
    startTransition(async () => {
      const res = await toggleShoppingListItem(item.id, nextChecked);
      if (!res.success) {
        setItems((prev) =>
          prev.map((row) =>
            row.id === item.id ? { ...row, is_checked: item.is_checked } : row,
          ),
        );
        toast.error(res.error || 'No se pudo actualizar el ítem');
      }
    });
  };

  const handleQuantityChange = (item: ShoppingListItem, delta: number) => {
    const nextQty = item.quantity_to_buy + delta;
    if (nextQty <= 0) return;
    setItems((prev) =>
      prev.map((row) =>
        row.id === item.id ? { ...row, quantity_to_buy: nextQty } : row,
      ),
    );
    startTransition(async () => {
      const res = await updateShoppingListQuantity(item.id, nextQty);
      if (!res.success) {
        toast.error(res.error || 'Error al actualizar cantidad');
      }
    });
  };

  const handleRemove = (id: string) => {
    const previous = items;
    setItems((prev) => prev.filter((item) => item.id !== id));
    startTransition(async () => {
      const res = await removeShoppingListItem(id);
      if (!res.success) {
        setItems(previous);
        toast.error(res.error || 'No se pudo eliminar');
      }
    });
  };

  const handleAddManual = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = customName.trim();
    if (!trimmed) return;

    const qty = Math.max(1, parseInt(customQty, 10) || 1);
    const res = await addShoppingListItem({
      custom_name: trimmed,
      quantity_to_buy: qty,
      unit: customUnit.trim() || 'unidad',
    });

    if (res.success && res.data) {
      setItems((prev) => [res.data!, ...prev]);
      setCustomName('');
      setCustomQty('1');
      toast.success('Producto agregado a la lista');
    } else {
      toast.error(res.error || 'No se pudo agregar');
    }
  };

  const handleSyncSuggestions = () => {
    startTransition(async () => {
      const res = await syncRestockSuggestions();
      if (res.success) {
        toast.success(
          res.added > 0
            ? `Se agregaron ${res.added} producto(s) con stock bajo`
            : 'Todos los productos faltantes ya están en la lista',
        );
        window.location.reload();
      } else {
        toast.error(res.error || 'Error al sincronizar sugerencias');
      }
    });
  };

  const handleCommitPurchase = () => {
    startTransition(async () => {
      const res = await commitPurchasedItems();
      if (res.success) {
        setItems((prev) => prev.filter((item) => !item.is_checked));
        toast.success(
          `Compra confirmada: ${res.restockedItems} ítem(s) repuestos en inventario`,
        );
      } else {
        toast.error(res.error || 'Error al confirmar compra');
      }
    });
  };

  if (migrationPending) {
    return (
      <Card className="border-amber-500/40 bg-amber-500/5">
        <CardContent className="p-6 space-y-2">
          <h2 className="font-semibold text-base">
            Tabla de lista de compras pendiente de migración
          </h2>
          <p className="text-sm text-muted-foreground">
            Ejecutá la migración <code>20261126153000_shopping_list.sql</code> en Supabase para habilitar la persistencia.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Badge variant="secondary">{pendingCount} pendientes</Badge>
          {checkedCount > 0 && (
            <Badge variant="success">{checkedCount} en carrito</Badge>
          )}
          {suggestions.length > 0 && (
            <Badge variant="warning">
              {suggestions.length} con stock bajo
            </Badge>
          )}
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleSyncSuggestions}
            disabled={isPending || suggestions.length === 0}
          >
            <Sparkles className="mr-2 h-4 w-4" />
            Sugerir faltantes ({suggestions.length})
          </Button>
          {checkedCount > 0 && (
            <Button
              type="button"
              size="sm"
              onClick={handleCommitPurchase}
              disabled={isPending}
            >
              {isPending ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <ShoppingBag className="mr-2 h-4 w-4" />
              )}
              Confirmar compra ({checkedCount})
            </Button>
          )}
        </div>
      </div>

      <form onSubmit={handleAddManual} className="flex flex-wrap gap-2">
        <Input
          placeholder="Agregar producto manual (ej. Pan, Leche)..."
          value={customName}
          onChange={(e) => setCustomName(e.target.value)}
          className="flex-1 min-w-[200px] h-10"
        />
        <Input
          type="number"
          min={1}
          value={customQty}
          onChange={(e) => setCustomQty(e.target.value)}
          className="w-20 h-10"
          aria-label="Cantidad a comprar"
        />
        <Input
          placeholder="Unidad"
          value={customUnit}
          onChange={(e) => setCustomUnit(e.target.value)}
          className="w-28 h-10"
          aria-label="Unidad"
        />
        <Button type="submit" size="sm" className="h-10">
          <Plus className="mr-1 h-4 w-4" /> Agregar
        </Button>
      </form>

      {items.length === 0 ? (
        <div className="text-center py-12 border-2 border-dashed rounded-xl text-muted-foreground space-y-2">
          <p>Tu lista de compras está vacía</p>
          {suggestions.length > 0 && (
            <p className="text-xs">
              Tenés {suggestions.length} artículo(s) bajo stock mínimo listos para sugerir.
            </p>
          )}
        </div>
      ) : (
        <div className="divide-y rounded-xl border bg-card/50">
          {items.map((item) => {
            const label =
              item.inventory_item_name ?? item.custom_name ?? 'Producto';
            return (
              <div
                key={item.id}
                className="flex items-center justify-between gap-3 p-3.5"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => handleToggle(item)}
                    aria-label={
                      item.is_checked
                        ? `Desmarcar ${label}`
                        : `Marcar ${label} como comprado`
                    }
                    className={`h-6 w-6 rounded-full border flex items-center justify-center shrink-0 transition-colors ${
                      item.is_checked
                        ? 'bg-primary border-primary text-primary-foreground'
                        : 'border-muted-foreground/40 hover:border-primary'
                    }`}
                  >
                    {item.is_checked && <Check className="h-3.5 w-3.5" />}
                  </button>
                  <div className="min-w-0">
                    <p
                      className={`font-medium text-sm truncate ${
                        item.is_checked
                          ? 'line-through text-muted-foreground'
                          : ''
                      }`}
                    >
                      {label}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      {item.inventory_item_id
                        ? `Stock actual: ${item.current_stock ?? 0} / Mín: ${item.min_stock ?? 0}`
                        : 'Ítem manual'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <div className="flex items-center border rounded-full px-1 py-0.5 bg-background">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6 rounded-full"
                      onClick={() => handleQuantityChange(item, -1)}
                      disabled={item.quantity_to_buy <= 1}
                      aria-label={`Disminuir cantidad de ${label}`}
                    >
                      <Minus className="h-3 w-3" />
                    </Button>
                    <span className="text-xs font-semibold px-2 tabular-nums">
                      {item.quantity_to_buy} {item.unit}
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6 rounded-full"
                      onClick={() => handleQuantityChange(item, 1)}
                      aria-label={`Aumentar cantidad de ${label}`}
                    >
                      <Plus className="h-3 w-3" />
                    </Button>
                  </div>

                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-muted-foreground hover:text-destructive"
                    onClick={() => handleRemove(item.id)}
                    aria-label={`Eliminar ${label}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
