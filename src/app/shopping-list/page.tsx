import {
  getShoppingListItems,
  getRestockSuggestions,
} from '@/lib/actions/shopping-list.actions';
import { ShoppingListClient } from '@/features/shopping-list/infrastructure/ui/shopping-list-client';
import type { ShoppingListItem } from '@/features/shopping-list/domain/entities';

export default async function ShoppingListPage() {
  let items: ShoppingListItem[] = [];
  let migrationPending = false;

  const suggestions = await getRestockSuggestions();

  try {
    items = await getShoppingListItems();
  } catch {
    migrationPending = true;
  }

  return (
    <div className="container mx-auto p-4 space-y-6 pb-24 md:pb-8 max-w-3xl">
      <header className="pb-2 border-b">
        <h1 className="text-3xl font-bold tracking-tight">Lista de Compras</h1>
        <p className="text-muted-foreground text-sm">
          Reposición inteligente desde stock bajo e ítems manuales
        </p>
      </header>

      <main>
        <ShoppingListClient
          initialItems={items}
          suggestions={suggestions}
          migrationPending={migrationPending}
        />
      </main>
    </div>
  );
}
