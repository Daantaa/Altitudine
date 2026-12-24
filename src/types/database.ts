// Generated from the migrations by tests/generate.mjs
export type Stage =
  "pending" | "confirmed" | "active" | "completed" | "cancelled" | "rejected";
export type Json =
  string | number | null | boolean | Json[] | { [key: string]: Json };
export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          first_name: string;
          last_name: string;
          phone: string;
          birth_date: string;
          role: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          first_name: string;
          last_name: string;
          phone: string;
          birth_date: string;
          role?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          first_name?: string;
          last_name?: string;
          phone?: string;
          birth_date?: string;
          role?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      flight_checklists: {
        Row: {
          id: string;
          rental_id: string;
          battery_ok: boolean;
          propellers_ok: boolean;
          gps_ok: boolean;
          notes: string | null;
          inspected_at: string;
          inspected_by: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          rental_id: string;
          battery_ok: boolean;
          propellers_ok: boolean;
          gps_ok: boolean;
          notes?: string | null;
          inspected_at: string;
          inspected_by: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          rental_id?: string;
          battery_ok?: boolean;
          propellers_ok?: boolean;
          gps_ok?: boolean;
          notes?: string | null;
          inspected_at?: string;
          inspected_by?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      rental_status_history: {
        Row: {
          id: string;
          rental_id: string;
          previous_status: Stage | null;
          new_status: Stage;
          changed_by: string;
          changed_at: string;
          reason: string | null;
        };
        Insert: {
          id?: string;
          rental_id: string;
          previous_status?: Stage | null;
          new_status: Stage;
          changed_by: string;
          changed_at?: string;
          reason?: string | null;
        };
        Update: {
          id?: string;
          rental_id?: string;
          previous_status?: Stage | null;
          new_status?: Stage;
          changed_by?: string;
          changed_at?: string;
          reason?: string | null;
        };
        Relationships: [];
      };
      drones: {
        Row: {
          id: string;
          model: string;
          description: string;
          category: string;
          autonomy_minutes: number;
          weight_kg: number;
          hourly_price_mdl: number;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          model: string;
          description: string;
          category: string;
          autonomy_minutes: number;
          weight_kg: number;
          hourly_price_mdl: number;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          model?: string;
          description?: string;
          category?: string;
          autonomy_minutes?: number;
          weight_kg?: number;
          hourly_price_mdl?: number;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      locations: {
        Row: {
          id: string;
          name: string;
          city: string;
          address: string;
          is_active: boolean;
          is_permitted: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          city: string;
          address: string;
          is_active?: boolean;
          is_permitted?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          city?: string;
          address?: string;
          is_active?: boolean;
          is_permitted?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      drone_images: {
        Row: {
          id: string;
          drone_id: string;
          storage_path: string;
          alt_text: string;
          sort_order: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          drone_id: string;
          storage_path: string;
          alt_text: string;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          drone_id?: string;
          storage_path?: string;
          alt_text?: string;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      rentals: {
        Row: {
          id: string;
          customer_id: string;
          drone_id: string;
          location_id: string;
          start_at: string;
          end_at: string;
          status: Stage;
          hourly_price_mdl_snapshot: number;
          total_price_mdl: number;
          model: string;
          pickup: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          customer_id: string;
          drone_id: string;
          location_id: string;
          start_at: string;
          end_at: string;
          status?: Stage;
          hourly_price_mdl_snapshot: number;
          total_price_mdl: number;
          model: string;
          pickup: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          customer_id?: string;
          drone_id?: string;
          location_id?: string;
          start_at?: string;
          end_at?: string;
          status?: Stage;
          hourly_price_mdl_snapshot?: number;
          total_price_mdl?: number;
          model?: string;
          pickup?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      inspection_log: {
        Row: { id: string; rental_id: string; record: Json };
        Insert: { id?: string; rental_id: string; record: Json };
        Update: { id?: string; rental_id?: string; record?: Json };
        Relationships: [];
      };
    };
    Views: Record<never, never>;
    Functions: {
      rental_recipient: { Args: { r: string }; Returns: string | null };
      available: {
        Args: { d: string; s: string; e: string };
        Returns: boolean;
      };
      book: {
        Args: { d: string; l: string; s: string; e: string; rate: number };
        Returns: string;
      };
      inspect: {
        Args: { r: string; b: boolean; p: boolean; g: boolean; n: string };
        Returns: undefined;
      };
      is_admin: { Args: Record<never, never>; Returns: boolean };
      metrics: { Args: Record<never, never>; Returns: Json };
      passed: { Args: { r: string }; Returns: boolean | null };
      transition: {
        Args: { r: string; target: Stage; n: string };
        Returns: undefined;
      };
    };
    Enums: { stage: Stage };
    CompositeTypes: Record<never, never>;
  };
};
