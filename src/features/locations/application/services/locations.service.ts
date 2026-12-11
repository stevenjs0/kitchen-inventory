import { LocationRepository } from "@/features/locations/domain/ports";
import {
  Location,
  CreateLocationDTO,
  UpdateLocationDTO,
} from "@/features/locations/domain/entities";

export class LocationsService {
  constructor(
    private repository: LocationRepository,
    private currentUserName?: string,
    private currentUserId?: string,
  ) {}

  async createLocation(
    data: CreateLocationDTO
  ): Promise<{ success: boolean; data?: Location; error?: string }> {
    if (!data.name || data.name.trim().length === 0) {
      return { success: false, error: "El nombre es requerido" };
    }

    if (!data.section || data.section.trim().length === 0) {
      return { success: false, error: "La sección es requerida" };
    }

    try {
      const existing = await this.repository.findByName(data.name, data.room_id);
      if (existing) {
        return { success: false, error: "Ya existe una ubicación con ese nombre en este ambiente" };
      }

      const location = await this.repository.create(data, {
        createdBy: this.currentUserName,
        updatedBy: this.currentUserName,
        userId: this.currentUserId,
      });
      return { success: true, data: location };
    } catch (error) {
      return {
        success: false,
        error:
          error instanceof Error ? error.message : "Error al crear ubicación",
      };
    }
  }

  async updateLocation(
    id: string,
    data: UpdateLocationDTO
  ): Promise<{ success: boolean; data?: Location; error?: string }> {
    if (data.name !== undefined && data.name.trim().length === 0) {
      return { success: false, error: "El nombre es requerido" };
    }

    if (data.section !== undefined && data.section.trim().length === 0) {
      return { success: false, error: "La sección es requerida" };
    }

    try {
      const existing = await this.repository.findById(id);
      if (!existing) {
        return { success: false, error: "Ubicación no encontrada" };
      }

      const targetRoomId = data.room_id ?? existing.room_id;
      const targetName = data.name?.trim() ?? existing.name;
      if (targetName !== existing.name || targetRoomId !== existing.room_id) {
        const duplicate = await this.repository.findByName(targetName, targetRoomId);
        if (duplicate && duplicate.id !== id) {
          return {
            success: false,
            error: "Ya existe una ubicación con ese nombre en este ambiente",
          };
        }
      }

      const location = await this.repository.update(
        id,
        {
          ...data,
          name: data.name?.trim(),
          section: data.section?.trim(),
        },
        { updatedBy: this.currentUserName, userId: this.currentUserId }
      );
      return { success: true, data: location };
    } catch (error) {
      return {
        success: false,
        error:
          error instanceof Error ? error.message : "Error al actualizar ubicación",
      };
    }
  }

  async deleteLocation(
    id: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      await this.repository.delete(id);
      return { success: true };
    } catch (error) {
      return {
        success: false,
        error:
          error instanceof Error ? error.message : "Error al eliminar ubicación",
      };
    }
  }

  async getAllLocations(): Promise<Location[]> {
    return await this.repository.findAll();
  }

  async getLocationById(id: string): Promise<Location | null> {
    return await this.repository.findById(id);
  }

  async getLocationsBySection(section: string): Promise<Location[]> {
    return await this.repository.findBySection(section);
  }
}


