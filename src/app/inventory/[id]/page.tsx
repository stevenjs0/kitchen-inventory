import {
  getInventoryItemById,
  getInventoryItemMovements,
  updateInventoryItem,
} from "@/lib/actions/inventory.actions";
import { getAllCategories } from "@/lib/actions/categories.actions";
import { getLocationsTree } from "@/lib/actions/locations.actions";
import { getAllRooms } from "@/lib/actions/rooms.actions";
import { CreateInventoryItemDTO } from "@/features/inventory/domain/entities";
import { EditItemForm } from "@/features/inventory/infrastructure/ui/edit-item-form";
import { DeleteItemButton } from "@/features/inventory/infrastructure/ui/delete-item-button";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatDateLong, formatShortDate, formatStockStatus } from "@/shared/utils/formatters";
import { Edit3, MapPin, Tag, Calendar, AlertCircle, History } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BackButton } from "@/shared/ui/back-button";

type PageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ edit?: string; from?: string }>;
};

export default async function ItemPage({
  params,
  searchParams,
}: PageProps) {
  const { id } = await params;
  const { edit } = await searchParams;
  const isEditing = edit === "true";

  const [item, categories, locations, rooms, movements] = await Promise.all([
    getInventoryItemById(id),
    getAllCategories(),
    getLocationsTree(),
    getAllRooms(),
    getInventoryItemMovements(id),
  ]);

  if (!item) {
    notFound();
  }

  // Server action: mutate, revalidate, return result. NO redirect — the
  // client-side EditItemForm wrapper handles navigation via router.back()
  // so the user keeps their filters, scroll, and history.
  const handleUpdate = async (data: CreateInventoryItemDTO) => {
    "use server";
    return await updateInventoryItem(id, data);
  };

  const stockInfo = formatStockStatus(item.stock_quantity, item.min_stock);
  const badgeVariant: "destructive" | "warning" | "success" | "secondary" =
    stockInfo.status === 'out' ? 'destructive' :
    stockInfo.status === 'low' ? 'warning' :
    stockInfo.status === 'normal' ? 'success' : 'secondary';

  if (isEditing) {
    return (
      <div className="container mx-auto p-4 space-y-8 pb-24 md:pb-8 max-w-2xl">
        <header className="flex items-center gap-4">
          <BackButton fallbackHref={`/inventory/${id}`} />
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Editar Item</h1>
            <p className="text-sm text-muted-foreground">{item.name}</p>
          </div>
        </header>
        <main className="bg-card/50 backdrop-blur-sm rounded-3xl border p-6 shadow-sm">
          <EditItemForm
            item={item}
            categories={categories}
            locations={locations}
            rooms={rooms}
            updateAction={handleUpdate}
          />
        </main>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-4 space-y-8 pb-24 md:pb-8 max-w-2xl">
      <header className="flex justify-between items-start">
        <div className="flex items-center gap-4">
          <BackButton fallbackHref="/inventory" />
          <div>
            <h1 className="text-3xl font-bold tracking-tight">{item.name}</h1>
            <div className="flex items-center gap-2 mt-1">
              <Badge variant={badgeVariant} className="uppercase tracking-tighter text-[10px]">
                {stockInfo.label}
              </Badge>
              <span className="text-sm text-muted-foreground">{item.category?.name}</span>
            </div>
          </div>
        </div>
        <div className="flex gap-2">
          <DeleteItemButton itemId={item.id} itemName={item.name} />
          <Link href={`/inventory/${id}?edit=true`}>
            <Button variant="outline" size="sm" className="rounded-full gap-2">
              <Edit3 className="h-4 w-4" /> Editar
            </Button>
          </Link>
        </div>
      </header>

      <main className="grid gap-6">
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-card/50 backdrop-blur-sm rounded-3xl border p-6 flex flex-col items-center justify-center text-center space-y-2">
            <span className="text-sm font-medium text-muted-foreground uppercase tracking-widest">Stock Actual</span>
            <span className="text-5xl font-black text-primary">{item.stock_quantity}</span>
            <span className="text-xs font-bold text-muted-foreground uppercase">{item.unit || 'unidades'}</span>
          </div>
          <div className="bg-card/50 backdrop-blur-sm rounded-3xl border p-6 flex flex-col items-center justify-center text-center space-y-2">
            <span className="text-sm font-medium text-muted-foreground uppercase tracking-widest">Mínimo</span>
            <span className="text-5xl font-black text-amber-500">{item.min_stock}</span>
            <span className="text-xs font-bold text-muted-foreground uppercase">{item.unit || 'unidades'}</span>
          </div>
        </div>

        <div className="bg-card/50 backdrop-blur-sm rounded-3xl border divide-y overflow-hidden">
          <div className="p-4 flex items-center gap-4">
            <div className="h-10 w-10 rounded-2xl bg-primary/10 flex items-center justify-center shrink-0">
              <MapPin className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Ubicación Exacta</p>
              <p className="font-semibold">{item.location?.full_path || 'No especificada'}</p>
            </div>
          </div>
          <div className="p-4 flex items-center gap-4">
            <div className="h-10 w-10 rounded-2xl bg-primary/10 flex items-center justify-center shrink-0">
              <Tag className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Categoría</p>
              <p className="font-semibold">{item.category?.name || 'General'}</p>
            </div>
          </div>
          <div className="p-4 flex items-center gap-4">
            <div className="h-10 w-10 rounded-2xl bg-primary/10 flex items-center justify-center shrink-0">
              <Calendar className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Última Actualización</p>
              <p className="font-semibold">
                {formatDateLong(item.updated_at)}
                {item.updated_by && <span className="text-muted-foreground font-normal"> por {item.updated_by}</span>}
              </p>
            </div>
          </div>
        </div>

        {item.barcode && (
          <div className="bg-card/50 backdrop-blur-sm rounded-3xl border p-4 flex items-center justify-between">
            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Código de barras</span>
            <span className="font-mono text-sm font-semibold">{item.barcode}</span>
          </div>
        )}

        {item.expires_at && (
          <div className="bg-card/50 backdrop-blur-sm rounded-3xl border p-4 flex items-center justify-between">
            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Fecha de vencimiento</span>
            <span className="text-sm font-semibold">{item.expires_at}</span>
          </div>
        )}

        {item.notes && (
          <div className="bg-card/50 backdrop-blur-sm rounded-3xl border p-6 space-y-3">
            <div className="flex items-center gap-2 text-primary">
              <AlertCircle className="h-4 w-4" />
              <h3 className="font-bold text-sm uppercase tracking-widest">Notas</h3>
            </div>
            <p className="text-muted-foreground text-sm leading-relaxed">{item.notes}</p>
          </div>
        )}

        <div className="bg-card/50 backdrop-blur-sm rounded-3xl border p-6 space-y-3">
          <div className="flex items-center gap-2 text-primary">
            <History className="h-4 w-4" />
            <h3 className="font-bold text-sm uppercase tracking-widest">
              Historial de movimientos
            </h3>
          </div>
          {movements.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              Sin movimientos registrados todavía.
            </p>
          ) : (
            <ul className="divide-y text-sm">
              {movements.map((mov) => (
                <li
                  key={mov.id}
                  className="py-2 flex items-center justify-between gap-2"
                >
                  <div>
                    <span
                      className={`font-semibold ${
                        mov.delta >= 0 ? 'text-emerald-600' : 'text-red-500'
                      }`}
                    >
                      {mov.delta >= 0 ? `+${mov.delta}` : mov.delta}
                    </span>{' '}
                    <span className="text-muted-foreground text-xs">
                      ({mov.previous_stock} → {mov.new_stock})
                    </span>
                  </div>
                  <div className="text-xs text-muted-foreground text-right">
                    <span>{formatShortDate(mov.created_at)}</span>
                    {mov.created_by && <span> • {mov.created_by}</span>}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </main>
    </div>
  );
}
