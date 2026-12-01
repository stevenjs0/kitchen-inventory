import {
  ShoppingListItem,
  CreateShoppingListItemDTO,
  UpdateShoppingListItemDTO,
} from './entities';
import type { MutationContext } from '@/features/inventory/domain/ports';

export interface ShoppingListRepository {
  findAll(): Promise<ShoppingListItem[]>;
  create(
    data: CreateShoppingListItemDTO,
    ctx?: MutationContext,
  ): Promise<ShoppingListItem>;
  update(
    id: string,
    data: UpdateShoppingListItemDTO,
    ctx?: MutationContext,
  ): Promise<ShoppingListItem>;
  delete(id: string): Promise<void>;
  deleteMany(ids: string[]): Promise<void>;
}
