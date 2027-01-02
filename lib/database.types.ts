export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      contact: {
        Row: {
          address: string;
          company: string | null;
          email: string;
          name: string;
          only_row: boolean;
          phone: string;
        };
        Insert: {
          address: string;
          company?: string | null;
          email: string;
          name: string;
          only_row?: boolean;
          phone: string;
        };
        Update: {
          address?: string;
          company?: string | null;
          email?: string;
          name?: string;
          only_row?: boolean;
          phone?: string;
        };
        Relationships: [];
      };
      mathgen_models: {
        Row: {
          category_name: string;
          code: string;
          created_at: string;
          format: string;
          hidden: boolean;
          id: number;
          name: string;
          order: number;
          rtl: boolean;
          units: string;
        };
        Insert: {
          category_name?: string;
          code?: string;
          created_at?: string;
          format?: string;
          hidden?: boolean;
          id?: number;
          name?: string;
          order?: number;
          rtl?: boolean;
          units?: string;
        };
        Update: {
          category_name?: string;
          code?: string;
          created_at?: string;
          format?: string;
          hidden?: boolean;
          id?: number;
          name?: string;
          order?: number;
          rtl?: boolean;
          units?: string;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          full_name: string | null;
          grade: number | null;
          id: string;
        };
        Insert: {
          full_name?: string | null;
          grade?: number | null;
          id: string;
        };
        Update: {
          full_name?: string | null;
          grade?: number | null;
          id?: string;
        };
        Relationships: [];
      };
      scores: {
        Row: {
          created_at: string;
          id: number;
          model_id: number;
          result: Json;
          started_at: string | null;
          type: string;
          user_id: string;
        };
        Insert: {
          created_at?: string;
          id?: number;
          model_id: number;
          result: Json;
          started_at?: string | null;
          type: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: number;
          model_id?: number;
          result?: Json;
          started_at?: string | null;
          type?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "scores_model_id_fkey";
            columns: ["model_id"];
            isOneToOne: false;
            referencedRelation: "mathgen_models";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "scores_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      trick_families: {
        Row: {
          about: string;
          display_name: string;
          elementary_about: string | null;
          name: string;
          order: number;
          tab: string;
        };
        Insert: {
          about: string;
          display_name: string;
          elementary_about?: string | null;
          name: string;
          order: number;
          tab: string;
        };
        Update: {
          about?: string;
          display_name?: string;
          elementary_about?: string | null;
          name?: string;
          order?: number;
          tab?: string;
        };
        Relationships: [];
      };
      trick_pages: {
        Row: {
          example: string;
          family: string;
          model_id: number;
          order: number;
          lesson: Json | null;
          related: string[];
          builds_on: string[];
          searched: string | null;
          section: string | null;
          short: string | null;
          timed: boolean;
          title: string;
          typing: Json;
        };
        Insert: {
          example: string;
          family: string;
          model_id: number;
          order: number;
          lesson: Json | null;
          related?: string[];
          builds_on?: string[];
          searched?: string | null;
          section?: string | null;
          short?: string | null;
          timed?: boolean;
          title: string;
          typing?: Json;
        };
        Update: {
          example?: string;
          family?: string;
          model_id?: number;
          order?: number;
          lesson?: Json | null;
          related?: string[];
          builds_on?: string[];
          searched?: string | null;
          section?: string | null;
          short?: string | null;
          timed?: boolean;
          title?: string;
          typing?: Json;
        };
        Relationships: [];
      };
    };
    Views: {
      models_top_practice_quiz_scores_view: {
        Row: {
          model_id: number | null;
          topscores: number[] | null;
          user_id: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "scores_model_id_fkey";
            columns: ["model_id"];
            isOneToOne: false;
            referencedRelation: "mathgen_models";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "scores_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      tricks_view: {
        Row: {
          category_name: string;
          drawer: Json;
          elementary: string | null;
          example: string;
          family: string;
          for_members: boolean;
          id: number;
          inside: string | null;
          name: string;
          order: number;
          lesson: Json | null;
          related: Json | null;
          builds_on: Json | null;
          sections: Json | null;
          searched: string | null;
          section: string | null;
          short: string | null;
          timed: boolean;
          title: string;
          topics: Json;
          typing: Json;
        };
        Relationships: [];
      };
    };
    Functions: {
      delete_user: {
        Args: Record<PropertyKey, never>;
        Returns: undefined;
      };
      get_numblitz_server: {
        Args: Record<PropertyKey, never>;
        Returns: string;
      };
      get_oldest_app: {
        Args: Record<PropertyKey, never>;
        Returns: { version: string; ios: string }[];
      };
      health: {
        Args: Record<PropertyKey, never>;
        Returns: string;
      };
      my_deletion_email: {
        Args: Record<PropertyKey, never>;
        Returns: string | null;
      };
      my_parent_email: {
        Args: Record<PropertyKey, never>;
        Returns: string | null;
      };
      send_feedback: {
        Args: { message: string; page: string; app: string };
        Returns: undefined;
      };
      send_website_error: {
        Args: { message: string; stack: string; page: string; browser: string };
        Returns: undefined;
      };
      take_device_scores: {
        Args: { best: Json };
        Returns: boolean;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type PublicSchema = Database[Extract<keyof Database, "public">];

export type Tables<
  PublicTableNameOrOptions extends
    | keyof (PublicSchema["Tables"] & PublicSchema["Views"])
    | { schema: keyof Database },
  TableName extends (PublicTableNameOrOptions extends { schema: keyof Database }
    ? keyof (Database[PublicTableNameOrOptions["schema"]]["Tables"] &
        Database[PublicTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = PublicTableNameOrOptions extends { schema: keyof Database }
  ? (Database[PublicTableNameOrOptions["schema"]]["Tables"] &
      Database[PublicTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : PublicTableNameOrOptions extends keyof (PublicSchema["Tables"] &
        PublicSchema["Views"])
    ? (PublicSchema["Tables"] &
        PublicSchema["Views"])[PublicTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  PublicTableNameOrOptions extends
    keyof PublicSchema["Tables"] | { schema: keyof Database },
  TableName extends (PublicTableNameOrOptions extends { schema: keyof Database }
    ? keyof Database[PublicTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = PublicTableNameOrOptions extends { schema: keyof Database }
  ? Database[PublicTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : PublicTableNameOrOptions extends keyof PublicSchema["Tables"]
    ? PublicSchema["Tables"][PublicTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  PublicTableNameOrOptions extends
    keyof PublicSchema["Tables"] | { schema: keyof Database },
  TableName extends (PublicTableNameOrOptions extends { schema: keyof Database }
    ? keyof Database[PublicTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = PublicTableNameOrOptions extends { schema: keyof Database }
  ? Database[PublicTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : PublicTableNameOrOptions extends keyof PublicSchema["Tables"]
    ? PublicSchema["Tables"][PublicTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  PublicEnumNameOrOptions extends
    keyof PublicSchema["Enums"] | { schema: keyof Database },
  EnumName extends (PublicEnumNameOrOptions extends { schema: keyof Database }
    ? keyof Database[PublicEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = PublicEnumNameOrOptions extends { schema: keyof Database }
  ? Database[PublicEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : PublicEnumNameOrOptions extends keyof PublicSchema["Enums"]
    ? PublicSchema["Enums"][PublicEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof PublicSchema["CompositeTypes"] | { schema: keyof Database },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof Database;
  }
    ? keyof Database[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof Database }
  ? Database[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof PublicSchema["CompositeTypes"]
    ? PublicSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;
