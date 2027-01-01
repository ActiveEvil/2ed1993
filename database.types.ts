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
    PostgrestVersion: "14.1"
  }
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      affiliations: {
        Row: {
          army_list_id: number
          created_at: string
          id: number
          label: string
          name: string
          position: number
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          army_list_id: number
          created_at?: string
          id?: number
          label: string
          name: string
          position?: number
          updated_at?: string | null
        }
        Update: {
          army_list_id?: number
          created_at?: string
          id?: number
          label?: string
          name?: string
          position?: number
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "affiliations_army_list_id_fkey"
            columns: ["army_list_id"]
            isOneToOne: false
            referencedRelation: "army_lists"
            referencedColumns: ["id"]
          },
        ]
      }
      armour: {
        Row: {
          bars_bike: boolean
          bars_jump_pack: boolean
          category_id: number
          created_at: string
          id: number
          name: string
          profile_description: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          bars_bike?: boolean
          bars_jump_pack?: boolean
          category_id: number
          created_at?: string
          id?: number
          name: string
          profile_description?: string | null
          updated_at?: string | null
        }
        Update: {
          bars_bike?: boolean
          bars_jump_pack?: boolean
          category_id?: number
          created_at?: string
          id?: number
          name?: string
          profile_description?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "armour_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "armour_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      armour_categories: {
        Row: {
          created_at: string
          id: number
          name: string
          position: number
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: number
          name: string
          position: number
          updated_at?: string | null
        }
        Update: {
          created_at?: string
          id?: number
          name?: string
          position?: number
          updated_at?: string | null
        }
        Relationships: []
      }
      armour_profiles: {
        Row: {
          armour_id: number
          condition: string | null
          created_at: string
          id: number
          save: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          armour_id: number
          condition?: string | null
          created_at?: string
          id?: number
          save: string
          updated_at?: string | null
        }
        Update: {
          armour_id?: number
          condition?: string | null
          created_at?: string
          id?: number
          save?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "armour_profiles_armour_id_fkey"
            columns: ["armour_id"]
            isOneToOne: false
            referencedRelation: "armour"
            referencedColumns: ["id"]
          },
        ]
      }
      armour_special_rule_assignments: {
        Row: {
          armour_id: number
          special_rule_id: number
        }
        ComputedFields: never
        Insert: {
          armour_id: number
          special_rule_id: number
        }
        Update: {
          armour_id?: number
          special_rule_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "armour_special_rule_assignments_armour_id_fkey"
            columns: ["armour_id"]
            isOneToOne: false
            referencedRelation: "armour"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "armour_special_rule_assignments_special_rule_id_fkey"
            columns: ["special_rule_id"]
            isOneToOne: false
            referencedRelation: "armour_special_rules"
            referencedColumns: ["id"]
          },
        ]
      }
      armour_special_rules: {
        Row: {
          created_at: string
          id: number
          name: string
          rule: string
          rule_id: number | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: number
          name: string
          rule: string
          rule_id?: number | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string
          id?: number
          name?: string
          rule?: string
          rule_id?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "armour_special_rules_rule_id_fkey"
            columns: ["rule_id"]
            isOneToOne: false
            referencedRelation: "rules"
            referencedColumns: ["id"]
          },
        ]
      }
      army_list_allies: {
        Row: {
          ally_army_list_id: number | null
          ally_faction_id: number | null
          army_list_id: number
          created_at: string
          display: boolean
          id: number
          mode: string | null
          note: string | null
          position: number
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          ally_army_list_id?: number | null
          ally_faction_id?: number | null
          army_list_id: number
          created_at?: string
          display?: boolean
          id?: number
          mode?: string | null
          note?: string | null
          position?: number
          updated_at?: string | null
        }
        Update: {
          ally_army_list_id?: number | null
          ally_faction_id?: number | null
          army_list_id?: number
          created_at?: string
          display?: boolean
          id?: number
          mode?: string | null
          note?: string | null
          position?: number
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "army_list_allies_ally_army_list_id_fkey"
            columns: ["ally_army_list_id"]
            isOneToOne: false
            referencedRelation: "army_lists"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "army_list_allies_ally_faction_id_fkey"
            columns: ["ally_faction_id"]
            isOneToOne: false
            referencedRelation: "factions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "army_list_allies_army_list_id_fkey"
            columns: ["army_list_id"]
            isOneToOne: false
            referencedRelation: "army_lists"
            referencedColumns: ["id"]
          },
        ]
      }
      army_list_allowance_rules: {
        Row: {
          army_list_entry_id: number | null
          at_least_one: boolean
          count: number | null
          created_at: string
          deduction: number
          id: number
          label: string | null
          min_count: number | null
          note: string | null
          per_category_id: number | null
          per_count: number
          per_entry_id: number | null
          per_rule_id: number | null
          per_set_id: number | null
          qualifier: string | null
          set_id: number | null
          unit_category_id: number | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          army_list_entry_id?: number | null
          at_least_one?: boolean
          count?: number | null
          created_at?: string
          deduction?: number
          id?: number
          label?: string | null
          min_count?: number | null
          note?: string | null
          per_category_id?: number | null
          per_count?: number
          per_entry_id?: number | null
          per_rule_id?: number | null
          per_set_id?: number | null
          qualifier?: string | null
          set_id?: number | null
          unit_category_id?: number | null
          updated_at?: string | null
        }
        Update: {
          army_list_entry_id?: number | null
          at_least_one?: boolean
          count?: number | null
          created_at?: string
          deduction?: number
          id?: number
          label?: string | null
          min_count?: number | null
          note?: string | null
          per_category_id?: number | null
          per_count?: number
          per_entry_id?: number | null
          per_rule_id?: number | null
          per_set_id?: number | null
          qualifier?: string | null
          set_id?: number | null
          unit_category_id?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "army_list_allowance_rules_army_list_entry_id_fkey"
            columns: ["army_list_entry_id"]
            isOneToOne: false
            referencedRelation: "army_list_entries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "army_list_allowance_rules_per_category_id_fkey"
            columns: ["per_category_id"]
            isOneToOne: false
            referencedRelation: "unit_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "army_list_allowance_rules_per_entry_id_fkey"
            columns: ["per_entry_id"]
            isOneToOne: false
            referencedRelation: "army_list_entries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "army_list_allowance_rules_per_rule_id_fkey"
            columns: ["per_rule_id"]
            isOneToOne: false
            referencedRelation: "army_list_allowance_rules"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "army_list_allowance_rules_per_set_id_fkey"
            columns: ["per_set_id"]
            isOneToOne: false
            referencedRelation: "army_list_allowance_sets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "army_list_allowance_rules_set_id_fkey"
            columns: ["set_id"]
            isOneToOne: false
            referencedRelation: "army_list_allowance_sets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "army_list_allowance_rules_unit_category_id_fkey"
            columns: ["unit_category_id"]
            isOneToOne: false
            referencedRelation: "unit_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      army_list_allowance_set_entries: {
        Row: {
          army_list_entry_id: number
          count_as: number
          created_at: string
          position: number
          set_id: number
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          army_list_entry_id: number
          count_as?: number
          created_at?: string
          position: number
          set_id: number
          updated_at?: string | null
        }
        Update: {
          army_list_entry_id?: number
          count_as?: number
          created_at?: string
          position?: number
          set_id?: number
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "army_list_allowance_set_entries_army_list_entry_id_fkey"
            columns: ["army_list_entry_id"]
            isOneToOne: false
            referencedRelation: "army_list_entries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "army_list_allowance_set_entries_set_id_fkey"
            columns: ["set_id"]
            isOneToOne: false
            referencedRelation: "army_list_allowance_sets"
            referencedColumns: ["id"]
          },
        ]
      }
      army_list_allowance_sets: {
        Row: {
          army_list_id: number
          created_at: string
          id: number
          name: string | null
          position: number
          shares_allowance: boolean
          singular: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          army_list_id: number
          created_at?: string
          id?: number
          name?: string | null
          position: number
          shares_allowance?: boolean
          singular?: string | null
          updated_at?: string | null
        }
        Update: {
          army_list_id?: number
          created_at?: string
          id?: number
          name?: string | null
          position?: number
          shares_allowance?: boolean
          singular?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "army_list_allowance_sets_army_list_id_fkey"
            columns: ["army_list_id"]
            isOneToOne: false
            referencedRelation: "army_lists"
            referencedColumns: ["id"]
          },
        ]
      }
      army_list_availabilities: {
        Row: {
          army_list_id: number
          availability_id: number
        }
        ComputedFields: never
        Insert: {
          army_list_id: number
          availability_id: number
        }
        Update: {
          army_list_id?: number
          availability_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "army_list_availabilities_army_list_id_fkey"
            columns: ["army_list_id"]
            isOneToOne: false
            referencedRelation: "army_lists"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "army_list_availabilities_availability_id_fkey"
            columns: ["availability_id"]
            isOneToOne: false
            referencedRelation: "availabilities"
            referencedColumns: ["id"]
          },
        ]
      }
      army_list_entries: {
        Row: {
          affiliation_id: number | null
          affiliation_label: string | null
          allowance_max: number | null
          allowance_min: number
          allowed_as_ally: boolean
          created_at: string
          entry_group_id: number | null
          id: number
          mastery_level_max: number | null
          mount_scope: string | null
          note: string | null
          points: number | null
          points_basis_id: number | null
          position: number
          profile_reference_only: boolean
          requires_rider: boolean
          squadron_max: number | null
          transport_scope: string | null
          unit_category_id: number
          unit_id: number
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          affiliation_id?: number | null
          affiliation_label?: string | null
          allowance_max?: number | null
          allowance_min?: number
          allowed_as_ally?: boolean
          created_at?: string
          entry_group_id?: number | null
          id?: number
          mastery_level_max?: number | null
          mount_scope?: string | null
          note?: string | null
          points?: number | null
          points_basis_id?: number | null
          position: number
          profile_reference_only?: boolean
          requires_rider?: boolean
          squadron_max?: number | null
          transport_scope?: string | null
          unit_category_id: number
          unit_id: number
          updated_at?: string | null
        }
        Update: {
          affiliation_id?: number | null
          affiliation_label?: string | null
          allowance_max?: number | null
          allowance_min?: number
          allowed_as_ally?: boolean
          created_at?: string
          entry_group_id?: number | null
          id?: number
          mastery_level_max?: number | null
          mount_scope?: string | null
          note?: string | null
          points?: number | null
          points_basis_id?: number | null
          position?: number
          profile_reference_only?: boolean
          requires_rider?: boolean
          squadron_max?: number | null
          transport_scope?: string | null
          unit_category_id?: number
          unit_id?: number
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "army_list_entries_affiliation_id_fkey"
            columns: ["affiliation_id"]
            isOneToOne: false
            referencedRelation: "affiliations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "army_list_entries_entry_group_id_fkey"
            columns: ["entry_group_id"]
            isOneToOne: false
            referencedRelation: "army_list_entry_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "army_list_entries_points_basis_id_fkey"
            columns: ["points_basis_id"]
            isOneToOne: false
            referencedRelation: "points_bases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "army_list_entries_unit_category_id_fkey"
            columns: ["unit_category_id"]
            isOneToOne: false
            referencedRelation: "unit_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "army_list_entries_unit_id_fkey"
            columns: ["unit_id"]
            isOneToOne: false
            referencedRelation: "units"
            referencedColumns: ["id"]
          },
        ]
      }
      army_list_entry_groups: {
        Row: {
          army_list_id: number
          created_at: string
          id: number
          name: string
          position: number
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          army_list_id: number
          created_at?: string
          id?: number
          name: string
          position: number
          updated_at?: string | null
        }
        Update: {
          army_list_id?: number
          created_at?: string
          id?: number
          name?: string
          position?: number
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "army_list_entry_groups_army_list_id_fkey"
            columns: ["army_list_id"]
            isOneToOne: false
            referencedRelation: "army_lists"
            referencedColumns: ["id"]
          },
        ]
      }
      army_list_entry_options: {
        Row: {
          alternative: number
          applies_to: string
          armour_id: number | null
          army_list_entry_id: number
          created_at: string
          granted_unit_id: number | null
          id: number
          models_max: number | null
          note: string | null
          optional: boolean
          points: number | null
          points_basis_id: number | null
          points_percent: number | null
          position: number
          quantity: number
          replaces_armour_id: number | null
          replaces_weapon_id: number | null
          restriction: string | null
          to_unit_profile_id: number | null
          unit_option_id: number | null
          unit_profile_id: number | null
          updated_at: string | null
          wargear_card_id: number | null
          wargear_category_id: number | null
          weapon_id: number | null
        }
        ComputedFields: never
        Insert: {
          alternative?: number
          applies_to?: string
          armour_id?: number | null
          army_list_entry_id: number
          created_at?: string
          granted_unit_id?: number | null
          id?: number
          models_max?: number | null
          note?: string | null
          optional?: boolean
          points?: number | null
          points_basis_id?: number | null
          points_percent?: number | null
          position: number
          quantity?: number
          replaces_armour_id?: number | null
          replaces_weapon_id?: number | null
          restriction?: string | null
          to_unit_profile_id?: number | null
          unit_option_id?: number | null
          unit_profile_id?: number | null
          updated_at?: string | null
          wargear_card_id?: number | null
          wargear_category_id?: number | null
          weapon_id?: number | null
        }
        Update: {
          alternative?: number
          applies_to?: string
          armour_id?: number | null
          army_list_entry_id?: number
          created_at?: string
          granted_unit_id?: number | null
          id?: number
          models_max?: number | null
          note?: string | null
          optional?: boolean
          points?: number | null
          points_basis_id?: number | null
          points_percent?: number | null
          position?: number
          quantity?: number
          replaces_armour_id?: number | null
          replaces_weapon_id?: number | null
          restriction?: string | null
          to_unit_profile_id?: number | null
          unit_option_id?: number | null
          unit_profile_id?: number | null
          updated_at?: string | null
          wargear_card_id?: number | null
          wargear_category_id?: number | null
          weapon_id?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "army_list_entry_options_armour_id_fkey"
            columns: ["armour_id"]
            isOneToOne: false
            referencedRelation: "armour"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "army_list_entry_options_army_list_entry_id_fkey"
            columns: ["army_list_entry_id"]
            isOneToOne: false
            referencedRelation: "army_list_entries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "army_list_entry_options_granted_unit_id_fkey"
            columns: ["granted_unit_id"]
            isOneToOne: false
            referencedRelation: "units"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "army_list_entry_options_points_basis_id_fkey"
            columns: ["points_basis_id"]
            isOneToOne: false
            referencedRelation: "points_bases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "army_list_entry_options_replaces_armour_id_fkey"
            columns: ["replaces_armour_id"]
            isOneToOne: false
            referencedRelation: "armour"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "army_list_entry_options_replaces_weapon_id_fkey"
            columns: ["replaces_weapon_id"]
            isOneToOne: false
            referencedRelation: "weapons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "army_list_entry_options_to_unit_profile_id_fkey"
            columns: ["to_unit_profile_id"]
            isOneToOne: false
            referencedRelation: "unit_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "army_list_entry_options_unit_option_id_fkey"
            columns: ["unit_option_id"]
            isOneToOne: false
            referencedRelation: "unit_options"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "army_list_entry_options_unit_profile_id_fkey"
            columns: ["unit_profile_id"]
            isOneToOne: false
            referencedRelation: "unit_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "army_list_entry_options_wargear_card_id_fkey"
            columns: ["wargear_card_id"]
            isOneToOne: false
            referencedRelation: "wargear_cards"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "army_list_entry_options_wargear_category_id_fkey"
            columns: ["wargear_category_id"]
            isOneToOne: false
            referencedRelation: "wargear_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "army_list_entry_options_weapon_id_fkey"
            columns: ["weapon_id"]
            isOneToOne: false
            referencedRelation: "weapons"
            referencedColumns: ["id"]
          },
        ]
      }
      army_list_requirements: {
        Row: {
          ally_id: number | null
          army_list_id: number
          count: number | null
          created_at: string
          entry_id: number | null
          entry_option_id: number | null
          id: number
          kind: string
          label: string | null
          mode: string | null
          note: string | null
          position: number
          set_id: number | null
          subject_profile_id: number | null
          target_ally_id: number | null
          target_category_id: number | null
          target_datafax_weapon_id: number | null
          target_entry_id: number | null
          target_entry_option_id: number | null
          target_profile_id: number | null
          target_set_id: number | null
          target_unit_id: number | null
          target_unit_option_id: number | null
          target_wargear_item_id: number | null
          under_variant: boolean | null
          unit_category_id: number | null
          unit_option_id: number | null
          updated_at: string | null
          variant_id: number | null
          wargear_item_id: number | null
        }
        ComputedFields: never
        Insert: {
          ally_id?: number | null
          army_list_id: number
          count?: number | null
          created_at?: string
          entry_id?: number | null
          entry_option_id?: number | null
          id?: number
          kind: string
          label?: string | null
          mode?: string | null
          note?: string | null
          position?: number
          set_id?: number | null
          subject_profile_id?: number | null
          target_ally_id?: number | null
          target_category_id?: number | null
          target_datafax_weapon_id?: number | null
          target_entry_id?: number | null
          target_entry_option_id?: number | null
          target_profile_id?: number | null
          target_set_id?: number | null
          target_unit_id?: number | null
          target_unit_option_id?: number | null
          target_wargear_item_id?: number | null
          under_variant?: boolean | null
          unit_category_id?: number | null
          unit_option_id?: number | null
          updated_at?: string | null
          variant_id?: number | null
          wargear_item_id?: number | null
        }
        Update: {
          ally_id?: number | null
          army_list_id?: number
          count?: number | null
          created_at?: string
          entry_id?: number | null
          entry_option_id?: number | null
          id?: number
          kind?: string
          label?: string | null
          mode?: string | null
          note?: string | null
          position?: number
          set_id?: number | null
          subject_profile_id?: number | null
          target_ally_id?: number | null
          target_category_id?: number | null
          target_datafax_weapon_id?: number | null
          target_entry_id?: number | null
          target_entry_option_id?: number | null
          target_profile_id?: number | null
          target_set_id?: number | null
          target_unit_id?: number | null
          target_unit_option_id?: number | null
          target_wargear_item_id?: number | null
          under_variant?: boolean | null
          unit_category_id?: number | null
          unit_option_id?: number | null
          updated_at?: string | null
          variant_id?: number | null
          wargear_item_id?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "army_list_requirements_ally_id_fkey"
            columns: ["ally_id"]
            isOneToOne: false
            referencedRelation: "army_list_allies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "army_list_requirements_army_list_id_fkey"
            columns: ["army_list_id"]
            isOneToOne: false
            referencedRelation: "army_lists"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "army_list_requirements_entry_id_fkey"
            columns: ["entry_id"]
            isOneToOne: false
            referencedRelation: "army_list_entries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "army_list_requirements_entry_option_id_fkey"
            columns: ["entry_option_id"]
            isOneToOne: false
            referencedRelation: "army_list_entry_options"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "army_list_requirements_set_id_fkey"
            columns: ["set_id"]
            isOneToOne: false
            referencedRelation: "army_list_allowance_sets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "army_list_requirements_subject_profile_id_fkey"
            columns: ["subject_profile_id"]
            isOneToOne: false
            referencedRelation: "unit_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "army_list_requirements_target_ally_id_fkey"
            columns: ["target_ally_id"]
            isOneToOne: false
            referencedRelation: "army_list_allies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "army_list_requirements_target_category_id_fkey"
            columns: ["target_category_id"]
            isOneToOne: false
            referencedRelation: "unit_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "army_list_requirements_target_datafax_weapon_id_fkey"
            columns: ["target_datafax_weapon_id"]
            isOneToOne: false
            referencedRelation: "datafax_weapons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "army_list_requirements_target_entry_id_fkey"
            columns: ["target_entry_id"]
            isOneToOne: false
            referencedRelation: "army_list_entries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "army_list_requirements_target_entry_option_id_fkey"
            columns: ["target_entry_option_id"]
            isOneToOne: false
            referencedRelation: "army_list_entry_options"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "army_list_requirements_target_profile_id_fkey"
            columns: ["target_profile_id"]
            isOneToOne: false
            referencedRelation: "unit_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "army_list_requirements_target_set_id_fkey"
            columns: ["target_set_id"]
            isOneToOne: false
            referencedRelation: "army_list_allowance_sets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "army_list_requirements_target_unit_id_fkey"
            columns: ["target_unit_id"]
            isOneToOne: false
            referencedRelation: "units"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "army_list_requirements_target_unit_option_id_fkey"
            columns: ["target_unit_option_id"]
            isOneToOne: false
            referencedRelation: "unit_options"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "army_list_requirements_target_wargear_item_id_fkey"
            columns: ["target_wargear_item_id"]
            isOneToOne: false
            referencedRelation: "wargear_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "army_list_requirements_unit_category_id_fkey"
            columns: ["unit_category_id"]
            isOneToOne: false
            referencedRelation: "unit_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "army_list_requirements_unit_option_id_fkey"
            columns: ["unit_option_id"]
            isOneToOne: false
            referencedRelation: "unit_options"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "army_list_requirements_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "army_list_requirements"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "army_list_requirements_wargear_item_id_fkey"
            columns: ["wargear_item_id"]
            isOneToOne: false
            referencedRelation: "wargear_items"
            referencedColumns: ["id"]
          },
        ]
      }
      army_lists: {
        Row: {
          ally_only: boolean
          created_at: string
          description: string | null
          faction_id: number
          id: number
          name: string
          published_month: number | null
          published_year: number | null
          slug: string
          source: string | null
          strict_ready: boolean
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          ally_only?: boolean
          created_at?: string
          description?: string | null
          faction_id: number
          id?: number
          name: string
          published_month?: number | null
          published_year?: number | null
          slug: string
          source?: string | null
          strict_ready?: boolean
          updated_at?: string | null
        }
        Update: {
          ally_only?: boolean
          created_at?: string
          description?: string | null
          faction_id?: number
          id?: number
          name?: string
          published_month?: number | null
          published_year?: number | null
          slug?: string
          source?: string | null
          strict_ready?: boolean
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "army_lists_faction_id_fkey"
            columns: ["faction_id"]
            isOneToOne: false
            referencedRelation: "factions"
            referencedColumns: ["id"]
          },
        ]
      }
      availabilities: {
        Row: {
          created_at: string
          id: number
          name: string
          position: number
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: never
          name: string
          position: number
          updated_at?: string | null
        }
        Update: {
          created_at?: string
          id?: never
          name?: string
          position?: number
          updated_at?: string | null
        }
        Relationships: []
      }
      catalogue_redirects: {
        Row: {
          created_at: string
          id: number
          new_id: number | null
          old_id: number
          reason: string
          table_name: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: number
          new_id?: number | null
          old_id: number
          reason: string
          table_name: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string
          id?: number
          new_id?: number | null
          old_id?: number
          reason?: string
          table_name?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      damage_chart_results: {
        Row: {
          created_at: string
          damage_chart_id: number
          effect: string
          id: number
          position: number
          roll_max: number
          roll_min: number
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          damage_chart_id: number
          effect: string
          id?: number
          position: number
          roll_max: number
          roll_min: number
          updated_at?: string | null
        }
        Update: {
          created_at?: string
          damage_chart_id?: number
          effect?: string
          id?: number
          position?: number
          roll_max?: number
          roll_min?: number
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "damage_chart_results_damage_chart_id_fkey"
            columns: ["damage_chart_id"]
            isOneToOne: false
            referencedRelation: "damage_charts"
            referencedColumns: ["id"]
          },
        ]
      }
      damage_charts: {
        Row: {
          created_at: string
          datafax_id: number
          dice: string
          id: number
          name: string
          note: string | null
          position: number
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          datafax_id: number
          dice?: string
          id?: number
          name: string
          note?: string | null
          position: number
          updated_at?: string | null
        }
        Update: {
          created_at?: string
          datafax_id?: number
          dice?: string
          id?: number
          name?: string
          note?: string | null
          position?: number
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "damage_charts_datafax_id_fkey"
            columns: ["datafax_id"]
            isOneToOne: false
            referencedRelation: "datafaxes"
            referencedColumns: ["id"]
          },
        ]
      }
      datafax_annotations: {
        Row: {
          created_at: string
          datafax_id: number
          field: string
          id: number
          note: string
          position: number
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          datafax_id: number
          field: string
          id?: number
          note: string
          position?: number
          updated_at?: string | null
        }
        Update: {
          created_at?: string
          datafax_id?: number
          field?: string
          id?: number
          note?: string
          position?: number
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "datafax_annotations_datafax_id_fkey"
            columns: ["datafax_id"]
            isOneToOne: false
            referencedRelation: "datafaxes"
            referencedColumns: ["id"]
          },
        ]
      }
      datafax_images: {
        Row: {
          datafax_id: number
          image_id: number
          position: number
        }
        ComputedFields: never
        Insert: {
          datafax_id: number
          image_id: number
          position?: number
        }
        Update: {
          datafax_id?: number
          image_id?: number
          position?: number
        }
        Relationships: [
          {
            foreignKeyName: "datafax_images_datafax_id_fkey"
            columns: ["datafax_id"]
            isOneToOne: false
            referencedRelation: "datafaxes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "datafax_images_image_id_fkey"
            columns: ["image_id"]
            isOneToOne: false
            referencedRelation: "images"
            referencedColumns: ["id"]
          },
        ]
      }
      datafax_locations: {
        Row: {
          armour_front: number | null
          armour_side_rear: number | null
          created_at: string
          damage_anchor: string | null
          damage_chart_id: number | null
          datafax_id: number
          datafax_weapon_id: number | null
          id: number
          name: string
          note: string | null
          position: number
          roll_max: number
          roll_min: number
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          armour_front?: number | null
          armour_side_rear?: number | null
          created_at?: string
          damage_anchor?: string | null
          damage_chart_id?: number | null
          datafax_id: number
          datafax_weapon_id?: number | null
          id?: number
          name: string
          note?: string | null
          position: number
          roll_max: number
          roll_min: number
          updated_at?: string | null
        }
        Update: {
          armour_front?: number | null
          armour_side_rear?: number | null
          created_at?: string
          damage_anchor?: string | null
          damage_chart_id?: number | null
          datafax_id?: number
          datafax_weapon_id?: number | null
          id?: number
          name?: string
          note?: string | null
          position?: number
          roll_max?: number
          roll_min?: number
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "datafax_locations_damage_chart_id_fkey"
            columns: ["damage_chart_id"]
            isOneToOne: false
            referencedRelation: "damage_charts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "datafax_locations_datafax_id_fkey"
            columns: ["datafax_id"]
            isOneToOne: false
            referencedRelation: "datafaxes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "datafax_locations_datafax_weapon_id_fkey"
            columns: ["datafax_weapon_id"]
            isOneToOne: false
            referencedRelation: "datafax_weapons"
            referencedColumns: ["id"]
          },
        ]
      }
      datafax_weapon_ammunition: {
        Row: {
          datafax_weapon_id: number
          id: number
          points: number | null
          position: number
          weapon_profile_id: number
        }
        ComputedFields: never
        Insert: {
          datafax_weapon_id: number
          id?: number
          points?: number | null
          position?: number
          weapon_profile_id: number
        }
        Update: {
          datafax_weapon_id?: number
          id?: number
          points?: number | null
          position?: number
          weapon_profile_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "datafax_weapon_ammunition_datafax_weapon_id_fkey"
            columns: ["datafax_weapon_id"]
            isOneToOne: false
            referencedRelation: "datafax_weapons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "datafax_weapon_ammunition_weapon_profile_id_fkey"
            columns: ["weapon_profile_id"]
            isOneToOne: false
            referencedRelation: "weapon_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      datafax_weapons: {
        Row: {
          add_points: number | null
          alternative: number
          alternative_max: number | null
          arc_note: string | null
          built_in_of: number | null
          created_at: string
          datafax_id: number
          firing_arc_degrees: number | null
          grant_mode: string | null
          id: number
          linked_group: number | null
          mount: string | null
          name_as_printed: string | null
          optional: boolean
          per_models: number | null
          points: number | null
          position: number
          quantity: number
          replaces_datafax_weapon_id: number | null
          targeter: boolean
          updated_at: string | null
          weapon_id: number
        }
        ComputedFields: never
        Insert: {
          add_points?: number | null
          alternative?: number
          alternative_max?: number | null
          arc_note?: string | null
          built_in_of?: number | null
          created_at?: string
          datafax_id: number
          firing_arc_degrees?: number | null
          grant_mode?: string | null
          id?: number
          linked_group?: number | null
          mount?: string | null
          name_as_printed?: string | null
          optional?: boolean
          per_models?: number | null
          points?: number | null
          position: number
          quantity?: number
          replaces_datafax_weapon_id?: number | null
          targeter?: boolean
          updated_at?: string | null
          weapon_id: number
        }
        Update: {
          add_points?: number | null
          alternative?: number
          alternative_max?: number | null
          arc_note?: string | null
          built_in_of?: number | null
          created_at?: string
          datafax_id?: number
          firing_arc_degrees?: number | null
          grant_mode?: string | null
          id?: number
          linked_group?: number | null
          mount?: string | null
          name_as_printed?: string | null
          optional?: boolean
          per_models?: number | null
          points?: number | null
          position?: number
          quantity?: number
          replaces_datafax_weapon_id?: number | null
          targeter?: boolean
          updated_at?: string | null
          weapon_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "datafax_weapons_built_in_of_fkey"
            columns: ["built_in_of"]
            isOneToOne: false
            referencedRelation: "datafax_weapons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "datafax_weapons_datafax_id_fkey"
            columns: ["datafax_id"]
            isOneToOne: false
            referencedRelation: "datafaxes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "datafax_weapons_replaces_datafax_weapon_id_fkey"
            columns: ["replaces_datafax_weapon_id"]
            isOneToOne: false
            referencedRelation: "datafax_weapons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "datafax_weapons_weapon_id_fkey"
            columns: ["weapon_id"]
            isOneToOne: false
            referencedRelation: "weapons"
            referencedColumns: ["id"]
          },
        ]
      }
      datafaxes: {
        Row: {
          capacity_inside: number | null
          capacity_roof: number | null
          created_at: string
          crew: number | null
          crew_detail: string | null
          deployment: string | null
          id: number
          large_target: boolean | null
          location_dice: string
          motive_type_id: number | null
          note: string | null
          open_topped: boolean | null
          origin: string
          points: number | null
          ram_damage: string | null
          ram_save_modifier: number | null
          ram_strength: number | null
          speed_combat: number | null
          speed_fast: number | null
          speed_slow: number | null
          transport_capacity: number | null
          transport_detail: string | null
          unit_id: number
          updated_at: string | null
          vehicle_card_availability_id: number | null
        }
        ComputedFields: never
        Insert: {
          capacity_inside?: number | null
          capacity_roof?: number | null
          created_at?: string
          crew?: number | null
          crew_detail?: string | null
          deployment?: string | null
          id?: number
          large_target?: boolean | null
          location_dice?: string
          motive_type_id?: number | null
          note?: string | null
          open_topped?: boolean | null
          origin: string
          points?: number | null
          ram_damage?: string | null
          ram_save_modifier?: number | null
          ram_strength?: number | null
          speed_combat?: number | null
          speed_fast?: number | null
          speed_slow?: number | null
          transport_capacity?: number | null
          transport_detail?: string | null
          unit_id: number
          updated_at?: string | null
          vehicle_card_availability_id?: number | null
        }
        Update: {
          capacity_inside?: number | null
          capacity_roof?: number | null
          created_at?: string
          crew?: number | null
          crew_detail?: string | null
          deployment?: string | null
          id?: number
          large_target?: boolean | null
          location_dice?: string
          motive_type_id?: number | null
          note?: string | null
          open_topped?: boolean | null
          origin?: string
          points?: number | null
          ram_damage?: string | null
          ram_save_modifier?: number | null
          ram_strength?: number | null
          speed_combat?: number | null
          speed_fast?: number | null
          speed_slow?: number | null
          transport_capacity?: number | null
          transport_detail?: string | null
          unit_id?: number
          updated_at?: string | null
          vehicle_card_availability_id?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "datafaxes_motive_type_id_fkey"
            columns: ["motive_type_id"]
            isOneToOne: false
            referencedRelation: "motive_types"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "datafaxes_unit_id_fkey"
            columns: ["unit_id"]
            isOneToOne: true
            referencedRelation: "units"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "datafaxes_vehicle_card_availability_id_fkey"
            columns: ["vehicle_card_availability_id"]
            isOneToOne: false
            referencedRelation: "availabilities"
            referencedColumns: ["id"]
          },
        ]
      }
      equipment_weapons: {
        Row: {
          army_list_id: number
          category: string
          note: string | null
          points: number
          weapon_id: number
        }
        ComputedFields: never
        Insert: {
          army_list_id: number
          category: string
          note?: string | null
          points: number
          weapon_id: number
        }
        Update: {
          army_list_id?: number
          category?: string
          note?: string | null
          points?: number
          weapon_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "equipment_weapons_army_list_id_fkey"
            columns: ["army_list_id"]
            isOneToOne: false
            referencedRelation: "army_lists"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "equipment_weapons_weapon_id_fkey"
            columns: ["weapon_id"]
            isOneToOne: false
            referencedRelation: "weapons"
            referencedColumns: ["id"]
          },
        ]
      }
      faction_images: {
        Row: {
          faction_id: number
          image_id: number
        }
        ComputedFields: never
        Insert: {
          faction_id: number
          image_id: number
        }
        Update: {
          faction_id?: number
          image_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "faction_images_faction_id_fkey"
            columns: ["faction_id"]
            isOneToOne: false
            referencedRelation: "factions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "faction_images_image_id_fkey"
            columns: ["image_id"]
            isOneToOne: false
            referencedRelation: "images"
            referencedColumns: ["id"]
          },
        ]
      }
      factions: {
        Row: {
          created_at: string
          description: string
          id: number
          name: string
          parent_faction_id: number | null
          slug: string
          strategy_rating: number | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description: string
          id?: number
          name: string
          parent_faction_id?: number | null
          slug: string
          strategy_rating?: number | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string
          description?: string
          id?: number
          name?: string
          parent_faction_id?: number | null
          slug?: string
          strategy_rating?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "factions_parent_faction_id_fkey"
            columns: ["parent_faction_id"]
            isOneToOne: false
            referencedRelation: "factions"
            referencedColumns: ["id"]
          },
        ]
      }
      hero_images: {
        Row: {
          image_id: number
          position: number
          slug: string
        }
        ComputedFields: never
        Insert: {
          image_id: number
          position?: number
          slug: string
        }
        Update: {
          image_id?: number
          position?: number
          slug?: string
        }
        Relationships: [
          {
            foreignKeyName: "hero_images_image_id_fkey"
            columns: ["image_id"]
            isOneToOne: false
            referencedRelation: "images"
            referencedColumns: ["id"]
          },
        ]
      }
      image_galleries: {
        Row: {
          image_id: number
          name: string
          position: number
        }
        ComputedFields: never
        Insert: {
          image_id: number
          name: string
          position?: number
        }
        Update: {
          image_id?: number
          name?: string
          position?: number
        }
        Relationships: [
          {
            foreignKeyName: "image_galleries_image_id_fkey"
            columns: ["image_id"]
            isOneToOne: false
            referencedRelation: "images"
            referencedColumns: ["id"]
          },
        ]
      }
      images: {
        Row: {
          artist: string | null
          created_at: string
          file_name: string
          height: number | null
          id: number
          title: string
          updated_at: string | null
          width: number | null
        }
        ComputedFields: never
        Insert: {
          artist?: string | null
          created_at?: string
          file_name: string
          height?: number | null
          id?: number
          title: string
          updated_at?: string | null
          width?: number | null
        }
        Update: {
          artist?: string | null
          created_at?: string
          file_name?: string
          height?: number | null
          id?: number
          title?: string
          updated_at?: string | null
          width?: number | null
        }
        Relationships: []
      }
      mission_cards: {
        Row: {
          created_at: string
          description: string | null
          id: number
          name: string
          origin: string
          primary_objective: string
          secondary_objective: string | null
          special_rules: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: number
          name: string
          origin: string
          primary_objective: string
          secondary_objective?: string | null
          special_rules?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: number
          name?: string
          origin?: string
          primary_objective?: string
          secondary_objective?: string | null
          special_rules?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      motive_types: {
        Row: {
          created_at: string
          id: number
          name: string
          position: number
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: number
          name: string
          position: number
          updated_at?: string | null
        }
        Update: {
          created_at?: string
          id?: number
          name?: string
          position?: number
          updated_at?: string | null
        }
        Relationships: []
      }
      points_bases: {
        Row: {
          created_at: string
          id: number
          name: string
          position: number
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: number
          name: string
          position: number
          updated_at?: string | null
        }
        Update: {
          created_at?: string
          id?: number
          name?: string
          position?: number
          updated_at?: string | null
        }
        Relationships: []
      }
      psychic_power_cards: {
        Row: {
          created_at: string
          deck: Database["public"]["Enums"]["psychic_power_decks"]
          description: string
          force: string
          id: number
          name: string
          note: string | null
          origin: string | null
          range: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          deck: Database["public"]["Enums"]["psychic_power_decks"]
          description: string
          force: string
          id?: number
          name: string
          note?: string | null
          origin?: string | null
          range?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string
          deck?: Database["public"]["Enums"]["psychic_power_decks"]
          description?: string
          force?: string
          id?: number
          name?: string
          note?: string | null
          origin?: string | null
          range?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      rule_categories: {
        Row: {
          created_at: string
          faction_id: number | null
          id: number
          name: string
          position: number
          section_id: number
          slug: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          faction_id?: number | null
          id?: number
          name: string
          position: number
          section_id: number
          slug: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string
          faction_id?: number | null
          id?: number
          name?: string
          position?: number
          section_id?: number
          slug?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "rule_categories_faction_id_fkey"
            columns: ["faction_id"]
            isOneToOne: false
            referencedRelation: "factions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rule_categories_section_id_fkey"
            columns: ["section_id"]
            isOneToOne: false
            referencedRelation: "rule_sections"
            referencedColumns: ["id"]
          },
        ]
      }
      rule_category_images: {
        Row: {
          image_id: number
          rule_category_id: number
        }
        ComputedFields: never
        Insert: {
          image_id: number
          rule_category_id: number
        }
        Update: {
          image_id?: number
          rule_category_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "rule_category_images_image_id_fkey"
            columns: ["image_id"]
            isOneToOne: false
            referencedRelation: "images"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rule_category_images_rule_category_id_fkey"
            columns: ["rule_category_id"]
            isOneToOne: false
            referencedRelation: "rule_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      rule_sections: {
        Row: {
          created_at: string
          id: number
          name: string
          numbered: boolean
          position: number
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: never
          name: string
          numbered?: boolean
          position: number
          updated_at?: string | null
        }
        Update: {
          created_at?: string
          id?: never
          name?: string
          numbered?: boolean
          position?: number
          updated_at?: string | null
        }
        Relationships: []
      }
      rules: {
        Row: {
          category_id: number
          created_at: string
          faction_id: number | null
          id: number
          name: string
          position: number
          rule: string
          source: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          category_id: number
          created_at?: string
          faction_id?: number | null
          id?: number
          name: string
          position: number
          rule: string
          source?: string | null
          updated_at?: string | null
        }
        Update: {
          category_id?: number
          created_at?: string
          faction_id?: number | null
          id?: number
          name?: string
          position?: number
          rule?: string
          source?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "rules_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "rule_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rules_faction_id_fkey"
            columns: ["faction_id"]
            isOneToOne: false
            referencedRelation: "factions"
            referencedColumns: ["id"]
          },
        ]
      }
      saved_list_choices: {
        Row: {
          alternative: number | null
          created_at: string
          datafax_location_id: number | null
          datafax_weapon_ammunition_id: number | null
          datafax_weapon_id: number | null
          fitted: string | null
          fitted_count: number | null
          half: string | null
          holder: string | null
          holders: number | null
          id: string
          kind: string
          levels: number | null
          models: number | null
          parent_id: string | null
          snapshot: NonNullable<Json>
          unit_id: string
          unit_option_id: number | null
          unit_profile_id: number | null
          unit_profile_weapon_id: number | null
          updated_at: string | null
          vehicle_card_id: number | null
          vehicles: number | null
          via_unit_option_id: number | null
          wargear_card_id: number | null
          wargear_item_id: number | null
          weapons: number | null
        }
        ComputedFields: never
        Insert: {
          alternative?: number | null
          created_at?: string
          datafax_location_id?: number | null
          datafax_weapon_ammunition_id?: number | null
          datafax_weapon_id?: number | null
          fitted?: string | null
          fitted_count?: number | null
          half?: string | null
          holder?: string | null
          holders?: number | null
          id?: string
          kind: string
          levels?: number | null
          models?: number | null
          parent_id?: string | null
          snapshot: NonNullable<Json>
          unit_id: string
          unit_option_id?: number | null
          unit_profile_id?: number | null
          unit_profile_weapon_id?: number | null
          updated_at?: string | null
          vehicle_card_id?: number | null
          vehicles?: number | null
          via_unit_option_id?: number | null
          wargear_card_id?: number | null
          wargear_item_id?: number | null
          weapons?: number | null
        }
        Update: {
          alternative?: number | null
          created_at?: string
          datafax_location_id?: number | null
          datafax_weapon_ammunition_id?: number | null
          datafax_weapon_id?: number | null
          fitted?: string | null
          fitted_count?: number | null
          half?: string | null
          holder?: string | null
          holders?: number | null
          id?: string
          kind?: string
          levels?: number | null
          models?: number | null
          parent_id?: string | null
          snapshot?: NonNullable<Json>
          unit_id?: string
          unit_option_id?: number | null
          unit_profile_id?: number | null
          unit_profile_weapon_id?: number | null
          updated_at?: string | null
          vehicle_card_id?: number | null
          vehicles?: number | null
          via_unit_option_id?: number | null
          wargear_card_id?: number | null
          wargear_item_id?: number | null
          weapons?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "saved_list_choices_parent_id_fkey"
            columns: ["parent_id", "unit_id"]
            isOneToOne: false
            referencedRelation: "saved_list_choices"
            referencedColumns: ["id", "unit_id"]
          },
          {
            foreignKeyName: "saved_list_choices_unit_id_fkey"
            columns: ["unit_id"]
            isOneToOne: false
            referencedRelation: "saved_list_units"
            referencedColumns: ["id"]
          },
        ]
      }
      saved_list_units: {
        Row: {
          affiliation_id: number | null
          ally_id: number | null
          army_list_entry_id: number
          army_list_id: number
          attach_half: string | null
          attach_mode: string | null
          attached_to: string | null
          created_at: string
          given_name: string | null
          grade_profile_id: number | null
          id: string
          list_id: string
          mount_for: string | null
          position: number
          snapshot: NonNullable<Json>
          split: boolean
          squadron: number | null
          transport_for: string | null
          updated_at: string | null
          vehicles: number | null
        }
        ComputedFields: never
        Insert: {
          affiliation_id?: number | null
          ally_id?: number | null
          army_list_entry_id: number
          army_list_id: number
          attach_half?: string | null
          attach_mode?: string | null
          attached_to?: string | null
          created_at?: string
          given_name?: string | null
          grade_profile_id?: number | null
          id?: string
          list_id: string
          mount_for?: string | null
          position: number
          snapshot: NonNullable<Json>
          split?: boolean
          squadron?: number | null
          transport_for?: string | null
          updated_at?: string | null
          vehicles?: number | null
        }
        Update: {
          affiliation_id?: number | null
          ally_id?: number | null
          army_list_entry_id?: number
          army_list_id?: number
          attach_half?: string | null
          attach_mode?: string | null
          attached_to?: string | null
          created_at?: string
          given_name?: string | null
          grade_profile_id?: number | null
          id?: string
          list_id?: string
          mount_for?: string | null
          position?: number
          snapshot?: NonNullable<Json>
          split?: boolean
          squadron?: number | null
          transport_for?: string | null
          updated_at?: string | null
          vehicles?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "saved_list_units_attached_to_fkey"
            columns: ["attached_to", "list_id"]
            isOneToOne: false
            referencedRelation: "saved_list_units"
            referencedColumns: ["id", "list_id"]
          },
          {
            foreignKeyName: "saved_list_units_list_id_fkey"
            columns: ["list_id"]
            isOneToOne: false
            referencedRelation: "saved_lists"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "saved_list_units_mount_for_fkey"
            columns: ["mount_for", "list_id"]
            isOneToOne: false
            referencedRelation: "saved_list_units"
            referencedColumns: ["id", "list_id"]
          },
          {
            foreignKeyName: "saved_list_units_transport_for_fkey"
            columns: ["transport_for", "list_id"]
            isOneToOne: false
            referencedRelation: "saved_list_units"
            referencedColumns: ["id", "list_id"]
          },
        ]
      }
      saved_lists: {
        Row: {
          army_list_id: number
          breach_count: number | null
          commander_unit_id: string | null
          created_at: string
          evaluated_at: string | null
          evaluated_total: number | null
          id: string
          include_citadel_journal: boolean
          include_white_dwarf: boolean
          mode: string
          name: string
          owner_id: string
          points_limit: number
          share_token: string | null
          updated_at: string | null
          variant_id: number | null
          warnings_muted: boolean
        }
        ComputedFields: never
        Insert: {
          army_list_id: number
          breach_count?: number | null
          commander_unit_id?: string | null
          created_at?: string
          evaluated_at?: string | null
          evaluated_total?: number | null
          id?: string
          include_citadel_journal?: boolean
          include_white_dwarf?: boolean
          mode: string
          name: string
          owner_id?: string
          points_limit: number
          share_token?: string | null
          updated_at?: string | null
          variant_id?: number | null
          warnings_muted?: boolean
        }
        Update: {
          army_list_id?: number
          breach_count?: number | null
          commander_unit_id?: string | null
          created_at?: string
          evaluated_at?: string | null
          evaluated_total?: number | null
          id?: string
          include_citadel_journal?: boolean
          include_white_dwarf?: boolean
          mode?: string
          name?: string
          owner_id?: string
          points_limit?: number
          share_token?: string | null
          updated_at?: string | null
          variant_id?: number | null
          warnings_muted?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "saved_lists_commander_unit_id_fkey"
            columns: ["commander_unit_id", "id"]
            isOneToOne: false
            referencedRelation: "saved_list_units"
            referencedColumns: ["id", "list_id"]
          },
        ]
      }
      special_warp_cards: {
        Row: {
          created_at: string
          description: string
          id: number
          name: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description: string
          id?: number
          name: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string
          description?: string
          id?: number
          name?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      strategy_cards: {
        Row: {
          created_at: string
          description: string
          id: number
          name: string
          origin: string
          position: number | null
          restriction: string | null
          restriction_link: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description: string
          id?: number
          name: string
          origin: string
          position?: number | null
          restriction?: string | null
          restriction_link?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string
          description?: string
          id?: number
          name?: string
          origin?: string
          position?: number | null
          restriction?: string | null
          restriction_link?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      unit_categories: {
        Row: {
          army_list_id: number
          category: string
          created_at: string
          id: number
          max_percent: number | null
          min_percent: number | null
          note: string | null
          position: number
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          army_list_id: number
          category: string
          created_at?: string
          id?: number
          max_percent?: number | null
          min_percent?: number | null
          note?: string | null
          position: number
          updated_at?: string | null
        }
        Update: {
          army_list_id?: number
          category?: string
          created_at?: string
          id?: number
          max_percent?: number | null
          min_percent?: number | null
          note?: string | null
          position?: number
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "unit_categories_army_list_id_fkey"
            columns: ["army_list_id"]
            isOneToOne: false
            referencedRelation: "army_lists"
            referencedColumns: ["id"]
          },
        ]
      }
      unit_option_categories: {
        Row: {
          position: number
          unit_option_id: number
          wargear_category_id: number
        }
        ComputedFields: never
        Insert: {
          position?: number
          unit_option_id: number
          wargear_category_id: number
        }
        Update: {
          position?: number
          unit_option_id?: number
          wargear_category_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "unit_option_categories_unit_option_id_fkey"
            columns: ["unit_option_id"]
            isOneToOne: false
            referencedRelation: "unit_options"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "unit_option_categories_wargear_category_id_fkey"
            columns: ["wargear_category_id"]
            isOneToOne: false
            referencedRelation: "wargear_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      unit_option_replaced_weapons: {
        Row: {
          position: number
          unit_option_id: number
          weapon_id: number
        }
        ComputedFields: never
        Insert: {
          position?: number
          unit_option_id: number
          weapon_id: number
        }
        Update: {
          position?: number
          unit_option_id?: number
          weapon_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "unit_option_replaced_weapons_unit_option_id_fkey"
            columns: ["unit_option_id"]
            isOneToOne: false
            referencedRelation: "unit_options"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "unit_option_replaced_weapons_weapon_id_fkey"
            columns: ["weapon_id"]
            isOneToOne: false
            referencedRelation: "weapons"
            referencedColumns: ["id"]
          },
        ]
      }
      unit_options: {
        Row: {
          affiliation_id: number | null
          alternative: number
          armour_id: number | null
          created_at: string
          grant_mode: string | null
          granted_unit_id: number | null
          id: number
          models_max: number | null
          models_min: number | null
          models_per: number | null
          name: string | null
          note: string | null
          option_group: string
          optional: boolean
          per_half: boolean
          position: number
          quantity: number | null
          replaces_armour_id: number | null
          replaces_weapon_id: number | null
          restriction: string | null
          to_unit_profile_id: number | null
          unit_id: number
          unit_profile_id: number | null
          updated_at: string | null
          vehicle_card_id: number | null
          wargear_card_id: number | null
          weapon_id: number | null
          whole_unit: boolean
        }
        ComputedFields: never
        Insert: {
          affiliation_id?: number | null
          alternative?: number
          armour_id?: number | null
          created_at?: string
          grant_mode?: string | null
          granted_unit_id?: number | null
          id?: number
          models_max?: number | null
          models_min?: number | null
          models_per?: number | null
          name?: string | null
          note?: string | null
          option_group: string
          optional?: boolean
          per_half?: boolean
          position: number
          quantity?: number | null
          replaces_armour_id?: number | null
          replaces_weapon_id?: number | null
          restriction?: string | null
          to_unit_profile_id?: number | null
          unit_id: number
          unit_profile_id?: number | null
          updated_at?: string | null
          vehicle_card_id?: number | null
          wargear_card_id?: number | null
          weapon_id?: number | null
          whole_unit?: boolean
        }
        Update: {
          affiliation_id?: number | null
          alternative?: number
          armour_id?: number | null
          created_at?: string
          grant_mode?: string | null
          granted_unit_id?: number | null
          id?: number
          models_max?: number | null
          models_min?: number | null
          models_per?: number | null
          name?: string | null
          note?: string | null
          option_group?: string
          optional?: boolean
          per_half?: boolean
          position?: number
          quantity?: number | null
          replaces_armour_id?: number | null
          replaces_weapon_id?: number | null
          restriction?: string | null
          to_unit_profile_id?: number | null
          unit_id?: number
          unit_profile_id?: number | null
          updated_at?: string | null
          vehicle_card_id?: number | null
          wargear_card_id?: number | null
          weapon_id?: number | null
          whole_unit?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "unit_options_affiliation_id_fkey"
            columns: ["affiliation_id"]
            isOneToOne: false
            referencedRelation: "affiliations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "unit_options_armour_id_fkey"
            columns: ["armour_id"]
            isOneToOne: false
            referencedRelation: "armour"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "unit_options_granted_unit_id_fkey"
            columns: ["granted_unit_id"]
            isOneToOne: false
            referencedRelation: "units"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "unit_options_replaces_armour_id_fkey"
            columns: ["replaces_armour_id"]
            isOneToOne: false
            referencedRelation: "armour"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "unit_options_replaces_weapon_id_fkey"
            columns: ["replaces_weapon_id"]
            isOneToOne: false
            referencedRelation: "weapons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "unit_options_to_unit_profile_id_fkey"
            columns: ["to_unit_profile_id"]
            isOneToOne: false
            referencedRelation: "unit_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "unit_options_unit_id_fkey"
            columns: ["unit_id"]
            isOneToOne: false
            referencedRelation: "units"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "unit_options_unit_profile_id_fkey"
            columns: ["unit_profile_id"]
            isOneToOne: false
            referencedRelation: "unit_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "unit_options_vehicle_card_id_fkey"
            columns: ["vehicle_card_id"]
            isOneToOne: false
            referencedRelation: "vehicle_cards"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "unit_options_wargear_card_id_fkey"
            columns: ["wargear_card_id"]
            isOneToOne: false
            referencedRelation: "wargear_cards"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "unit_options_weapon_id_fkey"
            columns: ["weapon_id"]
            isOneToOne: false
            referencedRelation: "weapons"
            referencedColumns: ["id"]
          },
        ]
      }
      unit_profile_armour: {
        Row: {
          alternative: number
          armour_id: number
          created_at: string
          position: number
          save_override: string | null
          unit_profile_id: number
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          alternative?: number
          armour_id: number
          created_at?: string
          position?: number
          save_override?: string | null
          unit_profile_id: number
          updated_at?: string | null
        }
        Update: {
          alternative?: number
          armour_id?: number
          created_at?: string
          position?: number
          save_override?: string | null
          unit_profile_id?: number
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "unit_profile_armour_armour_id_fkey"
            columns: ["armour_id"]
            isOneToOne: false
            referencedRelation: "armour"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "unit_profile_armour_unit_profile_id_fkey"
            columns: ["unit_profile_id"]
            isOneToOne: false
            referencedRelation: "unit_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      unit_profile_vehicle_cards: {
        Row: {
          created_at: string
          position: number
          unit_profile_id: number
          updated_at: string | null
          vehicle_card_id: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          position?: number
          unit_profile_id: number
          updated_at?: string | null
          vehicle_card_id: number
        }
        Update: {
          created_at?: string
          position?: number
          unit_profile_id?: number
          updated_at?: string | null
          vehicle_card_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "unit_profile_vehicle_cards_unit_profile_id_fkey"
            columns: ["unit_profile_id"]
            isOneToOne: false
            referencedRelation: "unit_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "unit_profile_vehicle_cards_vehicle_card_id_fkey"
            columns: ["vehicle_card_id"]
            isOneToOne: false
            referencedRelation: "vehicle_cards"
            referencedColumns: ["id"]
          },
        ]
      }
      unit_profile_wargear_cards: {
        Row: {
          counts_towards_limit: boolean
          created_at: string
          position: number
          unit_profile_id: number
          updated_at: string | null
          wargear_card_id: number
        }
        ComputedFields: never
        Insert: {
          counts_towards_limit?: boolean
          created_at?: string
          position?: number
          unit_profile_id: number
          updated_at?: string | null
          wargear_card_id: number
        }
        Update: {
          counts_towards_limit?: boolean
          created_at?: string
          position?: number
          unit_profile_id?: number
          updated_at?: string | null
          wargear_card_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "unit_profile_wargear_cards_unit_profile_id_fkey"
            columns: ["unit_profile_id"]
            isOneToOne: false
            referencedRelation: "unit_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "unit_profile_wargear_cards_wargear_card_id_fkey"
            columns: ["wargear_card_id"]
            isOneToOne: false
            referencedRelation: "wargear_cards"
            referencedColumns: ["id"]
          },
        ]
      }
      unit_profile_weapons: {
        Row: {
          alternative: number
          created_at: string
          id: number
          position: number
          quantity: number
          unit_profile_id: number
          updated_at: string | null
          weapon_id: number
        }
        ComputedFields: never
        Insert: {
          alternative?: number
          created_at?: string
          id?: number
          position?: number
          quantity?: number
          unit_profile_id: number
          updated_at?: string | null
          weapon_id: number
        }
        Update: {
          alternative?: number
          created_at?: string
          id?: number
          position?: number
          quantity?: number
          unit_profile_id?: number
          updated_at?: string | null
          weapon_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "unit_profile_weapons_unit_profile_id_fkey"
            columns: ["unit_profile_id"]
            isOneToOne: false
            referencedRelation: "unit_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "unit_profile_weapons_weapon_id_fkey"
            columns: ["weapon_id"]
            isOneToOne: false
            referencedRelation: "weapons"
            referencedColumns: ["id"]
          },
        ]
      }
      unit_profiles: {
        Row: {
          a: string | null
          alternative: number
          bs: string | null
          created_at: string
          default_alternative: number
          i: string | null
          id: number
          ld: string | null
          m: string | null
          mastery_level: number | null
          models_max: number | null
          models_min: number
          name: string
          points: number | null
          position: number
          s: string | null
          strategy_rating: number | null
          t: string | null
          unit_id: number
          updated_at: string | null
          w: string | null
          wargear_cards_max: number | null
          ws: string | null
        }
        ComputedFields: never
        Insert: {
          a?: string | null
          alternative?: number
          bs?: string | null
          created_at?: string
          default_alternative?: number
          i?: string | null
          id?: number
          ld?: string | null
          m?: string | null
          mastery_level?: number | null
          models_max?: number | null
          models_min: number
          name: string
          points?: number | null
          position: number
          s?: string | null
          strategy_rating?: number | null
          t?: string | null
          unit_id: number
          updated_at?: string | null
          w?: string | null
          wargear_cards_max?: number | null
          ws?: string | null
        }
        Update: {
          a?: string | null
          alternative?: number
          bs?: string | null
          created_at?: string
          default_alternative?: number
          i?: string | null
          id?: number
          ld?: string | null
          m?: string | null
          mastery_level?: number | null
          models_max?: number | null
          models_min?: number
          name?: string
          points?: number | null
          position?: number
          s?: string | null
          strategy_rating?: number | null
          t?: string | null
          unit_id?: number
          updated_at?: string | null
          w?: string | null
          wargear_cards_max?: number | null
          ws?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "unit_profiles_unit_id_fkey"
            columns: ["unit_id"]
            isOneToOne: false
            referencedRelation: "units"
            referencedColumns: ["id"]
          },
        ]
      }
      unit_special_rule_assignments: {
        Row: {
          army_list_entry_id: number | null
          id: number
          note: string | null
          position: number
          special_rule_id: number
          unit_id: number
          unit_profile_id: number | null
        }
        ComputedFields: never
        Insert: {
          army_list_entry_id?: number | null
          id?: number
          note?: string | null
          position?: number
          special_rule_id: number
          unit_id: number
          unit_profile_id?: number | null
        }
        Update: {
          army_list_entry_id?: number | null
          id?: number
          note?: string | null
          position?: number
          special_rule_id?: number
          unit_id?: number
          unit_profile_id?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "unit_special_rule_assignments_army_list_entry_id_fkey"
            columns: ["unit_id", "army_list_entry_id"]
            isOneToOne: false
            referencedRelation: "army_list_entries"
            referencedColumns: ["unit_id", "id"]
          },
          {
            foreignKeyName: "unit_special_rule_assignments_special_rule_id_fkey"
            columns: ["special_rule_id"]
            isOneToOne: false
            referencedRelation: "unit_special_rules"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "unit_special_rule_assignments_unit_id_fkey"
            columns: ["unit_id"]
            isOneToOne: false
            referencedRelation: "units"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "unit_special_rule_assignments_unit_profile_id_fkey"
            columns: ["unit_id", "unit_profile_id"]
            isOneToOne: false
            referencedRelation: "unit_profiles"
            referencedColumns: ["unit_id", "id"]
          },
        ]
      }
      unit_special_rules: {
        Row: {
          anchor: string | null
          created_at: string
          faction_id: number | null
          id: number
          name: string
          rule: string | null
          rule_id: number | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          anchor?: string | null
          created_at?: string
          faction_id?: number | null
          id?: number
          name: string
          rule?: string | null
          rule_id?: number | null
          updated_at?: string | null
        }
        Update: {
          anchor?: string | null
          created_at?: string
          faction_id?: number | null
          id?: number
          name?: string
          rule?: string | null
          rule_id?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "unit_special_rules_faction_id_fkey"
            columns: ["faction_id"]
            isOneToOne: false
            referencedRelation: "factions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "unit_special_rules_rule_id_fkey"
            columns: ["rule_id"]
            isOneToOne: false
            referencedRelation: "rules"
            referencedColumns: ["id"]
          },
        ]
      }
      unit_types: {
        Row: {
          created_at: string
          id: number
          name: string
          plural_name: string
          position: number
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: number
          name: string
          plural_name: string
          position: number
          updated_at?: string | null
        }
        Update: {
          created_at?: string
          id?: number
          name?: string
          plural_name?: string
          position?: number
          updated_at?: string | null
        }
        Relationships: []
      }
      units: {
        Row: {
          created_at: string
          faction_id: number | null
          id: number
          name: string
          named_character: boolean
          points: number | null
          profile_description: string | null
          source: string | null
          unit_category_id: number | null
          unit_type_id: number
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          faction_id?: number | null
          id?: number
          name: string
          named_character?: boolean
          points?: number | null
          profile_description?: string | null
          source?: string | null
          unit_category_id?: number | null
          unit_type_id: number
          updated_at?: string | null
        }
        Update: {
          created_at?: string
          faction_id?: number | null
          id?: number
          name?: string
          named_character?: boolean
          points?: number | null
          profile_description?: string | null
          source?: string | null
          unit_category_id?: number | null
          unit_type_id?: number
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "units_faction_id_fkey"
            columns: ["faction_id"]
            isOneToOne: false
            referencedRelation: "factions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "units_unit_category_id_fkey"
            columns: ["unit_category_id"]
            isOneToOne: false
            referencedRelation: "unit_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "units_unit_type_id_fkey"
            columns: ["unit_type_id"]
            isOneToOne: false
            referencedRelation: "unit_types"
            referencedColumns: ["id"]
          },
        ]
      }
      vehicle_card_eligibility: {
        Row: {
          excluded: boolean
          position: number
          unit_id: number | null
          unit_type_id: number | null
          vehicle_card_id: number
        }
        ComputedFields: never
        Insert: {
          excluded?: boolean
          position?: number
          unit_id?: number | null
          unit_type_id?: number | null
          vehicle_card_id: number
        }
        Update: {
          excluded?: boolean
          position?: number
          unit_id?: number | null
          unit_type_id?: number | null
          vehicle_card_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "vehicle_card_eligibility_unit_id_fkey"
            columns: ["unit_id"]
            isOneToOne: false
            referencedRelation: "units"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vehicle_card_eligibility_unit_type_id_fkey"
            columns: ["unit_type_id"]
            isOneToOne: false
            referencedRelation: "unit_types"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vehicle_card_eligibility_vehicle_card_id_fkey"
            columns: ["vehicle_card_id"]
            isOneToOne: false
            referencedRelation: "vehicle_cards"
            referencedColumns: ["id"]
          },
        ]
      }
      vehicle_cards: {
        Row: {
          created_at: string
          description: string | null
          discard_after_use: boolean
          id: number
          name: string
          narrower_than_deck: boolean
          needs_vehicle_card_id: number | null
          origin: string
          points: number
          points_basis_id: number | null
          restriction: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          discard_after_use?: boolean
          id?: number
          name: string
          narrower_than_deck?: boolean
          needs_vehicle_card_id?: number | null
          origin: string
          points: number
          points_basis_id?: number | null
          restriction?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string
          description?: string | null
          discard_after_use?: boolean
          id?: number
          name?: string
          narrower_than_deck?: boolean
          needs_vehicle_card_id?: number | null
          origin?: string
          points?: number
          points_basis_id?: number | null
          restriction?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "vehicle_cards_needs_vehicle_card_id_fkey"
            columns: ["needs_vehicle_card_id"]
            isOneToOne: false
            referencedRelation: "vehicle_cards"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vehicle_cards_points_basis_id_fkey"
            columns: ["points_basis_id"]
            isOneToOne: false
            referencedRelation: "points_bases"
            referencedColumns: ["id"]
          },
        ]
      }
      vehicle_cards_availabilities: {
        Row: {
          availability_id: number
          vehicle_card_id: number
        }
        ComputedFields: never
        Insert: {
          availability_id: number
          vehicle_card_id: number
        }
        Update: {
          availability_id?: number
          vehicle_card_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "vehicle_cards_availabilities_availability_id_fkey"
            columns: ["availability_id"]
            isOneToOne: false
            referencedRelation: "availabilities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vehicle_cards_availabilities_vehicle_card_id_fkey"
            columns: ["vehicle_card_id"]
            isOneToOne: false
            referencedRelation: "vehicle_cards"
            referencedColumns: ["id"]
          },
        ]
      }
      vehicle_cards_weapons: {
        Row: {
          position: number
          vehicle_card_id: number
          weapon_id: number
        }
        ComputedFields: never
        Insert: {
          position?: number
          vehicle_card_id: number
          weapon_id: number
        }
        Update: {
          position?: number
          vehicle_card_id?: number
          weapon_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "vehicle_cards_weapons_vehicle_card_id_fkey"
            columns: ["vehicle_card_id"]
            isOneToOne: false
            referencedRelation: "vehicle_cards"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vehicle_cards_weapons_weapon_id_fkey"
            columns: ["weapon_id"]
            isOneToOne: false
            referencedRelation: "weapons"
            referencedColumns: ["id"]
          },
        ]
      }
      wargear_card_eligibility: {
        Row: {
          excluded: boolean
          position: number
          unit_id: number | null
          unit_type_id: number | null
          wargear_card_id: number
        }
        ComputedFields: never
        Insert: {
          excluded?: boolean
          position?: number
          unit_id?: number | null
          unit_type_id?: number | null
          wargear_card_id: number
        }
        Update: {
          excluded?: boolean
          position?: number
          unit_id?: number | null
          unit_type_id?: number | null
          wargear_card_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "wargear_card_eligibility_unit_id_fkey"
            columns: ["unit_id"]
            isOneToOne: false
            referencedRelation: "units"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wargear_card_eligibility_unit_type_id_fkey"
            columns: ["unit_type_id"]
            isOneToOne: false
            referencedRelation: "unit_types"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wargear_card_eligibility_wargear_card_id_fkey"
            columns: ["wargear_card_id"]
            isOneToOne: false
            referencedRelation: "wargear_cards"
            referencedColumns: ["id"]
          },
        ]
      }
      wargear_card_printings: {
        Row: {
          copies: number
          created_at: string
          id: number
          page: string | null
          printed_as_text: boolean
          provisional: boolean
          publication: string
          updated_at: string | null
          wargear_card_id: number
        }
        ComputedFields: never
        Insert: {
          copies: number
          created_at?: string
          id?: number
          page?: string | null
          printed_as_text?: boolean
          provisional?: boolean
          publication: string
          updated_at?: string | null
          wargear_card_id: number
        }
        Update: {
          copies?: number
          created_at?: string
          id?: number
          page?: string | null
          printed_as_text?: boolean
          provisional?: boolean
          publication?: string
          updated_at?: string | null
          wargear_card_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "wargear_card_printings_wargear_card_id_fkey"
            columns: ["wargear_card_id"]
            isOneToOne: false
            referencedRelation: "wargear_cards"
            referencedColumns: ["id"]
          },
        ]
      }
      wargear_cards: {
        Row: {
          created_at: string
          description: string | null
          discard_after_use: boolean
          id: number
          name: string
          needs_mastery: boolean
          needs_terminator_armour: boolean
          origin: string
          points: string | null
          rarity: Database["public"]["Enums"]["wargear_rarities"]
          restriction: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          discard_after_use?: boolean
          id?: number
          name: string
          needs_mastery?: boolean
          needs_terminator_armour?: boolean
          origin: string
          points?: string | null
          rarity: Database["public"]["Enums"]["wargear_rarities"]
          restriction?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string
          description?: string | null
          discard_after_use?: boolean
          id?: number
          name?: string
          needs_mastery?: boolean
          needs_terminator_armour?: boolean
          origin?: string
          points?: string | null
          rarity?: Database["public"]["Enums"]["wargear_rarities"]
          restriction?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      wargear_cards_armour: {
        Row: {
          armour_id: number
          position: number
          wargear_card_id: number
        }
        ComputedFields: never
        Insert: {
          armour_id: number
          position?: number
          wargear_card_id: number
        }
        Update: {
          armour_id?: number
          position?: number
          wargear_card_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "wargear_cards_armour_armour_id_fkey"
            columns: ["armour_id"]
            isOneToOne: false
            referencedRelation: "armour"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wargear_cards_armour_wargear_card_id_fkey"
            columns: ["wargear_card_id"]
            isOneToOne: false
            referencedRelation: "wargear_cards"
            referencedColumns: ["id"]
          },
        ]
      }
      wargear_cards_availabilities: {
        Row: {
          availability_id: number
          wargear_card_id: number
        }
        ComputedFields: never
        Insert: {
          availability_id: number
          wargear_card_id: number
        }
        Update: {
          availability_id?: number
          wargear_card_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "wargear_cards_availabilities_availability_id_fkey"
            columns: ["availability_id"]
            isOneToOne: false
            referencedRelation: "availabilities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wargear_cards_availabilities_wargear_card_id_fkey"
            columns: ["wargear_card_id"]
            isOneToOne: false
            referencedRelation: "wargear_cards"
            referencedColumns: ["id"]
          },
        ]
      }
      wargear_cards_weapons: {
        Row: {
          position: number
          wargear_card_id: number
          weapon_id: number
        }
        ComputedFields: never
        Insert: {
          position?: number
          wargear_card_id: number
          weapon_id: number
        }
        Update: {
          position?: number
          wargear_card_id?: number
          weapon_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "wargear_cards_weapons_wargear_card_id_fkey"
            columns: ["wargear_card_id"]
            isOneToOne: false
            referencedRelation: "wargear_cards"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wargear_cards_weapons_weapon_id_fkey"
            columns: ["weapon_id"]
            isOneToOne: false
            referencedRelation: "weapons"
            referencedColumns: ["id"]
          },
        ]
      }
      wargear_categories: {
        Row: {
          army_list_id: number
          category: string
          combination_counts_as_one: boolean
          distinct_items: boolean
          id: number
          limit_max: number | null
          limit_min: number | null
          limit_scope: string | null
          note: string | null
          position: number
          rules_heading: string | null
          rules_intro: string | null
        }
        ComputedFields: never
        Insert: {
          army_list_id: number
          category: string
          combination_counts_as_one?: boolean
          distinct_items?: boolean
          id?: number
          limit_max?: number | null
          limit_min?: number | null
          limit_scope?: string | null
          note?: string | null
          position?: number
          rules_heading?: string | null
          rules_intro?: string | null
        }
        Update: {
          army_list_id?: number
          category?: string
          combination_counts_as_one?: boolean
          distinct_items?: boolean
          id?: number
          limit_max?: number | null
          limit_min?: number | null
          limit_scope?: string | null
          note?: string | null
          position?: number
          rules_heading?: string | null
          rules_intro?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "wargear_categories_army_list_id_fkey"
            columns: ["army_list_id"]
            isOneToOne: false
            referencedRelation: "army_lists"
            referencedColumns: ["id"]
          },
        ]
      }
      wargear_item_components: {
        Row: {
          armour_id: number | null
          created_at: string
          id: number
          position: number
          quantity: number
          updated_at: string | null
          wargear_card_id: number | null
          wargear_item_id: number
          weapon_id: number | null
        }
        ComputedFields: never
        Insert: {
          armour_id?: number | null
          created_at?: string
          id?: number
          position?: number
          quantity?: number
          updated_at?: string | null
          wargear_card_id?: number | null
          wargear_item_id: number
          weapon_id?: number | null
        }
        Update: {
          armour_id?: number | null
          created_at?: string
          id?: number
          position?: number
          quantity?: number
          updated_at?: string | null
          wargear_card_id?: number | null
          wargear_item_id?: number
          weapon_id?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "wargear_item_components_armour_id_fkey"
            columns: ["armour_id"]
            isOneToOne: false
            referencedRelation: "armour"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wargear_item_components_wargear_card_id_fkey"
            columns: ["wargear_card_id"]
            isOneToOne: false
            referencedRelation: "wargear_cards"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wargear_item_components_wargear_item_id_fkey"
            columns: ["wargear_item_id"]
            isOneToOne: false
            referencedRelation: "wargear_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wargear_item_components_weapon_id_fkey"
            columns: ["weapon_id"]
            isOneToOne: false
            referencedRelation: "weapons"
            referencedColumns: ["id"]
          },
        ]
      }
      wargear_item_eligibility: {
        Row: {
          excluded: boolean
          position: number
          unit_id: number | null
          unit_type_id: number | null
          wargear_item_id: number
        }
        ComputedFields: never
        Insert: {
          excluded?: boolean
          position?: number
          unit_id?: number | null
          unit_type_id?: number | null
          wargear_item_id: number
        }
        Update: {
          excluded?: boolean
          position?: number
          unit_id?: number | null
          unit_type_id?: number | null
          wargear_item_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "wargear_item_eligibility_unit_id_fkey"
            columns: ["unit_id"]
            isOneToOne: false
            referencedRelation: "units"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wargear_item_eligibility_unit_type_id_fkey"
            columns: ["unit_type_id"]
            isOneToOne: false
            referencedRelation: "unit_types"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wargear_item_eligibility_wargear_item_id_fkey"
            columns: ["wargear_item_id"]
            isOneToOne: false
            referencedRelation: "wargear_items"
            referencedColumns: ["id"]
          },
        ]
      }
      wargear_items: {
        Row: {
          affiliation_id: number | null
          armour_id: number | null
          created_at: string
          id: number
          points: number | null
          position: number
          restriction: string | null
          special_rule_id: number | null
          unit_id: number | null
          updated_at: string | null
          wargear_category_id: number
          weapon_id: number | null
        }
        ComputedFields: never
        Insert: {
          affiliation_id?: number | null
          armour_id?: number | null
          created_at?: string
          id?: number
          points?: number | null
          position?: number
          restriction?: string | null
          special_rule_id?: number | null
          unit_id?: number | null
          updated_at?: string | null
          wargear_category_id: number
          weapon_id?: number | null
        }
        Update: {
          affiliation_id?: number | null
          armour_id?: number | null
          created_at?: string
          id?: number
          points?: number | null
          position?: number
          restriction?: string | null
          special_rule_id?: number | null
          unit_id?: number | null
          updated_at?: string | null
          wargear_category_id?: number
          weapon_id?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "wargear_items_affiliation_id_fkey"
            columns: ["affiliation_id"]
            isOneToOne: false
            referencedRelation: "affiliations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wargear_items_armour_id_fkey"
            columns: ["armour_id"]
            isOneToOne: false
            referencedRelation: "armour"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wargear_items_special_rule_id_fkey"
            columns: ["special_rule_id"]
            isOneToOne: false
            referencedRelation: "unit_special_rules"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wargear_items_unit_id_fkey"
            columns: ["unit_id"]
            isOneToOne: false
            referencedRelation: "units"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wargear_items_wargear_category_id_fkey"
            columns: ["wargear_category_id"]
            isOneToOne: false
            referencedRelation: "wargear_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wargear_items_weapon_id_fkey"
            columns: ["weapon_id"]
            isOneToOne: false
            referencedRelation: "weapons"
            referencedColumns: ["id"]
          },
        ]
      }
      weapon_categories: {
        Row: {
          created_at: string
          id: number
          name: string
          position: number
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: number
          name: string
          position: number
          updated_at?: string | null
        }
        Update: {
          created_at?: string
          id?: number
          name?: string
          position?: number
          updated_at?: string | null
        }
        Relationships: []
      }
      weapon_profiles: {
        Row: {
          armour_penetration: string
          created_at: string
          damage: string
          id: number
          long_range: string
          long_to_hit: string
          name: string | null
          position: number
          save_modifier: string
          short_range: string
          short_to_hit: string
          strength: string
          updated_at: string | null
          weapon_id: number
        }
        ComputedFields: never
        Insert: {
          armour_penetration: string
          created_at?: string
          damage: string
          id?: number
          long_range: string
          long_to_hit: string
          name?: string | null
          position?: number
          save_modifier: string
          short_range: string
          short_to_hit: string
          strength: string
          updated_at?: string | null
          weapon_id: number
        }
        Update: {
          armour_penetration?: string
          created_at?: string
          damage?: string
          id?: number
          long_range?: string
          long_to_hit?: string
          name?: string | null
          position?: number
          save_modifier?: string
          short_range?: string
          short_to_hit?: string
          strength?: string
          updated_at?: string | null
          weapon_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "weapon_profiles_weapon_id_fkey"
            columns: ["weapon_id"]
            isOneToOne: false
            referencedRelation: "weapons"
            referencedColumns: ["id"]
          },
        ]
      }
      weapon_profiles_special_rules: {
        Row: {
          special_rule_id: number
          weapon_profile_id: number
        }
        ComputedFields: never
        Insert: {
          special_rule_id: number
          weapon_profile_id: number
        }
        Update: {
          special_rule_id?: number
          weapon_profile_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "weapon_profiles_special_rules_special_rule_id_fkey"
            columns: ["special_rule_id"]
            isOneToOne: false
            referencedRelation: "weapon_special_rules"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "weapon_profiles_special_rules_weapon_profile_id_fkey"
            columns: ["weapon_profile_id"]
            isOneToOne: false
            referencedRelation: "weapon_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      weapon_special_rules: {
        Row: {
          bearer: string | null
          created_at: string
          id: number
          name: string
          rule: string
          rule_id: number | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          bearer?: string | null
          created_at?: string
          id?: number
          name: string
          rule: string
          rule_id?: number | null
          updated_at?: string | null
        }
        Update: {
          bearer?: string | null
          created_at?: string
          id?: number
          name?: string
          rule?: string
          rule_id?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "weapon_special_rules_rule_id_fkey"
            columns: ["rule_id"]
            isOneToOne: false
            referencedRelation: "rules"
            referencedColumns: ["id"]
          },
        ]
      }
      weapons: {
        Row: {
          category_id: number
          counts_as_weapon_id: number | null
          created_at: string
          id: number
          name: string
          profile_description: string | null
          source: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          category_id: number
          counts_as_weapon_id?: number | null
          created_at?: string
          id?: number
          name: string
          profile_description?: string | null
          source?: string | null
          updated_at?: string | null
        }
        Update: {
          category_id?: number
          counts_as_weapon_id?: number | null
          created_at?: string
          id?: number
          name?: string
          profile_description?: string | null
          source?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "weapons_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "weapon_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "weapons_counts_as_weapon_id_fkey"
            columns: ["counts_as_weapon_id"]
            isOneToOne: false
            referencedRelation: "weapons"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      delete_own_account: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      save_list: { Args: { p_list: Json }; Returns: string }
      shared_list: { Args: { p_token: string }; Returns: Json }
    }
    Enums: {
      psychic_power_decks:
        | "Librarian"
        | "Inquisition"
        | "Adeptus"
        | "Ork Weirdboyz"
        | "Eldar Seers"
        | "Squat"
        | "Tyranid"
        | "Slaanesh"
        | "Tzeentch"
        | "Nurgle"
        | "Harlequin"
      wargear_rarities: "Uncommon" | "Rare" | "Unique"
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

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      psychic_power_decks: [
        "Librarian",
        "Inquisition",
        "Adeptus",
        "Ork Weirdboyz",
        "Eldar Seers",
        "Squat",
        "Tyranid",
        "Slaanesh",
        "Tzeentch",
        "Nurgle",
        "Harlequin",
      ],
      wargear_rarities: ["Uncommon", "Rare", "Unique"],
    },
  },
} as const
