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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      evento_asistentes: {
        Row: {
          evento_id: string
          participante_id: string
        }
        ComputedFields: never
        Insert: {
          evento_id: string
          participante_id: string
        }
        Update: {
          evento_id?: string
          participante_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "evento_asistentes_evento_id_fkey"
            columns: ["evento_id"]
            isOneToOne: false
            referencedRelation: "eventos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "evento_asistentes_participante_id_fkey"
            columns: ["participante_id"]
            isOneToOne: false
            referencedRelation: "participantes"
            referencedColumns: ["id"]
          },
        ]
      }
      eventos: {
        Row: {
          created_at: string
          descripcion: string | null
          fin: string | null
          id: string
          inicio: string
          lugar: string | null
          titulo: string
          visita_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          descripcion?: string | null
          fin?: string | null
          id?: string
          inicio: string
          lugar?: string | null
          titulo: string
          visita_id: string
        }
        Update: {
          created_at?: string
          descripcion?: string | null
          fin?: string | null
          id?: string
          inicio?: string
          lugar?: string | null
          titulo?: string
          visita_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "eventos_visita_id_fkey"
            columns: ["visita_id"]
            isOneToOne: false
            referencedRelation: "visitas"
            referencedColumns: ["id"]
          },
        ]
      }
      mensaje_traducciones: {
        Row: {
          created_at: string
          id: string
          idioma: string
          mensaje_id: string
          texto_traducido: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          idioma: string
          mensaje_id: string
          texto_traducido: string
        }
        Update: {
          created_at?: string
          id?: string
          idioma?: string
          mensaje_id?: string
          texto_traducido?: string
        }
        Relationships: [
          {
            foreignKeyName: "mensaje_traducciones_mensaje_id_fkey"
            columns: ["mensaje_id"]
            isOneToOne: false
            referencedRelation: "mensajes"
            referencedColumns: ["id"]
          },
        ]
      }
      mensajes: {
        Row: {
          autor_id: string | null
          created_at: string
          id: string
          idioma_original: string
          texto_original: string
          visita_id: string
        }
        ComputedFields: never
        Insert: {
          autor_id?: string | null
          created_at?: string
          id?: string
          idioma_original?: string
          texto_original: string
          visita_id: string
        }
        Update: {
          autor_id?: string | null
          created_at?: string
          id?: string
          idioma_original?: string
          texto_original?: string
          visita_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mensajes_autor_id_fkey"
            columns: ["autor_id"]
            isOneToOne: false
            referencedRelation: "participantes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mensajes_visita_id_fkey"
            columns: ["visita_id"]
            isOneToOne: false
            referencedRelation: "visitas"
            referencedColumns: ["id"]
          },
        ]
      }
      minutas: {
        Row: {
          acuerdos: NonNullable<Json>
          contenido_generado: string | null
          created_at: string
          evento_id: string | null
          id: string
          notas_crudas: string
          visita_id: string
        }
        ComputedFields: never
        Insert: {
          acuerdos?: NonNullable<Json>
          contenido_generado?: string | null
          created_at?: string
          evento_id?: string | null
          id?: string
          notas_crudas: string
          visita_id: string
        }
        Update: {
          acuerdos?: NonNullable<Json>
          contenido_generado?: string | null
          created_at?: string
          evento_id?: string | null
          id?: string
          notas_crudas?: string
          visita_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "minutas_evento_id_fkey"
            columns: ["evento_id"]
            isOneToOne: false
            referencedRelation: "eventos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "minutas_visita_id_fkey"
            columns: ["visita_id"]
            isOneToOne: false
            referencedRelation: "visitas"
            referencedColumns: ["id"]
          },
        ]
      }
      participantes: {
        Row: {
          created_at: string
          empresa: string | null
          id: string
          idioma: string
          nombre: string
          telefono: string | null
          tipo: string
          visita_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          empresa?: string | null
          id?: string
          idioma?: string
          nombre: string
          telefono?: string | null
          tipo: string
          visita_id: string
        }
        Update: {
          created_at?: string
          empresa?: string | null
          id?: string
          idioma?: string
          nombre?: string
          telefono?: string | null
          tipo?: string
          visita_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "participantes_visita_id_fkey"
            columns: ["visita_id"]
            isOneToOne: false
            referencedRelation: "visitas"
            referencedColumns: ["id"]
          },
        ]
      }
      tareas: {
        Row: {
          created_at: string
          descripcion: string | null
          estado: string
          fecha_limite: string | null
          id: string
          responsable_id: string | null
          responsable_texto: string | null
          titulo: string
          visita_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          descripcion?: string | null
          estado?: string
          fecha_limite?: string | null
          id?: string
          responsable_id?: string | null
          responsable_texto?: string | null
          titulo: string
          visita_id: string
        }
        Update: {
          created_at?: string
          descripcion?: string | null
          estado?: string
          fecha_limite?: string | null
          id?: string
          responsable_id?: string | null
          responsable_texto?: string | null
          titulo?: string
          visita_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tareas_responsable_id_fkey"
            columns: ["responsable_id"]
            isOneToOne: false
            referencedRelation: "participantes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tareas_visita_id_fkey"
            columns: ["visita_id"]
            isOneToOne: false
            referencedRelation: "visitas"
            referencedColumns: ["id"]
          },
        ]
      }
      visitas: {
        Row: {
          created_at: string
          empresas: string | null
          estado: string
          fecha_fin: string
          fecha_inicio: string
          id: string
          nombre: string
          resumen_final: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          empresas?: string | null
          estado?: string
          fecha_fin: string
          fecha_inicio: string
          id?: string
          nombre: string
          resumen_final?: string | null
        }
        Update: {
          created_at?: string
          empresas?: string | null
          estado?: string
          fecha_fin?: string
          fecha_inicio?: string
          id?: string
          nombre?: string
          resumen_final?: string | null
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
