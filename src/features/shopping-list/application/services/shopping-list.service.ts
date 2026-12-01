import { ShoppingListRepository } from '@/features/shopping-list/domain/ports';
import { InventoryRepository } from '@/features/inventory/domain/ports';
import {
  ShoppingListItem,
  CreateShoppingListItemDTO,
  RestockSuggestion,
  CommitPurchaseResult,
} from '@/features/shopping-list/domain/entities';

export class ShoppingListService {
  constructor(
    private repository: ShoppingListRepository,
    private inventoryRepository: InventoryRepository,
    private currentUserName?: string,
    private currentUserId?: string,
  ) {}

  async getAllItems(): Promise<ShoppingListItem[]> {
    return await this.repository.findAll();
  }

  async getRestockSuggestions(): Promise<RestockSuggestion[]> {
    const items = await this.inventoryRepository.findAll();
    return items
      .filter(
        (item) => item.stock_quantity === 0 || item.stock_quantity < item.min_stock,
      )
      .map((item) => ({
        inventory_item_id: item.id,
        name: item.name,
        current_stock: item.stock_quantity,
        min_stock: item.min_stock,
        suggested_quantity: Math.max(1, item.min_stock - item.stock_quantity),
        unit: item.unit || 'unidad',
      }));
  }

  async syncSuggestions(): Promise<{
    success: boolean;
    added: number;
    error?: string;
  }> {
    try {
      const [suggestions, existing] = await Promise.all([
        this.getRestockSuggestions(),
        this.repository.findAll(),
      ]);

      const existingItemIds = new Set(
        existing
          .map((item) => item.inventory_item_id)
          .filter((id): id is string => Boolean(id)),
      );

      let added = 0;
      for (const suggestion of suggestions) {
        if (existingItemIds.has(suggestion.inventory_item_id)) continue;
        await this.repository.create(
          {
            inventory_item_id: suggestion.inventory_item_id,
            quantity_to_buy: suggestion.suggested_quantity,
            unit: suggestion.unit,
          },
          {
            createdBy: this.currentUserName,
            updatedBy: this.currentUserName,
            userId: this.currentUserId,
          },
        );
        added += 1;
      }

      return { success: true, added };
    } catch (error) {
      return {
        success: false,
        added: 0,
        error:
          error instanceof Error
            ? error.message
            : 'Error al sincronizar sugerencias',
      };
    }
  }

  async addItem(
    data: CreateShoppingListItemDTO,
  ): Promise<{ success: boolean; data?: ShoppingListItem; error?: string }> {
    if (
      !data.inventory_item_id &&
      (!data.custom_name || data.custom_name.trim().length === 0)
    ) {
      return { success: false, error: 'El nombre del producto es requerido' };
    }

    if (data.quantity_to_buy <= 0) {
      return { success: false, error: 'La cantidad debe ser mayor a 0' };
    }

    try {
      const item = await this.repository.create(
        {
          ...data,
          custom_name: data.custom_name?.trim(),
          unit: data.unit || 'unidad',
        },
        {
          createdBy: this.currentUserName,
          updatedBy: this.currentUserName,
          userId: this.currentUserId,
        },
      );
      return { success: true, data: item };
    } catch (error) {
      return {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : 'Error al agregar a la lista',
      };
    }
  }

  async toggleItem(
    id: string,
    isChecked: boolean,
  ): Promise<{ success: boolean; data?: ShoppingListItem; error?: string }> {
    try {
      const item = await this.repository.update(
        id,
        { is_checked: isChecked },
        { updatedBy: this.currentUserName, userId: this.currentUserId },
      );
      return { success: true, data: item };
    } catch (error) {
      return {
        success: false,
        error:
          error instanceof Error ? error.message : 'Error al actualizar ítem',
      };
    }
  }

  async updateQuantity(
    id: string,
    quantity: number,
  ): Promise<{ success: boolean; data?: ShoppingListItem; error?: string }> {
    if (quantity <= 0) {
      return { success: false, error: 'La cantidad debe ser mayor a 0' };
    }

    try {
      const item = await this.repository.update(
        id,
        { quantity_to_buy: quantity },
        { updatedBy: this.currentUserName, userId: this.currentUserId },
      );
      return { success: true, data: item };
    } catch (error) {
      return {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : 'Error al actualizar cantidad',
      };
    }
  }

  async removeItem(id: string): Promise<{ success: boolean; error?: string }> {
    try {
      await this.repository.delete(id);
      return { success: true };
    } catch (error) {
      return {
        success: false,
        error:
          error instanceof Error ? error.message : 'Error al eliminar ítem',
      };
    }
  }

  async commitPurchasedItems(): Promise<CommitPurchaseResult> {
    try {
      const allItems = await this.repository.findAll();
      const checked = allItems.filter((item) => item.is_checked);
      if (checked.length === 0) {
        return { success: true, committedCount: 0, restockedItems: 0 };
      }

      let restockedItems = 0;
      for (const item of checked) {
        if (item.inventory_item_id) {
          await this.inventoryRepository.updateStock(
            item.inventory_item_id,
            item.quantity_to_buy,
            { updatedBy: this.currentUserName, userId: this.currentUserId },
          );
          restockedItems += 1;
        }
      }

      await this.repository.deleteMany(checked.map((item) => item.id));

      return {
        success: true,
        committedCount: checked.length,
        restockedItems,
      };
    } catch (error) {
      return {
        success: false,
        committedCount: 0,
        restockedItems: 0,
        error:
          error instanceof Error
            ? error.message
            : 'Error al confirmar la compra',
      };
    }
  }
}
