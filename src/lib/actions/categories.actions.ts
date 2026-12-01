"use server";

import { revalidatePath } from "next/cache";
import { getCategoriesService, getInventoryService } from "@/lib/composition";

export async function getAllCategories() {
  const service = await getCategoriesService();
  return await service.getAllCategories();
}

export async function getCategoryById(id: string) {
  const service = await getCategoriesService();
  return await service.getCategoryById(id);
}

export async function getCategoryItemCount(id: string): Promise<number> {
  const inventoryService = await getInventoryService();
  const items = await inventoryService.getItemsByCategory(id);
  return items.length;
}

export async function createCategory(data: {
  name: string;
  description?: string;
  color?: string;
  room_id: string;
}) {
  const service = await getCategoriesService();
  const result = await service.createCategory(data);

  if (result.success) {
    revalidatePath("/categories");
    revalidatePath("/inventory");
    revalidatePath("/dashboard");
  }

  return result;
}

export async function updateCategory(
  id: string,
  data: {
    name?: string;
    description?: string;
    color?: string;
    room_id?: string;
  },
) {
  const service = await getCategoriesService();
  const result = await service.updateCategory(id, data);

  if (result.success) {
    revalidatePath("/categories");
    revalidatePath(`/categories/${id}/edit`);
    revalidatePath("/inventory");
    revalidatePath("/dashboard");
  }

  return result;
}

export async function deleteCategory(id: string, targetCategoryId?: string) {
  const [service, inventoryService] = await Promise.all([
    getCategoriesService(),
    getInventoryService(),
  ]);

  const items = await inventoryService.getItemsByCategory(id);
  if (items.length > 0) {
    if (!targetCategoryId) {
      return {
        success: false,
        error: `Esta categoría tiene ${items.length} artículos asociados. Selecciona una categoría destino para reasignarlos.`,
      };
    }

    for (const item of items) {
      const moved = await inventoryService.updateItem(item.id, {
        category_id: targetCategoryId,
      });
      if (!moved.success) {
        return {
          success: false,
          error: moved.error || "Error al reasignar artículos",
        };
      }
    }
  }

  const result = await service.deleteCategory(id);

  if (result.success) {
    revalidatePath("/categories");
    revalidatePath("/inventory");
    revalidatePath("/dashboard");
  }

  return result;
}
