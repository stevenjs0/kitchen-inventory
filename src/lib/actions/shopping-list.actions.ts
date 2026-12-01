'use server';

import { revalidatePath } from 'next/cache';
import { getShoppingListService } from '@/lib/composition';
import { CreateShoppingListItemDTO } from '@/features/shopping-list/domain/entities';

export async function getShoppingListItems() {
  const service = await getShoppingListService();
  return await service.getAllItems();
}

export async function getRestockSuggestions() {
  const service = await getShoppingListService();
  return await service.getRestockSuggestions();
}

export async function syncRestockSuggestions() {
  const service = await getShoppingListService();
  const result = await service.syncSuggestions();
  if (result.success) {
    revalidatePath('/shopping-list');
  }
  return result;
}

export async function addShoppingListItem(data: CreateShoppingListItemDTO) {
  const service = await getShoppingListService();
  const result = await service.addItem(data);
  if (result.success) {
    revalidatePath('/shopping-list');
  }
  return result;
}

export async function toggleShoppingListItem(id: string, isChecked: boolean) {
  const service = await getShoppingListService();
  const result = await service.toggleItem(id, isChecked);
  if (result.success) {
    revalidatePath('/shopping-list');
  }
  return result;
}

export async function updateShoppingListQuantity(id: string, quantity: number) {
  const service = await getShoppingListService();
  const result = await service.updateQuantity(id, quantity);
  if (result.success) {
    revalidatePath('/shopping-list');
  }
  return result;
}

export async function removeShoppingListItem(id: string) {
  const service = await getShoppingListService();
  const result = await service.removeItem(id);
  if (result.success) {
    revalidatePath('/shopping-list');
  }
  return result;
}

export async function commitPurchasedItems() {
  const service = await getShoppingListService();
  const result = await service.commitPurchasedItems();
  if (result.success) {
    revalidatePath('/shopping-list');
    revalidatePath('/inventory');
    revalidatePath('/dashboard');
  }
  return result;
}
