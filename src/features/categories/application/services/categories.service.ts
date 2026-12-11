import { CategoryRepository } from '@/features/categories/domain/ports';
import {
  Category,
  CreateCategoryDTO,
  UpdateCategoryDTO,
} from '@/features/categories/domain/entities';

export class CategoriesService {
  constructor(
    private repository: CategoryRepository,
    private currentUserName?: string,
    private currentUserId?: string,
  ) {}

  async createCategory(
    data: CreateCategoryDTO,
  ): Promise<{ success: boolean; data?: Category; error?: string }> {
    if (!data.name || data.name.trim().length === 0) {
      return { success: false, error: 'El nombre es requerido' };
    }

    try {
      const existing = await this.repository.findByName(data.name, data.room_id);
      if (existing) {
        return {
          success: false,
          error: 'Ya existe una categoría con ese nombre en este ambiente',
        };
      }

      const category = await this.repository.create(data, {
        createdBy: this.currentUserName,
        updatedBy: this.currentUserName,
        userId: this.currentUserId,
      });
      return { success: true, data: category };
    } catch (error) {
      return {
        success: false,
        error:
          error instanceof Error ? error.message : 'Error al crear categoría',
      };
    }
  }

  async updateCategory(
    id: string,
    data: UpdateCategoryDTO,
  ): Promise<{ success: boolean; data?: Category; error?: string }> {
    if (data.name !== undefined && data.name.trim().length === 0) {
      return { success: false, error: 'El nombre es requerido' };
    }

    try {
      const existing = await this.repository.findById(id);
      if (!existing) {
        return { success: false, error: 'Categoría no encontrada' };
      }

      const targetRoomId = data.room_id ?? existing.room_id;
      const targetName = data.name?.trim() ?? existing.name;
      if (targetName !== existing.name || targetRoomId !== existing.room_id) {
        const duplicate = await this.repository.findByName(targetName, targetRoomId);
        if (duplicate && duplicate.id !== id) {
          return {
            success: false,
            error: 'Ya existe una categoría con ese nombre en este ambiente',
          };
        }
      }

      const category = await this.repository.update(
        id,
        { ...data, name: data.name?.trim() },
        { updatedBy: this.currentUserName, userId: this.currentUserId },
      );
      return { success: true, data: category };
    } catch (error) {
      return {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : 'Error al actualizar categoría',
      };
    }
  }

  async deleteCategory(
    id: string,
  ): Promise<{ success: boolean; error?: string }> {
    try {
      await this.repository.delete(id);
      return { success: true };
    } catch (error) {
      return {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : 'Error al eliminar categoría',
      };
    }
  }

  async getAllCategories(): Promise<Category[]> {
    return await this.repository.findAll();
  }

  async getCategoryById(id: string): Promise<Category | null> {
    return await this.repository.findById(id);
  }
}


