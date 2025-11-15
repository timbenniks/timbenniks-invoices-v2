/**
 * Database types matching Supabase schema
 * Generated from Supabase MCP
 */

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      activity_logs: {
        Row: {
          action: string
          changes: Json | null
          created_at: string
          entity_id: string
          entity_type: string
          id: string
          message: string
          metadata: Json | null
          user_id: string
        }
        Insert: {
          action: string
          changes?: Json | null
          created_at?: string
          entity_id: string
          entity_type: string
          id?: string
          message: string
          metadata?: Json | null
          user_id: string
        }
        Update: {
          action?: string
          changes?: Json | null
          created_at?: string
          entity_id?: string
          entity_type?: string
          id?: string
          message?: string
          metadata?: Json | null
          user_id?: string
        }
        Relationships: []
      }
      customers: {
        Row: {
          billing_name: string | null
          city: string | null
          country: string | null
          created_at: string | null
          deleted_at: string | null
          id: string
          is_active: boolean
          name: string
          notes: string | null
          state: string | null
          street1: string | null
          street2: string | null
          tag: string | null
          updated_at: string | null
          user_id: string
          zipcode: string | null
        }
        Insert: {
          billing_name?: string | null
          city?: string | null
          country?: string | null
          created_at?: string | null
          deleted_at?: string | null
          id?: string
          is_active?: boolean
          name: string
          notes?: string | null
          state?: string | null
          street1?: string | null
          street2?: string | null
          tag?: string | null
          updated_at?: string | null
          user_id: string
          zipcode?: string | null
        }
        Update: {
          billing_name?: string | null
          city?: string | null
          country?: string | null
          created_at?: string | null
          deleted_at?: string | null
          id?: string
          is_active?: boolean
          name?: string
          notes?: string | null
          state?: string | null
          street1?: string | null
          street2?: string | null
          tag?: string | null
          updated_at?: string | null
          user_id?: string
          zipcode?: string | null
        }
        Relationships: []
      }
      invoice_items: {
        Row: {
          created_at: string | null
          deleted_at: string | null
          description: string
          id: string
          invoice_id: string
          is_active: boolean
          line_total: number
          quantity: number | null
          sort_order: number | null
          unit_price: number
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          deleted_at?: string | null
          description: string
          id?: string
          invoice_id: string
          is_active?: boolean
          line_total: number
          quantity?: number | null
          sort_order?: number | null
          unit_price: number
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          deleted_at?: string | null
          description?: string
          id?: string
          invoice_id?: string
          is_active?: boolean
          line_total?: number
          quantity?: number | null
          sort_order?: number | null
          unit_price?: number
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "invoice_items_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
        ]
      }
      invoice_share_links: {
        Row: {
          created_at: string
          expires_at: string | null
          id: string
          invoice_id: string
          last_accessed_at: string | null
          max_views: number | null
          revoked_at: string | null
          token: string
          user_id: string
          views_count: number
        }
        Insert: {
          created_at?: string
          expires_at?: string | null
          id?: string
          invoice_id: string
          last_accessed_at?: string | null
          max_views?: number | null
          revoked_at?: string | null
          token: string
          user_id: string
          views_count?: number
        }
        Update: {
          created_at?: string
          expires_at?: string | null
          id?: string
          invoice_id?: string
          last_accessed_at?: string | null
          max_views?: number | null
          revoked_at?: string | null
          token?: string
          user_id?: string
          views_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "invoice_share_links_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
        ]
      }
      invoice_versions: {
        Row: {
          created_at: string
          id: string
          invoice_id: string
          reason: string | null
          snapshot: Json
          status_at_version: string | null
          total_at_version: number | null
          user_id: string
          version_number: number
        }
        Insert: {
          created_at?: string
          id?: string
          invoice_id: string
          reason?: string | null
          snapshot: Json
          status_at_version?: string | null
          total_at_version?: number | null
          user_id: string
          version_number: number
        }
        Update: {
          created_at?: string
          id?: string
          invoice_id?: string
          reason?: string | null
          snapshot?: Json
          status_at_version?: string | null
          total_at_version?: number | null
          user_id?: string
          version_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "invoice_versions_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
        ]
      }
      invoices: {
        Row: {
          created_at: string | null
          creation_quarter: string | null
          currency: string | null
          customer_id: string
          date_paid: string | null
          deleted_at: string | null
          document_type: string
          id: string
          invoice_number: string
          is_active: boolean
          issue_date: string
          locked_at: string | null
          order_total: number
          original_invoice_id: string | null
          paid: boolean | null
          paid_quarter: string | null
          pdf_filename: string | null
          rib_credit_agricole: boolean | null
          rib_id: string | null
          rib_snapshot: Json | null
          secondary_currency: string | null
          secondary_rate: number | null
          status: string
          tags: string[] | null
          updated_at: string | null
          user_id: string
          year: number
        }
        Insert: {
          created_at?: string | null
          creation_quarter?: string | null
          currency?: string | null
          customer_id: string
          date_paid?: string | null
          deleted_at?: string | null
          document_type?: string
          id?: string
          invoice_number: string
          is_active?: boolean
          issue_date: string
          locked_at?: string | null
          order_total?: number
          original_invoice_id?: string | null
          paid?: boolean | null
          paid_quarter?: string | null
          pdf_filename?: string | null
          rib_credit_agricole?: boolean | null
          rib_id?: string | null
          rib_snapshot?: Json | null
          secondary_currency?: string | null
          secondary_rate?: number | null
          status?: string
          tags?: string[] | null
          updated_at?: string | null
          user_id: string
          year: number
        }
        Update: {
          created_at?: string | null
          creation_quarter?: string | null
          currency?: string | null
          customer_id?: string
          date_paid?: string | null
          deleted_at?: string | null
          document_type?: string
          id?: string
          invoice_number?: string
          is_active?: boolean
          issue_date?: string
          locked_at?: string | null
          order_total?: number
          original_invoice_id?: string | null
          paid?: boolean | null
          paid_quarter?: string | null
          pdf_filename?: string | null
          rib_credit_agricole?: boolean | null
          rib_id?: string | null
          rib_snapshot?: Json | null
          secondary_currency?: string | null
          secondary_rate?: number | null
          status?: string
          tags?: string[] | null
          updated_at?: string | null
          user_id?: string
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "invoices_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_original_invoice_id_fkey"
            columns: ["original_invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_rib_id_fkey"
            columns: ["rib_id"]
            isOneToOne: false
            referencedRelation: "ribs"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          address_line1: string | null
          address_line2: string | null
          avatar_url: string | null
          bank_account_label: string | null
          bank_name: string | null
          bic: string | null
          business_name: string | null
          city: string | null
          country: string | null
          created_at: string | null
          default_currency: string | null
          default_secondary_currency: string | null
          default_secondary_rate: number | null
          demo_mode_enabled: boolean
          display_name: string | null
          email: string | null
          iban: string | null
          id: string
          phone: string | null
          postal_code: string | null
          role: string
          siret: string | null
          updated_at: string | null
          user_id: string
          vat_note: string | null
          vat_number: string | null
        }
        Insert: {
          address_line1?: string | null
          address_line2?: string | null
          avatar_url?: string | null
          bank_account_label?: string | null
          bank_name?: string | null
          bic?: string | null
          business_name?: string | null
          city?: string | null
          country?: string | null
          created_at?: string | null
          default_currency?: string | null
          default_secondary_currency?: string | null
          default_secondary_rate?: number | null
          demo_mode_enabled?: boolean
          display_name?: string | null
          email?: string | null
          iban?: string | null
          id?: string
          phone?: string | null
          postal_code?: string | null
          role?: string
          siret?: string | null
          updated_at?: string | null
          user_id: string
          vat_note?: string | null
          vat_number?: string | null
        }
        Update: {
          address_line1?: string | null
          address_line2?: string | null
          avatar_url?: string | null
          bank_account_label?: string | null
          bank_name?: string | null
          bic?: string | null
          business_name?: string | null
          city?: string | null
          country?: string | null
          created_at?: string | null
          default_currency?: string | null
          default_secondary_currency?: string | null
          default_secondary_rate?: number | null
          demo_mode_enabled?: boolean
          display_name?: string | null
          email?: string | null
          iban?: string | null
          id?: string
          phone?: string | null
          postal_code?: string | null
          role?: string
          siret?: string | null
          updated_at?: string | null
          user_id?: string
          vat_note?: string | null
          vat_number?: string | null
        }
        Relationships: []
      }
      ribs: {
        Row: {
          account_holder: string | null
          additional_info: string | null
          bank_name: string | null
          bic: string | null
          created_at: string
          iban: string
          id: string
          is_active: boolean
          is_default: boolean
          label: string
          updated_at: string
          user_id: string
        }
        Insert: {
          account_holder?: string | null
          additional_info?: string | null
          bank_name?: string | null
          bic?: string | null
          created_at?: string
          iban: string
          id?: string
          is_active?: boolean
          is_default?: boolean
          label: string
          updated_at?: string
          user_id: string
        }
        Update: {
          account_holder?: string | null
          additional_info?: string | null
          bank_name?: string | null
          bic?: string | null
          created_at?: string
          iban?: string
          id?: string
          is_active?: boolean
          is_default?: boolean
          label?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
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

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const

// Type aliases for convenience
export type Profile = Database['public']['Tables']['profiles']['Row']
export type ProfileInsert = Database['public']['Tables']['profiles']['Insert']
export type ProfileUpdate = Database['public']['Tables']['profiles']['Update']

export type ActivityLog = Database['public']['Tables']['activity_logs']['Row']
export type ActivityLogInsert = Database['public']['Tables']['activity_logs']['Insert']

export type Customer = Database['public']['Tables']['customers']['Row']
export type CustomerInsert = Database['public']['Tables']['customers']['Insert']
export type CustomerUpdate = Database['public']['Tables']['customers']['Update']

export type Invoice = Database['public']['Tables']['invoices']['Row']
export type InvoiceInsert = Database['public']['Tables']['invoices']['Insert']
export type InvoiceUpdate = Database['public']['Tables']['invoices']['Update']

export type InvoiceItem = Database['public']['Tables']['invoice_items']['Row']
export type InvoiceItemInsert = Database['public']['Tables']['invoice_items']['Insert']

export type InvoiceShareLink = Database['public']['Tables']['invoice_share_links']['Row']
export type InvoiceShareLinkInsert = Database['public']['Tables']['invoice_share_links']['Insert']
export type InvoiceShareLinkUpdate = Database['public']['Tables']['invoice_share_links']['Update']

export type InvoiceVersion = Database['public']['Tables']['invoice_versions']['Row']
export type InvoiceVersionInsert = Database['public']['Tables']['invoice_versions']['Insert']

export type Rib = Database['public']['Tables']['ribs']['Row']
export type RibInsert = Database['public']['Tables']['ribs']['Insert']
export type RibUpdate = Database['public']['Tables']['ribs']['Update']

export type RibSnapshot = {
  label: string
  bank_name: string | null
  account_holder: string | null
  iban: string
  bic: string | null
  additional_info: string | null
}

export type InvoiceStatus = 'draft' | 'sent' | 'paid' | 'unpaid' | 'overdue'
