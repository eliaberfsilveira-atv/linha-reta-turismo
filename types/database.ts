// ============================================================
// LINHA RETA TURISMO — Database Types
// Gerado via Supabase MCP generate_typescript_types (projeto dibikpzfbcaedlmsocji).
// Para regenerar, use a mesma ferramenta — não editar Tables/Views/Functions à mão.
// ============================================================

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      admins: {
        Row: {
          created_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          user_id?: string
        }
        Relationships: []
      }
      destinations: {
        Row: {
          base_price: number | null
          category: string | null
          cover_image_url: string | null
          created_at: string | null
          duration_days: number | null
          gallery_urls: string[] | null
          highlights: string[] | null
          id: string
          includes: string[] | null
          long_description: string | null
          name: string
          not_includes: string[] | null
          promotion_end_date: string | null
          promotion_price: number | null
          short_description: string | null
          slug: string
          sort_order: number | null
          status: string | null
          updated_at: string | null
          whatsapp_message: string | null
        }
        Insert: {
          base_price?: number | null
          category?: string | null
          cover_image_url?: string | null
          created_at?: string | null
          duration_days?: number | null
          gallery_urls?: string[] | null
          highlights?: string[] | null
          id?: string
          includes?: string[] | null
          long_description?: string | null
          name: string
          not_includes?: string[] | null
          promotion_end_date?: string | null
          promotion_price?: number | null
          short_description?: string | null
          slug: string
          sort_order?: number | null
          status?: string | null
          updated_at?: string | null
          whatsapp_message?: string | null
        }
        Update: {
          base_price?: number | null
          category?: string | null
          cover_image_url?: string | null
          created_at?: string | null
          duration_days?: number | null
          gallery_urls?: string[] | null
          highlights?: string[] | null
          id?: string
          includes?: string[] | null
          long_description?: string | null
          name?: string
          not_includes?: string[] | null
          promotion_end_date?: string | null
          promotion_price?: number | null
          short_description?: string | null
          slug?: string
          sort_order?: number | null
          status?: string | null
          updated_at?: string | null
          whatsapp_message?: string | null
        }
        Relationships: []
      }
      email_campaigns: {
        Row: {
          blocks: Json | null
          click_count: number | null
          created_at: string | null
          html_content: string | null
          id: string
          name: string
          open_count: number | null
          preview_text: string | null
          recipient_count: number | null
          scheduled_at: string | null
          sent_at: string | null
          status: string | null
          subject: string
          updated_at: string | null
        }
        Insert: {
          blocks?: Json | null
          click_count?: number | null
          created_at?: string | null
          html_content?: string | null
          id?: string
          name: string
          open_count?: number | null
          preview_text?: string | null
          recipient_count?: number | null
          scheduled_at?: string | null
          sent_at?: string | null
          status?: string | null
          subject: string
          updated_at?: string | null
        }
        Update: {
          blocks?: Json | null
          click_count?: number | null
          created_at?: string | null
          html_content?: string | null
          id?: string
          name?: string
          open_count?: number | null
          preview_text?: string | null
          recipient_count?: number | null
          scheduled_at?: string | null
          sent_at?: string | null
          status?: string | null
          subject?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      leads: {
        Row: {
          admin_notes: string | null
          created_at: string | null
          destination_id: string | null
          email: string
          follow_up_at: string | null
          id: string
          message: string | null
          name: string
          phone: string | null
          source: string | null
          status: string | null
        }
        Insert: {
          admin_notes?: string | null
          created_at?: string | null
          destination_id?: string | null
          email: string
          follow_up_at?: string | null
          id?: string
          message?: string | null
          name: string
          phone?: string | null
          source?: string | null
          status?: string | null
        }
        Update: {
          admin_notes?: string | null
          created_at?: string | null
          destination_id?: string | null
          email?: string
          follow_up_at?: string | null
          id?: string
          message?: string | null
          name?: string
          phone?: string | null
          source?: string | null
          status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "leads_destination_id_fkey"
            columns: ["destination_id"]
            isOneToOne: false
            referencedRelation: "destinations"
            referencedColumns: ["id"]
          },
        ]
      }
      posts: {
        Row: {
          category: string | null
          content: Json | null
          cover_image_url: string | null
          created_at: string | null
          excerpt: string | null
          id: string
          meta_description: string | null
          meta_title: string | null
          og_image_url: string | null
          published_at: string | null
          reading_time_min: number | null
          slug: string
          status: string | null
          tags: string[] | null
          title: string
          updated_at: string | null
        }
        Insert: {
          category?: string | null
          content?: Json | null
          cover_image_url?: string | null
          created_at?: string | null
          excerpt?: string | null
          id?: string
          meta_description?: string | null
          meta_title?: string | null
          og_image_url?: string | null
          published_at?: string | null
          reading_time_min?: number | null
          slug: string
          status?: string | null
          tags?: string[] | null
          title: string
          updated_at?: string | null
        }
        Update: {
          category?: string | null
          content?: Json | null
          cover_image_url?: string | null
          created_at?: string | null
          excerpt?: string | null
          id?: string
          meta_description?: string | null
          meta_title?: string | null
          og_image_url?: string | null
          published_at?: string | null
          reading_time_min?: number | null
          slug?: string
          status?: string | null
          tags?: string[] | null
          title?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      promotions: {
        Row: {
          badge_text: string | null
          created_at: string | null
          description: string | null
          destination_id: string | null
          discount_type: string | null
          end_date: string | null
          id: string
          is_active: boolean | null
          original_price: number | null
          promotional_price: number | null
          start_date: string | null
          title: string
        }
        Insert: {
          badge_text?: string | null
          created_at?: string | null
          description?: string | null
          destination_id?: string | null
          discount_type?: string | null
          end_date?: string | null
          id?: string
          is_active?: boolean | null
          original_price?: number | null
          promotional_price?: number | null
          start_date?: string | null
          title: string
        }
        Update: {
          badge_text?: string | null
          created_at?: string | null
          description?: string | null
          destination_id?: string | null
          discount_type?: string | null
          end_date?: string | null
          id?: string
          is_active?: boolean | null
          original_price?: number | null
          promotional_price?: number | null
          start_date?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "promotions_destination_id_fkey"
            columns: ["destination_id"]
            isOneToOne: false
            referencedRelation: "destinations"
            referencedColumns: ["id"]
          },
        ]
      }
      subscribers: {
        Row: {
          email: string
          id: string
          is_subscribed: boolean | null
          name: string | null
          source: string | null
          subscribed_at: string | null
          unsubscribe_token: string | null
          unsubscribed_at: string | null
        }
        Insert: {
          email: string
          id?: string
          is_subscribed?: boolean | null
          name?: string | null
          source?: string | null
          subscribed_at?: string | null
          unsubscribe_token?: string | null
          unsubscribed_at?: string | null
        }
        Update: {
          email?: string
          id?: string
          is_subscribed?: boolean | null
          name?: string | null
          source?: string | null
          subscribed_at?: string | null
          unsubscribe_token?: string | null
          unsubscribed_at?: string | null
        }
        Relationships: []
      }
      testimonials: {
        Row: {
          client_name: string
          content: string
          created_at: string | null
          destination_visited: string | null
          id: string
          is_published: boolean | null
          photo_url: string | null
          rating: number | null
        }
        Insert: {
          client_name: string
          content: string
          created_at?: string | null
          destination_visited?: string | null
          id?: string
          is_published?: boolean | null
          photo_url?: string | null
          rating?: number | null
        }
        Update: {
          client_name?: string
          content?: string
          created_at?: string | null
          destination_visited?: string | null
          id?: string
          is_published?: boolean | null
          photo_url?: string | null
          rating?: number | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      is_admin: { Args: Record<string, never>; Returns: boolean }
      check_rate_limit: {
        Args: { p_key: string; p_max: number; p_window_seconds: number }
        Returns: boolean
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">
type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

// ---- Conveniência (usados em vários componentes do admin/site) ----
export type Destination = Database["public"]["Tables"]["destinations"]["Row"]
export type Post        = Database["public"]["Tables"]["posts"]["Row"]
export type Lead        = Database["public"]["Tables"]["leads"]["Row"]
export type Subscriber  = Database["public"]["Tables"]["subscribers"]["Row"]
export type Campaign    = Database["public"]["Tables"]["email_campaigns"]["Row"]
export type Promotion   = Database["public"]["Tables"]["promotions"]["Row"]
export type Testimonial = Database["public"]["Tables"]["testimonials"]["Row"]
