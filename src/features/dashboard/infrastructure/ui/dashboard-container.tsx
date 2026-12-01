'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { Pie, PieChart, Bar, BarChart, Cell, XAxis, YAxis } from 'recharts';
import { InventoryItem } from '@/features/inventory/domain/entities';
import { Room } from '@/features/rooms/domain/entities';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart';
import {
  Package,
  XCircle,
  AlertTriangle,
  CalendarClock,
  ShoppingCart,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';
import {
  aggregateStockByCategory,
  aggregateStockByLocation,
  aggregateStockByRoom,
  aggregateStockStatus,
  computeDashboardKpis,
  getRestockPriorityItems,
} from '../../domain/stats';

interface DashboardContainerProps {
  initialItems: InventoryItem[];
  rooms: Room[];
}

export function DashboardContainer({
  initialItems,
  rooms,
}: DashboardContainerProps) {
  const items = initialItems.filter((item) => item.is_active);

  const byCategory = useMemo(() => aggregateStockByCategory(items), [items]);
  const byRoom = useMemo(
    () => aggregateStockByRoom(items, rooms),
    [items, rooms],
  );
  const byLocation = useMemo(
    () => aggregateStockByLocation(items, rooms),
    [items, rooms],
  );
  const status = useMemo(() => aggregateStockStatus(items), [items]);
  const kpis = useMemo(() => computeDashboardKpis(items), [items]);
  const restockPriority = useMemo(() => getRestockPriorityItems(items, 5), [items]);
  const showOnboarding = rooms.length === 0 || items.length === 0;

  const statusConfig = {
    normal: { label: 'Normal', color: '#10B981' },
    low: { label: 'Bajo', color: '#F59E0B' },
    out: { label: 'Agotado', color: '#EF4444' },
  };

  return (
    <div className="space-y-6">
      {showOnboarding && (
        <Card className="border-primary/30 bg-primary/5">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Primeros pasos en Inventario Hogar</CardTitle>
            <CardDescription>
              Completá la configuración inicial para empezar a organizar tu hogar.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-3">
            <Link
              href="/rooms/new"
              className="flex items-center justify-between p-3 rounded-xl border bg-background hover:border-primary transition-colors"
            >
              <div className="flex items-center gap-2 text-sm font-medium">
                {rooms.length > 0 ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                ) : (
                  <span className="h-5 w-5 rounded-full bg-primary/10 text-primary text-xs flex items-center justify-center font-bold">
                    1
                  </span>
                )}
                <span>Creá un ambiente</span>
              </div>
              <ArrowRight className="h-4 w-4 text-muted-foreground" />
            </Link>
            <Link
              href="/locations/new"
              className="flex items-center justify-between p-3 rounded-xl border bg-background hover:border-primary transition-colors"
            >
              <div className="flex items-center gap-2 text-sm font-medium">
                <span className="h-5 w-5 rounded-full bg-primary/10 text-primary text-xs flex items-center justify-center font-bold">
                  2
                </span>
                <span>Definí ubicaciones</span>
              </div>
              <ArrowRight className="h-4 w-4 text-muted-foreground" />
            </Link>
            <Link
              href="/inventory/new"
              className="flex items-center justify-between p-3 rounded-xl border bg-background hover:border-primary transition-colors"
            >
              <div className="flex items-center gap-2 text-sm font-medium">
                {items.length > 0 ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                ) : (
                  <span className="h-5 w-5 rounded-full bg-primary/10 text-primary text-xs flex items-center justify-center font-bold">
                    3
                  </span>
                )}
                <span>Cargá tu inventario</span>
              </div>
              <ArrowRight className="h-4 w-4 text-muted-foreground" />
            </Link>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        <Link href="/inventory">
          <Card className="hover:border-primary/50 transition-colors cursor-pointer h-full">
            <CardContent className="p-4 flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-muted-foreground">Total ítems</p>
                <p className="text-2xl font-bold tabular-nums">{kpis.total}</p>
              </div>
              <Package className="h-8 w-8 text-primary/60" />
            </CardContent>
          </Card>
        </Link>

        <Link href="/inventory?stock=out">
          <Card className="hover:border-red-500/50 transition-colors cursor-pointer h-full">
            <CardContent className="p-4 flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-muted-foreground">Agotados</p>
                <p className="text-2xl font-bold text-red-500 tabular-nums">
                  {kpis.outOfStock}
                </p>
              </div>
              <XCircle className="h-8 w-8 text-red-500/70" />
            </CardContent>
          </Card>
        </Link>

        <Link href="/inventory?stock=low">
          <Card className="hover:border-amber-500/50 transition-colors cursor-pointer h-full">
            <CardContent className="p-4 flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-muted-foreground">Bajo stock</p>
                <p className="text-2xl font-bold text-amber-500 tabular-nums">
                  {kpis.lowStock}
                </p>
              </div>
              <AlertTriangle className="h-8 w-8 text-amber-500/70" />
            </CardContent>
          </Card>
        </Link>

        <Link href="/inventory?expiring=soon">
          <Card className="hover:border-orange-500/50 transition-colors cursor-pointer h-full">
            <CardContent className="p-4 flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-muted-foreground">
                  Por vencer / Vencidos
                </p>
                <p className="text-2xl font-bold text-orange-500 tabular-nums">
                  {kpis.expiringSoonOrExpired}
                </p>
              </div>
              <CalendarClock className="h-8 w-8 text-orange-500/70" />
            </CardContent>
          </Card>
        </Link>
      </div>

      {restockPriority.length > 0 && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
            <div>
              <CardTitle className="text-lg">Prioridad de reposición</CardTitle>
              <CardDescription>
                Artículos críticos agotados o por debajo del mínimo
              </CardDescription>
            </div>
            <Link href="/shopping-list">
              <Button variant="outline" size="sm">
                <ShoppingCart className="mr-2 h-4 w-4" />
                Ir a compras
              </Button>
            </Link>
          </CardHeader>
          <CardContent className="divide-y">
            {restockPriority.map((item) => (
              <Link
                key={item.id}
                href={`/inventory/${item.id}`}
                className="py-2.5 flex items-center justify-between gap-2 hover:bg-muted/40 -mx-2 px-2 rounded-lg transition-colors"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate">{item.name}</p>
                  <p className="text-xs text-muted-foreground truncate">
                    {item.category?.name} • {item.location?.full_path}
                  </p>
                </div>
                <Badge
                  variant={item.stock_quantity === 0 ? 'destructive' : 'warning'}
                  className="shrink-0"
                >
                  {item.stock_quantity} / {item.min_stock} {item.unit}
                </Badge>
              </Link>
            ))}
          </CardContent>
        </Card>
      )}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Stock por categoría</CardTitle>
            <CardDescription>
              Cantidad de items agrupada por categoría
            </CardDescription>
          </CardHeader>
          <CardContent>
            {byCategory.length === 0 ? (
              <EmptyState message="No hay items con categoría asignada" />
            ) : (
              <ChartContainer config={{}} className="h-[300px]">
                <PieChart>
                  <ChartTooltip
                    cursor={false}
                    content={<ChartTooltipContent nameKey="name" />}
                  />
                  <Pie
                    data={byCategory}
                    dataKey="itemCount"
                    nameKey="name"
                    innerRadius={60}
                    outerRadius={100}
                  >
                    {byCategory.map((entry) => (
                      <Cell key={entry.categoryId} fill={entry.color} />
                    ))}
                  </Pie>
                </PieChart>
              </ChartContainer>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Estado de stock</CardTitle>
            <CardDescription>
              Items según su estado respecto al stock mínimo (Normal, Bajo,
              Agotado)
            </CardDescription>
          </CardHeader>
          <CardContent>
            {status.length === 0 ? (
              <EmptyState />
            ) : (
              <ChartContainer
                config={statusConfig}
                className="h-[300px]"
              >
                <BarChart data={status} layout="vertical" margin={{ left: 10 }}>
                  <YAxis
                    dataKey="label"
                    type="category"
                    width={60}
                    tickLine={false}
                    axisLine={false}
                  />
                  <XAxis dataKey="count" type="number" hide />
                  <ChartTooltip
                    cursor={false}
                    content={
                      <ChartTooltipContent
                        nameKey="status"
                        labelKey="label"
                      />
                    }
                  />
                  <Bar dataKey="count" radius={4} name="cantidad">
                    {status.map((entry) => (
                      <Cell
                        key={entry.status}
                        fill={statusConfig[entry.status].color}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ChartContainer>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Stock por ambiente</CardTitle>
            <CardDescription>
              Cantidad de items agrupada por ambiente
            </CardDescription>
          </CardHeader>
          <CardContent>
            {byRoom.length === 0 ? (
              <EmptyState />
            ) : (
              <ChartContainer config={{}} className="h-[320px]">
                <BarChart
                  data={byRoom}
                  margin={{ top: 10, left: 0, right: 0, bottom: 0 }}
                >
                  <XAxis
                    dataKey="name"
                    tickLine={false}
                    axisLine={false}
                    tick={{ fontSize: 12 }}
                    interval="preserveStartEnd"
                    minTickGap={24}
                  />
                  <ChartTooltip
                    cursor={false}
                    content={<ChartTooltipContent />}
                  />
                  <Bar dataKey="itemCount" radius={6} name="Items">
                    {byRoom.map((entry) => (
                      <Cell key={entry.roomId} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ChartContainer>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Stock por ubicación</CardTitle>
            <CardDescription>
              Cantidad de items agrupada por ubicación
            </CardDescription>
          </CardHeader>
          <CardContent>
            {byLocation.length === 0 ? (
              <EmptyState />
            ) : (
              <ChartContainer config={{}} className="h-[320px]">
                <BarChart
                  data={byLocation}
                  margin={{ top: 10, left: 0, right: 0, bottom: 0 }}
                >
                  <XAxis
                    dataKey="name"
                    tickLine={false}
                    axisLine={false}
                    tick={{ fontSize: 12 }}
                    interval="preserveStartEnd"
                    minTickGap={24}
                  />
                  <ChartTooltip
                    cursor={false}
                    content={<ChartTooltipContent />}
                  />
                  <Bar dataKey="itemCount" radius={6} name="Items">
                    {byLocation.map((entry) => (
                      <Cell key={entry.locationId} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ChartContainer>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

/**
 * To keep the visual consistent with the empty state of other sections.
 */
function EmptyState({ message = 'Sin datos para mostrar' }: { message?: string }) {
  return (
    <div className="flex h-full min-h-[120px] items-center justify-center text-sm text-muted-foreground">
      {message}
    </div>
  );
}
