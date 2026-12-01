import { SupabaseClient } from "@supabase/supabase-js";
import {
  Category,
  CreateCategoryDTO,
  UpdateCategoryDTO,
} from "@/features/categories/domain/entities";
import {
  CategoryRepository,
  MutationContext,
} from "@/features/categories/domain/ports";

interface CategoryDB {
  id: string;
  name: string;
  description?: string | null;
  color?: string | null;
  room_id: string;
  created_at: string;
  updated_at: string;
  created_by?: string | null;
  updated_by?: string | null;
}

export class SupabaseCategoryRepository implements CategoryRepository {
  constructor(private db: SupabaseClient) {}

  private toEntity(data: CategoryDB): Category {
    return {
      id: data.id,
      name: data.name,
      description: data.description ?? undefined,
      color: data.color ?? undefined,
      room_id: data.room_id,
      created_at: new Date(data.created_at),
      updated_at: new Date(data.updated_at),
      created_by: data.created_by ?? undefined,
      updated_by: data.updated_by ?? undefined,
    };
  }

  async findById(id: string): Promise<Category | null> {
    const { data, error } = await this.db
      .from("categories")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (error) throw error;
    if (!data) return null;
    return this.toEntity(data);
  }

  async findAll(): Promise<Category[]> {
    const { data, error } = await this.db
      .from("categories")
      .select("*")
      .order("name", { ascending: true });

    if (error) throw error;
    return data ? data.map((item) => this.toEntity(item)) : [];
  }

  async create(data: CreateCategoryDTO, ctx?: MutationContext): Promise<Category> {
    const { data: result, error } = await this.db
      .from("categories")
      .insert({
        ...data,
        created_by: ctx?.createdBy ?? ctx?.updatedBy ?? null,
        updated_by: ctx?.updatedBy ?? ctx?.createdBy ?? null,
        created_by_uid: ctx?.userId ?? null,
        updated_by_uid: ctx?.userId ?? null,
      })
      .select("*")
      .single();

    if (error) throw error;
    return this.toEntity(result);
  }

  async update(id: string, data: UpdateCategoryDTO, ctx?: MutationContext): Promise<Category> {
    const { data: result, error } = await this.db
      .from("categories")
    .update({
      ...data,
      updated_by: ctx?.updatedBy ?? null,
      updated_by_uid: ctx?.userId ?? null,
    })
      .eq("id", id)
      .select("*")
      .single();

    if (error) throw error;
    return this.toEntity(result);
  }

  async delete(id: string): Promise<void> {
    const { error } = await this.db.from("categories").delete().eq("id", id);
    if (error) throw error;
  }

  async findByName(name: string, roomId?: string): Promise<Category | null> {
    let query = this.db
      .from("categories")
      .select("*")
      .eq("name", name);

    if (roomId) {
      query = query.eq("room_id", roomId);
    }

    const { data, error } = await query.maybeSingle();

    if (error) throw error;
    if (!data) return null;
    return this.toEntity(data);
  }

  async findByRoomId(roomId: string): Promise<Category[]> {
    const { data, error } = await this.db
      .from("categories")
      .select("*")
      .eq("room_id", roomId)
      .order("name", { ascending: true });

    if (error) throw error;
    return data ? data.map((item) => this.toEntity(item)) : [];
  }
}
