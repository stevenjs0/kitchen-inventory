"use server";

import { revalidatePath } from "next/cache";
import { getLocationsService, getInventoryService } from "@/lib/composition";

export async function createLocation(data: {
  name: string;
  section: string;
  side?: string;
  position?: string;
  level: string;
  room_id: string;
}) {
  const service = await getLocationsService();
  const result = await service.createLocation(data);

  if (result.success) {
    revalidatePath("/locations");
    revalidatePath("/inventory");
    revalidatePath("/dashboard");
  }

  return result;
}

export async function getLocationsTree() {
  const service = await getLocationsService();
  return await service.getAllLocations();
}

export async function getLocationById(id: string) {
  const service = await getLocationsService();
  return await service.getLocationById(id);
}

export async function getLocationItemCount(id: string): Promise<number> {
  const inventoryService = await getInventoryService();
  const items = await inventoryService.getItemsByLocation(id);
  return items.length;
}

export async function updateLocation(
  id: string,
  data: {
    name?: string;
    section?: string;
    side?: string;
    position?: string;
    level?: string;
    room_id?: string;
  },
) {
  const service = await getLocationsService();
  const result = await service.updateLocation(id, data);

  if (result.success) {
    revalidatePath("/locations");
    revalidatePath(`/locations/${id}/edit`);
    revalidatePath("/inventory");
    revalidatePath("/dashboard");
  }

  return result;
}

export async function deleteLocation(id: string, targetLocationId?: string) {
  const [service, inventoryService] = await Promise.all([
    getLocationsService(),
    getInventoryService(),
  ]);

  const items = await inventoryService.getItemsByLocation(id);
  if (items.length > 0) {
    if (!targetLocationId) {
      return {
        success: false,
        error: `Esta ubicación tiene ${items.length} artículos asociados. Selecciona una ubicación destino para reasignarlos.`,
      };
    }

    for (const item of items) {
      const moved = await inventoryService.updateItem(item.id, {
        location_id: targetLocationId,
      });
      if (!moved.success) {
        return {
          success: false,
          error: moved.error || "Error al reasignar artículos",
        };
      }
    }
  }

  const result = await service.deleteLocation(id);

  if (result.success) {
    revalidatePath("/locations");
    revalidatePath("/inventory");
    revalidatePath("/dashboard");
  }

  return result;
}
