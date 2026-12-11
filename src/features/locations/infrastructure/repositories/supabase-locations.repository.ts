import { SupabaseClient } from "@supabase/supabase-js";
import {
  Location,
  CreateLocationDTO,
  UpdateLocationDTO,
} from "@/features/locations/domain/entities";
import {
  LocationRepository,
  MutationContext,
} from "@/features/locations/domain/ports";

interface LocationDB {
  id: string;
  name: string;
  section: string;
  side?: string | null;
  position?: string | null;
  level: string;
  full_path?: string;
  room_id: string;
  created_at: string;
  updated_at: string;
  created_by?: string | null;
  updated_by?: string | null;
}

export class SupabaseLocationRepository implements LocationRepository {
  constructor(private db: SupabaseClient) {}

  private toEntity(data: LocationDB): Location {
    return {
      id: data.id,
      name: data.name,
      section: data.section,
      side: data.side ?? undefined,
      position: data.position ?? undefined,
      level: data.level,
      full_path: data.full_path ?? "",
      room_id: data.room_id,
      created_at: new Date(data.created_at),
      updated_at: new Date(data.updated_at),
      created_by: data.created_by ?? undefined,
      updated_by: data.updated_by ?? undefined,
    };
  }

  async findById(id: string): Promise<Location | null> {
    const { data, error } = await this.db
      .from("locations")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (error) throw error;
    if (!data) return null;
    return this.toEntity(data);
  }

  async findAll(): Promise<Location[]> {
    const { data, error } = await this.db
      .from("locations")
      .select("*")
      .order("section", { ascending: true })
      .order("level", { ascending: true });

    if (error) throw error;
    return data ? data.map((item) => this.toEntity(item)) : [];
  }

  async create(data: CreateLocationDTO, ctx?: MutationContext): Promise<Location> {
    const { data: result, error } = await this.db
      .from("locations")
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

  async update(id: string, data: UpdateLocationDTO, ctx?: MutationContext): Promise<Location> {
    const { data: result, error } = await this.db
      .from("locations")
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
    const { error } = await this.db.from("locations").delete().eq("id", id);
    if (error) throw error;
  }

  async findByName(name: string, roomId?: string): Promise<Location | null> {
    let query = this.db
      .from("locations")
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

  async findBySection(section: string): Promise<Location[]> {
    const { data, error } = await this.db
      .from("locations")
      .select("*")
      .eq("section", section)
      .order("level", { ascending: true });

    if (error) throw error;
    return data ? data.map((item) => this.toEntity(item)) : [];
  }

  async findByRoomId(roomId: string): Promise<Location[]> {
    const { data, error } = await this.db
      .from("locations")
      .select("*")
      .eq("room_id", roomId)
      .order("section", { ascending: true })
      .order("level", { ascending: true });

    if (error) throw error;
    return data ? data.map((item) => this.toEntity(item)) : [];
  }
}
