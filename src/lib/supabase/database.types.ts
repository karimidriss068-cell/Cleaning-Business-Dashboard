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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      account_compliance: {
        Row: {
          account_id: string
          coi_required: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          coi_required?: boolean
          updated_at?: string
        }
        Update: {
          account_id?: string
          coi_required?: boolean
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "account_compliance_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: true
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      accounts: {
        Row: {
          account_type: string | null
          created_at: string
          id: string
          industry: string | null
          monthly_value_cents: number | null
          name: string
          notes: string | null
          payment_terms: Database["public"]["Enums"]["payment_terms"]
          primary_contact_id: string | null
          referral_source: string | null
          renewal_date: string | null
          status: Database["public"]["Enums"]["account_status"]
          stripe_customer_id: string | null
          updated_at: string
          visits_per_month: number | null
          walkthrough_at: string | null
        }
        ComputedFields: never
        Insert: {
          account_type?: string | null
          created_at?: string
          id?: string
          industry?: string | null
          monthly_value_cents?: number | null
          name: string
          notes?: string | null
          payment_terms?: Database["public"]["Enums"]["payment_terms"]
          primary_contact_id?: string | null
          referral_source?: string | null
          renewal_date?: string | null
          status?: Database["public"]["Enums"]["account_status"]
          stripe_customer_id?: string | null
          updated_at?: string
          visits_per_month?: number | null
          walkthrough_at?: string | null
        }
        Update: {
          account_type?: string | null
          created_at?: string
          id?: string
          industry?: string | null
          monthly_value_cents?: number | null
          name?: string
          notes?: string | null
          payment_terms?: Database["public"]["Enums"]["payment_terms"]
          primary_contact_id?: string | null
          referral_source?: string | null
          renewal_date?: string | null
          status?: Database["public"]["Enums"]["account_status"]
          stripe_customer_id?: string | null
          updated_at?: string
          visits_per_month?: number | null
          walkthrough_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "accounts_primary_contact_id_fkey"
            columns: ["primary_contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
        ]
      }
      activities: {
        Row: {
          account_id: string | null
          actor_user_id: string | null
          body: string | null
          contact_id: string | null
          created_at: string
          direction: Database["public"]["Enums"]["activity_direction"] | null
          external_id: string | null
          id: string
          job_id: string | null
          lead_id: string | null
          occurred_at: string
          subject: string | null
          type: Database["public"]["Enums"]["activity_type"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_id?: string | null
          actor_user_id?: string | null
          body?: string | null
          contact_id?: string | null
          created_at?: string
          direction?: Database["public"]["Enums"]["activity_direction"] | null
          external_id?: string | null
          id?: string
          job_id?: string | null
          lead_id?: string | null
          occurred_at?: string
          subject?: string | null
          type: Database["public"]["Enums"]["activity_type"]
          updated_at?: string
        }
        Update: {
          account_id?: string | null
          actor_user_id?: string | null
          body?: string | null
          contact_id?: string | null
          created_at?: string
          direction?: Database["public"]["Enums"]["activity_direction"] | null
          external_id?: string | null
          id?: string
          job_id?: string | null
          lead_id?: string | null
          occurred_at?: string
          subject?: string | null
          type?: Database["public"]["Enums"]["activity_type"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "activities_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activities_actor_user_id_fkey"
            columns: ["actor_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "activities_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activities_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "jobs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activities_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_budgets: {
        Row: {
          daily_cap_cents: number | null
          hard_stop: boolean
          id: string
          monthly_cap_cents: number | null
          scope: string
          scope_key: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          daily_cap_cents?: number | null
          hard_stop?: boolean
          id?: string
          monthly_cap_cents?: number | null
          scope: string
          scope_key: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          daily_cap_cents?: number | null
          hard_stop?: boolean
          id?: string
          monthly_cap_cents?: number | null
          scope?: string
          scope_key?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ai_budgets_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      ai_settings: {
        Row: {
          id: boolean
          kill_switch: boolean
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          id?: boolean
          kill_switch?: boolean
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          id?: boolean
          kill_switch?: boolean
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ai_settings_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      ai_usage: {
        Row: {
          actor_id: string
          actor_type: string
          cache_write_tokens: number
          cached_input_tokens: number
          cost_cents: number | null
          cost_micros: number
          created_at: string
          detail: string | null
          feature: string
          id: string
          input_tokens: number
          model: string
          output_tokens: number
          provider: string
          run_id: string | null
          settled_at: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          actor_id: string
          actor_type: string
          cache_write_tokens?: number
          cached_input_tokens?: number
          cost_cents?: never
          cost_micros?: number
          created_at?: string
          detail?: string | null
          feature: string
          id?: string
          input_tokens?: number
          model: string
          output_tokens?: number
          provider: string
          run_id?: string | null
          settled_at?: string | null
          status: string
        }
        Update: {
          actor_id?: string
          actor_type?: string
          cache_write_tokens?: number
          cached_input_tokens?: number
          cost_cents?: never
          cost_micros?: number
          created_at?: string
          detail?: string | null
          feature?: string
          id?: string
          input_tokens?: number
          model?: string
          output_tokens?: number
          provider?: string
          run_id?: string | null
          settled_at?: string | null
          status?: string
        }
        Relationships: []
      }
      automation_runs: {
        Row: {
          automation_id: string
          created_at: string
          dedupe_key: string
          error: string | null
          finished_at: string | null
          id: string
          started_at: string | null
          status: Database["public"]["Enums"]["automation_run_status"]
          subject_id: string | null
          subject_type: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          automation_id: string
          created_at?: string
          dedupe_key: string
          error?: string | null
          finished_at?: string | null
          id?: string
          started_at?: string | null
          status?: Database["public"]["Enums"]["automation_run_status"]
          subject_id?: string | null
          subject_type?: string | null
          updated_at?: string
        }
        Update: {
          automation_id?: string
          created_at?: string
          dedupe_key?: string
          error?: string | null
          finished_at?: string | null
          id?: string
          started_at?: string | null
          status?: Database["public"]["Enums"]["automation_run_status"]
          subject_id?: string | null
          subject_type?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "automation_runs_automation_id_fkey"
            columns: ["automation_id"]
            isOneToOne: false
            referencedRelation: "automations"
            referencedColumns: ["id"]
          },
        ]
      }
      automations: {
        Row: {
          actions: NonNullable<Json>
          conditions: NonNullable<Json>
          created_at: string
          created_by: string | null
          id: string
          is_enabled: boolean
          name: string
          trigger_event: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          actions?: NonNullable<Json>
          conditions?: NonNullable<Json>
          created_at?: string
          created_by?: string | null
          id?: string
          is_enabled?: boolean
          name: string
          trigger_event: string
          updated_at?: string
        }
        Update: {
          actions?: NonNullable<Json>
          conditions?: NonNullable<Json>
          created_at?: string
          created_by?: string | null
          id?: string
          is_enabled?: boolean
          name?: string
          trigger_event?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "automations_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      bid_versions: {
        Row: {
          bid_id: string
          cost_cents: number
          cost_lines: NonNullable<Json>
          created_at: string
          created_by: string | null
          floor_override_reason: string | null
          id: string
          inputs: NonNullable<Json>
          margin_bps: number
          price_cents: number
          rules_snapshot: NonNullable<Json>
          rules_version: number
          version: number
        }
        ComputedFields: never
        Insert: {
          bid_id: string
          cost_cents: number
          cost_lines: NonNullable<Json>
          created_at?: string
          created_by?: string | null
          floor_override_reason?: string | null
          id?: string
          inputs: NonNullable<Json>
          margin_bps: number
          price_cents: number
          rules_snapshot: NonNullable<Json>
          rules_version: number
          version: number
        }
        Update: {
          bid_id?: string
          cost_cents?: number
          cost_lines?: NonNullable<Json>
          created_at?: string
          created_by?: string | null
          floor_override_reason?: string | null
          id?: string
          inputs?: NonNullable<Json>
          margin_bps?: number
          price_cents?: number
          rules_snapshot?: NonNullable<Json>
          rules_version?: number
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "bid_versions_bid_id_fkey"
            columns: ["bid_id"]
            isOneToOne: false
            referencedRelation: "bids"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bid_versions_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      bids: {
        Row: {
          account_id: string
          bid_number: number
          contact_id: string | null
          created_at: string
          created_by: string | null
          current_version: number
          id: string
          lead_id: string
          sent_at: string | null
          status: string
          title: string
          updated_at: string
          valid_until: string | null
        }
        ComputedFields: never
        Insert: {
          account_id: string
          bid_number?: never
          contact_id?: string | null
          created_at?: string
          created_by?: string | null
          current_version?: number
          id?: string
          lead_id: string
          sent_at?: string | null
          status?: string
          title: string
          updated_at?: string
          valid_until?: string | null
        }
        Update: {
          account_id?: string
          bid_number?: never
          contact_id?: string | null
          created_at?: string
          created_by?: string | null
          current_version?: number
          id?: string
          lead_id?: string
          sent_at?: string | null
          status?: string
          title?: string
          updated_at?: string
          valid_until?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "bids_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bids_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bids_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "bids_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
        ]
      }
      board_sessions: {
        Row: {
          advisor_outputs: NonNullable<Json>
          advisors: string[]
          cost_micros: number
          created_at: string
          created_by: string | null
          est_micros: number
          id: string
          input_hash: string
          logged_decision_id: string | null
          question: string
          rounds: number
          run_id: string | null
          status: string
          synthesis: Json | null
          use_context: boolean
        }
        ComputedFields: never
        Insert: {
          advisor_outputs?: NonNullable<Json>
          advisors: string[]
          cost_micros: number
          created_at?: string
          created_by?: string | null
          est_micros: number
          id?: string
          input_hash: string
          logged_decision_id?: string | null
          question: string
          rounds: number
          run_id?: string | null
          status: string
          synthesis?: Json | null
          use_context?: boolean
        }
        Update: {
          advisor_outputs?: NonNullable<Json>
          advisors?: string[]
          cost_micros?: number
          created_at?: string
          created_by?: string | null
          est_micros?: number
          id?: string
          input_hash?: string
          logged_decision_id?: string | null
          question?: string
          rounds?: number
          run_id?: string | null
          status?: string
          synthesis?: Json | null
          use_context?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "board_sessions_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "board_sessions_logged_decision_id_fkey"
            columns: ["logged_decision_id"]
            isOneToOne: false
            referencedRelation: "growth_decisions"
            referencedColumns: ["id"]
          },
        ]
      }
      bookings: {
        Row: {
          access_notes: string | null
          addon_keys: string[]
          addons_cents: number
          baths_halves: number
          beds: number
          booking_number: number
          card_request_id: string | null
          clean_type: string
          cleaning_cents: number
          contact_id: string
          created_at: string
          first_visit_cents: number
          frequency: string
          id: string
          job_id: string | null
          late_cancel_fee_cents: number
          late_cancel_hours: number
          lead_id: string | null
          minutes: number
          pricing_version: number
          property_id: string
          quote_lines: NonNullable<Json>
          recurring_cents: number | null
          series_id: string | null
          sqft: number
          start_at: string
          status: string
          terms_accepted_at: string
          terms_version: string
          terms_wording: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          access_notes?: string | null
          addon_keys?: string[]
          addons_cents: number
          baths_halves: number
          beds: number
          booking_number?: never
          card_request_id?: string | null
          clean_type: string
          cleaning_cents: number
          contact_id: string
          created_at?: string
          first_visit_cents: number
          frequency: string
          id?: string
          job_id?: string | null
          late_cancel_fee_cents: number
          late_cancel_hours: number
          lead_id?: string | null
          minutes: number
          pricing_version: number
          property_id: string
          quote_lines: NonNullable<Json>
          recurring_cents?: number | null
          series_id?: string | null
          sqft: number
          start_at: string
          status?: string
          terms_accepted_at?: string
          terms_version: string
          terms_wording: string
          updated_at?: string
        }
        Update: {
          access_notes?: string | null
          addon_keys?: string[]
          addons_cents?: number
          baths_halves?: number
          beds?: number
          booking_number?: never
          card_request_id?: string | null
          clean_type?: string
          cleaning_cents?: number
          contact_id?: string
          created_at?: string
          first_visit_cents?: number
          frequency?: string
          id?: string
          job_id?: string | null
          late_cancel_fee_cents?: number
          late_cancel_hours?: number
          lead_id?: string | null
          minutes?: number
          pricing_version?: number
          property_id?: string
          quote_lines?: NonNullable<Json>
          recurring_cents?: number | null
          series_id?: string | null
          sqft?: number
          start_at?: string
          status?: string
          terms_accepted_at?: string
          terms_version?: string
          terms_wording?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "bookings_card_request_id_fkey"
            columns: ["card_request_id"]
            isOneToOne: false
            referencedRelation: "card_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "jobs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_series_id_fkey"
            columns: ["series_id"]
            isOneToOne: false
            referencedRelation: "job_series"
            referencedColumns: ["id"]
          },
        ]
      }
      business_profile: {
        Row: {
          commercial_enabled: boolean
          created_at: string
          id: boolean
          service_cities: string[]
          service_zips: string[]
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          commercial_enabled?: boolean
          created_at?: string
          id?: boolean
          service_cities?: string[]
          service_zips?: string[]
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          commercial_enabled?: boolean
          created_at?: string
          id?: boolean
          service_cities?: string[]
          service_zips?: string[]
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "business_profile_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      business_settings: {
        Row: {
          created_at: string
          default_line_taxable: boolean
          form_1099_threshold_cents: number
          form_1099_warn_bps: number
          id: boolean
          invoice_due_days: number
          tax_rate_ppm: number
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          default_line_taxable?: boolean
          form_1099_threshold_cents?: number
          form_1099_warn_bps?: number
          id?: boolean
          invoice_due_days?: number
          tax_rate_ppm?: number
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          created_at?: string
          default_line_taxable?: boolean
          form_1099_threshold_cents?: number
          form_1099_warn_bps?: number
          id?: boolean
          invoice_due_days?: number
          tax_rate_ppm?: number
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "business_settings_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      card_requests: {
        Row: {
          account_id: string | null
          contact_id: string | null
          created_at: string
          created_by: string | null
          expires_at: string
          id: string
          token: string
          used_at: string | null
        }
        ComputedFields: never
        Insert: {
          account_id?: string | null
          contact_id?: string | null
          created_at?: string
          created_by?: string | null
          expires_at?: string
          id?: string
          token?: string
          used_at?: string | null
        }
        Update: {
          account_id?: string | null
          contact_id?: string | null
          created_at?: string
          created_by?: string | null
          expires_at?: string
          id?: string
          token?: string
          used_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "card_requests_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "card_requests_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "card_requests_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      channel_test_plan: {
        Row: {
          channel: string
          enabled: boolean
        }
        ComputedFields: never
        Insert: {
          channel: string
          enabled?: boolean
        }
        Update: {
          channel?: string
          enabled?: boolean
        }
        Relationships: []
      }
      compliance_documents: {
        Row: {
          account_id: string | null
          bid_id: string | null
          contract_status: string | null
          created_at: string
          expires_on: string | null
          id: string
          issued_on: string | null
          kind: string
          notes: string | null
          project_id: string | null
          storage_path: string
          title: string
          uploaded_by: string | null
        }
        ComputedFields: never
        Insert: {
          account_id?: string | null
          bid_id?: string | null
          contract_status?: string | null
          created_at?: string
          expires_on?: string | null
          id?: string
          issued_on?: string | null
          kind: string
          notes?: string | null
          project_id?: string | null
          storage_path: string
          title: string
          uploaded_by?: string | null
        }
        Update: {
          account_id?: string | null
          bid_id?: string | null
          contract_status?: string | null
          created_at?: string
          expires_on?: string | null
          id?: string
          issued_on?: string | null
          kind?: string
          notes?: string | null
          project_id?: string | null
          storage_path?: string
          title?: string
          uploaded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "compliance_documents_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compliance_documents_bid_id_fkey"
            columns: ["bid_id"]
            isOneToOne: false
            referencedRelation: "bids"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compliance_documents_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compliance_documents_uploaded_by_fkey"
            columns: ["uploaded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      consent_records: {
        Row: {
          applied: boolean
          channel: string
          contact_id: string
          granted_at: string
          id: string
          ip_hash: string | null
          page: string | null
          source: string
          wording: string
          wording_version: string
        }
        ComputedFields: never
        Insert: {
          applied: boolean
          channel?: string
          contact_id: string
          granted_at?: string
          id?: string
          ip_hash?: string | null
          page?: string | null
          source: string
          wording: string
          wording_version: string
        }
        Update: {
          applied?: boolean
          channel?: string
          contact_id?: string
          granted_at?: string
          id?: string
          ip_hash?: string | null
          page?: string | null
          source?: string
          wording?: string
          wording_version?: string
        }
        Relationships: [
          {
            foreignKeyName: "consent_records_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
        ]
      }
      contacts: {
        Row: {
          account_id: string | null
          address_line1: string | null
          address_line2: string | null
          borough: Database["public"]["Enums"]["borough"] | null
          city: string | null
          created_at: string
          customer_since: string | null
          email: string | null
          first_name: string
          ghl_contact_id: string | null
          id: string
          last_name: string | null
          notes: string | null
          phone: string | null
          sms_consent: boolean
          sms_consent_at: string | null
          sms_consent_source: string | null
          source: string | null
          state: string
          stripe_customer_id: string | null
          type: Database["public"]["Enums"]["contact_type"]
          updated_at: string
          utm_campaign: string | null
          utm_content: string | null
          utm_medium: string | null
          utm_source: string | null
          utm_term: string | null
          zip: string | null
        }
        ComputedFields: never
        Insert: {
          account_id?: string | null
          address_line1?: string | null
          address_line2?: string | null
          borough?: Database["public"]["Enums"]["borough"] | null
          city?: string | null
          created_at?: string
          customer_since?: string | null
          email?: string | null
          first_name: string
          ghl_contact_id?: string | null
          id?: string
          last_name?: string | null
          notes?: string | null
          phone?: string | null
          sms_consent?: boolean
          sms_consent_at?: string | null
          sms_consent_source?: string | null
          source?: string | null
          state?: string
          stripe_customer_id?: string | null
          type?: Database["public"]["Enums"]["contact_type"]
          updated_at?: string
          utm_campaign?: string | null
          utm_content?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          utm_term?: string | null
          zip?: string | null
        }
        Update: {
          account_id?: string | null
          address_line1?: string | null
          address_line2?: string | null
          borough?: Database["public"]["Enums"]["borough"] | null
          city?: string | null
          created_at?: string
          customer_since?: string | null
          email?: string | null
          first_name?: string
          ghl_contact_id?: string | null
          id?: string
          last_name?: string | null
          notes?: string | null
          phone?: string | null
          sms_consent?: boolean
          sms_consent_at?: string | null
          sms_consent_source?: string | null
          source?: string | null
          state?: string
          stripe_customer_id?: string | null
          type?: Database["public"]["Enums"]["contact_type"]
          updated_at?: string
          utm_campaign?: string | null
          utm_content?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          utm_term?: string | null
          zip?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "contacts_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      crew_members: {
        Row: {
          created_at: string
          crew_id: string
          id: string
          subcontractor_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          crew_id: string
          id?: string
          subcontractor_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          crew_id?: string
          id?: string
          subcontractor_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "crew_members_crew_id_fkey"
            columns: ["crew_id"]
            isOneToOne: false
            referencedRelation: "crews"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "crew_members_subcontractor_id_fkey"
            columns: ["subcontractor_id"]
            isOneToOne: false
            referencedRelation: "subcontractors"
            referencedColumns: ["id"]
          },
        ]
      }
      crews: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          lead_subcontractor_id: string | null
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          lead_subcontractor_id?: string | null
          name: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          lead_subcontractor_id?: string | null
          name?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "crews_lead_subcontractor_id_fkey"
            columns: ["lead_subcontractor_id"]
            isOneToOne: false
            referencedRelation: "subcontractors"
            referencedColumns: ["id"]
          },
        ]
      }
      expenses: {
        Row: {
          amount_cents: number
          category: Database["public"]["Enums"]["expense_category"]
          created_at: string
          created_by: string | null
          description: string
          id: string
          incurred_on: string
          job_id: string | null
          project_id: string | null
          receipt_path: string | null
          updated_at: string
          vendor_id: string | null
        }
        ComputedFields: never
        Insert: {
          amount_cents: number
          category: Database["public"]["Enums"]["expense_category"]
          created_at?: string
          created_by?: string | null
          description: string
          id?: string
          incurred_on: string
          job_id?: string | null
          project_id?: string | null
          receipt_path?: string | null
          updated_at?: string
          vendor_id?: string | null
        }
        Update: {
          amount_cents?: number
          category?: Database["public"]["Enums"]["expense_category"]
          created_at?: string
          created_by?: string | null
          description?: string
          id?: string
          incurred_on?: string
          job_id?: string | null
          project_id?: string | null
          receipt_path?: string | null
          updated_at?: string
          vendor_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "expenses_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "expenses_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "jobs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expenses_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expenses_vendor_id_fkey"
            columns: ["vendor_id"]
            isOneToOne: false
            referencedRelation: "vendors"
            referencedColumns: ["id"]
          },
        ]
      }
      finance_log: {
        Row: {
          action: string
          actor_user_id: string | null
          detail: NonNullable<Json>
          entity: string
          entity_id: string | null
          id: string
          occurred_at: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_user_id?: string | null
          detail?: NonNullable<Json>
          entity: string
          entity_id?: string | null
          id?: string
          occurred_at?: string
        }
        Update: {
          action?: string
          actor_user_id?: string | null
          detail?: NonNullable<Json>
          entity?: string
          entity_id?: string | null
          id?: string
          occurred_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "finance_log_actor_user_id_fkey"
            columns: ["actor_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      ghl_settings: {
        Row: {
          business_name: string
          id: boolean
          last_reconcile_at: string | null
          last_reconcile_note: string | null
          last_webhook_at: string | null
          max_texts_per_contact_per_day: number
          max_texts_per_hour: number
          opportunity_sync_mode: string
          pipeline_id: string | null
          stage_ids: NonNullable<Json>
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          business_name?: string
          id?: boolean
          last_reconcile_at?: string | null
          last_reconcile_note?: string | null
          last_webhook_at?: string | null
          max_texts_per_contact_per_day?: number
          max_texts_per_hour?: number
          opportunity_sync_mode?: string
          pipeline_id?: string | null
          stage_ids?: NonNullable<Json>
          updated_at?: string
        }
        Update: {
          business_name?: string
          id?: boolean
          last_reconcile_at?: string | null
          last_reconcile_note?: string | null
          last_webhook_at?: string | null
          max_texts_per_contact_per_day?: number
          max_texts_per_hour?: number
          opportunity_sync_mode?: string
          pipeline_id?: string | null
          stage_ids?: NonNullable<Json>
          updated_at?: string
        }
        Relationships: []
      }
      goals: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          metric: Database["public"]["Enums"]["goal_metric"]
          notes: string | null
          period: Database["public"]["Enums"]["goal_period"]
          period_end: string
          period_start: string
          target_value: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          metric: Database["public"]["Enums"]["goal_metric"]
          notes?: string | null
          period: Database["public"]["Enums"]["goal_period"]
          period_end: string
          period_start: string
          target_value: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          metric?: Database["public"]["Enums"]["goal_metric"]
          notes?: string | null
          period?: Database["public"]["Enums"]["goal_period"]
          period_end?: string
          period_start?: string
          target_value?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "goals_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      growth_decisions: {
        Row: {
          created_at: string
          created_by: string | null
          decided_on: string
          decision: string
          id: string
          kind: string
          note: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          decided_on: string
          decision: string
          id?: string
          kind?: string
          note: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          decided_on?: string
          decision?: string
          id?: string
          kind?: string
          note?: string
        }
        Relationships: [
          {
            foreignKeyName: "growth_decisions_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      growth_gate_criteria: {
        Row: {
          checkpoint: string
          enabled: boolean
          metric: string
          threshold: number
        }
        ComputedFields: never
        Insert: {
          checkpoint: string
          enabled?: boolean
          metric: string
          threshold: number
        }
        Update: {
          checkpoint?: string
          enabled?: boolean
          metric?: string
          threshold?: number
        }
        Relationships: []
      }
      growth_hire_triggers: {
        Row: {
          enabled: boolean
          key: string
          label: string
          threshold: number
        }
        ComputedFields: never
        Insert: {
          enabled?: boolean
          key: string
          label: string
          threshold: number
        }
        Update: {
          enabled?: boolean
          key?: string
          label?: string
          threshold?: number
        }
        Relationships: []
      }
      growth_settings: {
        Row: {
          avg_project_value_cents: number
          bid_win_rate_bps: number
          bids_per_month: number
          cac_cents: number
          cash_start_date: string
          cleans_per_cleaner_per_week: number
          cleans_per_crew_per_week: number
          close_rate_bps: number
          comm_account_value_cents: number
          commercial_target_cents: number
          created_at: string
          id: boolean
          margin_bps: number
          min_buffer_cents: number
          monthly_ad_budget_cents: number
          monthly_churn_bps: number
          monthly_fixed_costs_cents: number
          net_margin_bps: number
          reply_target_minutes: number
          res_visit_price_cents: number
          res_visits_per_month: number
          residential_target_cents: number
          selling_hours_per_week: number
          selling_minutes_per_bid: number
          start_date: string
          starting_capital_cents: number
          test_daily_after_cents: number
          test_daily_week1_cents: number
          test_judge_leads: number
          test_judge_spend_cents: number
          test_loser_ratio_x100: number
          test_start_date: string | null
          test_window_weeks: number
          tier: string
          tier_base_revenue_cents: number
          tier_north_profit_cents: number
          tier_strong_revenue_cents: number
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          avg_project_value_cents?: number
          bid_win_rate_bps?: number
          bids_per_month?: number
          cac_cents?: number
          cash_start_date?: string
          cleans_per_cleaner_per_week?: number
          cleans_per_crew_per_week?: number
          close_rate_bps?: number
          comm_account_value_cents?: number
          commercial_target_cents?: number
          created_at?: string
          id?: boolean
          margin_bps?: number
          min_buffer_cents?: number
          monthly_ad_budget_cents?: number
          monthly_churn_bps?: number
          monthly_fixed_costs_cents?: number
          net_margin_bps?: number
          reply_target_minutes?: number
          res_visit_price_cents?: number
          res_visits_per_month?: number
          residential_target_cents?: number
          selling_hours_per_week?: number
          selling_minutes_per_bid?: number
          start_date?: string
          starting_capital_cents?: number
          test_daily_after_cents?: number
          test_daily_week1_cents?: number
          test_judge_leads?: number
          test_judge_spend_cents?: number
          test_loser_ratio_x100?: number
          test_start_date?: string | null
          test_window_weeks?: number
          tier?: string
          tier_base_revenue_cents?: number
          tier_north_profit_cents?: number
          tier_strong_revenue_cents?: number
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          avg_project_value_cents?: number
          bid_win_rate_bps?: number
          bids_per_month?: number
          cac_cents?: number
          cash_start_date?: string
          cleans_per_cleaner_per_week?: number
          cleans_per_crew_per_week?: number
          close_rate_bps?: number
          comm_account_value_cents?: number
          commercial_target_cents?: number
          created_at?: string
          id?: boolean
          margin_bps?: number
          min_buffer_cents?: number
          monthly_ad_budget_cents?: number
          monthly_churn_bps?: number
          monthly_fixed_costs_cents?: number
          net_margin_bps?: number
          reply_target_minutes?: number
          res_visit_price_cents?: number
          res_visits_per_month?: number
          residential_target_cents?: number
          selling_hours_per_week?: number
          selling_minutes_per_bid?: number
          start_date?: string
          starting_capital_cents?: number
          test_daily_after_cents?: number
          test_daily_week1_cents?: number
          test_judge_leads?: number
          test_judge_spend_cents?: number
          test_loser_ratio_x100?: number
          test_start_date?: string | null
          test_window_weeks?: number
          tier?: string
          tier_base_revenue_cents?: number
          tier_north_profit_cents?: number
          tier_strong_revenue_cents?: number
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "growth_settings_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      intake_hits: {
        Row: {
          created_at: string
          id: number
          key: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: never
          key: string
        }
        Update: {
          created_at?: string
          id?: never
          key?: string
        }
        Relationships: []
      }
      integration_settings: {
        Row: {
          config: NonNullable<Json>
          connected_at: string | null
          created_at: string
          id: string
          is_enabled: boolean
          provider: string
          updated_at: string
          vault_secret_id: string | null
        }
        ComputedFields: never
        Insert: {
          config?: NonNullable<Json>
          connected_at?: string | null
          created_at?: string
          id?: string
          is_enabled?: boolean
          provider: string
          updated_at?: string
          vault_secret_id?: string | null
        }
        Update: {
          config?: NonNullable<Json>
          connected_at?: string | null
          created_at?: string
          id?: string
          is_enabled?: boolean
          provider?: string
          updated_at?: string
          vault_secret_id?: string | null
        }
        Relationships: []
      }
      invoice_line_items: {
        Row: {
          created_at: string
          description: string
          id: string
          invoice_id: string
          job_id: string | null
          line_total_cents: number | null
          quantity: number
          sort_order: number
          taxable: boolean
          unit_price_cents: number
          updated_at: string
          voided: boolean
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description: string
          id?: string
          invoice_id: string
          job_id?: string | null
          line_total_cents?: never
          quantity?: number
          sort_order?: number
          taxable?: boolean
          unit_price_cents: number
          updated_at?: string
          voided?: boolean
        }
        Update: {
          created_at?: string
          description?: string
          id?: string
          invoice_id?: string
          job_id?: string | null
          line_total_cents?: never
          quantity?: number
          sort_order?: number
          taxable?: boolean
          unit_price_cents?: number
          updated_at?: string
          voided?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "invoice_line_items_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoice_line_items_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "jobs"
            referencedColumns: ["id"]
          },
        ]
      }
      invoices: {
        Row: {
          account_id: string | null
          amount_paid_cents: number
          collected_at: string | null
          collected_by: string | null
          collected_note: string | null
          contact_id: string | null
          created_at: string
          created_by: string | null
          deposit_cents: number
          discount_cents: number
          due_on: string | null
          id: string
          invoice_number: number
          issued_on: string | null
          milestone: string | null
          notes: string | null
          paid_at: string | null
          pay_token: string
          project_id: string | null
          quote_id: string | null
          sent_at: string | null
          status: Database["public"]["Enums"]["invoice_status"]
          stripe_hosted_invoice_url: string | null
          stripe_invoice_id: string | null
          subtotal_cents: number
          tax_cents: number
          tax_rate_ppm: number
          total_cents: number | null
          updated_at: string
          void_reason: string | null
          voided_at: string | null
        }
        ComputedFields: never
        Insert: {
          account_id?: string | null
          amount_paid_cents?: number
          collected_at?: string | null
          collected_by?: string | null
          collected_note?: string | null
          contact_id?: string | null
          created_at?: string
          created_by?: string | null
          deposit_cents?: number
          discount_cents?: number
          due_on?: string | null
          id?: string
          invoice_number?: never
          issued_on?: string | null
          milestone?: string | null
          notes?: string | null
          paid_at?: string | null
          pay_token?: string
          project_id?: string | null
          quote_id?: string | null
          sent_at?: string | null
          status?: Database["public"]["Enums"]["invoice_status"]
          stripe_hosted_invoice_url?: string | null
          stripe_invoice_id?: string | null
          subtotal_cents?: number
          tax_cents?: number
          tax_rate_ppm?: number
          total_cents?: never
          updated_at?: string
          void_reason?: string | null
          voided_at?: string | null
        }
        Update: {
          account_id?: string | null
          amount_paid_cents?: number
          collected_at?: string | null
          collected_by?: string | null
          collected_note?: string | null
          contact_id?: string | null
          created_at?: string
          created_by?: string | null
          deposit_cents?: number
          discount_cents?: number
          due_on?: string | null
          id?: string
          invoice_number?: never
          issued_on?: string | null
          milestone?: string | null
          notes?: string | null
          paid_at?: string | null
          pay_token?: string
          project_id?: string | null
          quote_id?: string | null
          sent_at?: string | null
          status?: Database["public"]["Enums"]["invoice_status"]
          stripe_hosted_invoice_url?: string | null
          stripe_invoice_id?: string | null
          subtotal_cents?: number
          tax_cents?: number
          tax_rate_ppm?: number
          total_cents?: never
          updated_at?: string
          void_reason?: string | null
          voided_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "invoices_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_collected_by_fkey"
            columns: ["collected_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "invoices_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "invoices_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_quote_id_fkey"
            columns: ["quote_id"]
            isOneToOne: false
            referencedRelation: "quotes"
            referencedColumns: ["id"]
          },
        ]
      }
      job_assignments: {
        Row: {
          computed_pay_cents: number | null
          created_at: string
          id: string
          job_id: string
          minutes_worked: number | null
          pay_cents: number | null
          pay_override_cents: number | null
          pay_rate_bps: number | null
          pay_rate_cents: number | null
          pay_type: Database["public"]["Enums"]["pay_type"]
          subcontractor_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          computed_pay_cents?: number | null
          created_at?: string
          id?: string
          job_id: string
          minutes_worked?: number | null
          pay_cents?: never
          pay_override_cents?: number | null
          pay_rate_bps?: number | null
          pay_rate_cents?: number | null
          pay_type: Database["public"]["Enums"]["pay_type"]
          subcontractor_id: string
          updated_at?: string
        }
        Update: {
          computed_pay_cents?: number | null
          created_at?: string
          id?: string
          job_id?: string
          minutes_worked?: number | null
          pay_cents?: never
          pay_override_cents?: number | null
          pay_rate_bps?: number | null
          pay_rate_cents?: number | null
          pay_type?: Database["public"]["Enums"]["pay_type"]
          subcontractor_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "job_assignments_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "jobs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "job_assignments_subcontractor_id_fkey"
            columns: ["subcontractor_id"]
            isOneToOne: false
            referencedRelation: "subcontractors"
            referencedColumns: ["id"]
          },
        ]
      }
      job_checklist_items: {
        Row: {
          created_at: string
          done_at: string | null
          done_by: string | null
          id: string
          job_id: string
          label: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          done_at?: string | null
          done_by?: string | null
          id?: string
          job_id: string
          label: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          done_at?: string | null
          done_by?: string | null
          id?: string
          job_id?: string
          label?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "job_checklist_items_done_by_fkey"
            columns: ["done_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "job_checklist_items_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "jobs"
            referencedColumns: ["id"]
          },
        ]
      }
      job_cleaner_notes: {
        Row: {
          created_at: string
          job_id: string
          note: string
          subcontractor_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          job_id: string
          note: string
          subcontractor_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          job_id?: string
          note?: string
          subcontractor_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "job_cleaner_notes_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "jobs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "job_cleaner_notes_subcontractor_id_fkey"
            columns: ["subcontractor_id"]
            isOneToOne: false
            referencedRelation: "subcontractors"
            referencedColumns: ["id"]
          },
        ]
      }
      job_photos: {
        Row: {
          created_at: string
          id: string
          job_id: string
          kind: Database["public"]["Enums"]["job_photo_kind"]
          storage_path: string
          taken_at: string | null
          updated_at: string
          uploaded_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          job_id: string
          kind?: Database["public"]["Enums"]["job_photo_kind"]
          storage_path: string
          taken_at?: string | null
          updated_at?: string
          uploaded_by?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          job_id?: string
          kind?: Database["public"]["Enums"]["job_photo_kind"]
          storage_path?: string
          taken_at?: string | null
          updated_at?: string
          uploaded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "job_photos_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "jobs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "job_photos_uploaded_by_fkey"
            columns: ["uploaded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      job_series: {
        Row: {
          account_id: string | null
          contact_id: string | null
          created_at: string
          default_crew_id: string | null
          duration_minutes: number
          end_date: string | null
          generated_through: string | null
          id: string
          is_active: boolean
          local_start_time: string
          notes: string | null
          price_cents: number
          property_id: string
          recurrence_rule: string
          service_id: string
          start_date: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_id?: string | null
          contact_id?: string | null
          created_at?: string
          default_crew_id?: string | null
          duration_minutes: number
          end_date?: string | null
          generated_through?: string | null
          id?: string
          is_active?: boolean
          local_start_time: string
          notes?: string | null
          price_cents: number
          property_id: string
          recurrence_rule: string
          service_id: string
          start_date: string
          updated_at?: string
        }
        Update: {
          account_id?: string | null
          contact_id?: string | null
          created_at?: string
          default_crew_id?: string | null
          duration_minutes?: number
          end_date?: string | null
          generated_through?: string | null
          id?: string
          is_active?: boolean
          local_start_time?: string
          notes?: string | null
          price_cents?: number
          property_id?: string
          recurrence_rule?: string
          service_id?: string
          start_date?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "job_series_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "job_series_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "job_series_default_crew_id_fkey"
            columns: ["default_crew_id"]
            isOneToOne: false
            referencedRelation: "crews"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "job_series_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "job_series_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
        ]
      }
      jobs: {
        Row: {
          account_id: string | null
          cancellation_reason: string | null
          completed_at: string | null
          completed_by: string | null
          contact_id: string | null
          created_at: string
          crew_id: string | null
          crew_notes: string | null
          external_id: string | null
          ghl_appointment_id: string | null
          id: string
          notes: string | null
          price_cents: number
          project_id: string | null
          property_id: string
          quote_id: string | null
          scheduled_end: string
          scheduled_start: string
          series_id: string | null
          service_id: string
          status: Database["public"]["Enums"]["job_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_id?: string | null
          cancellation_reason?: string | null
          completed_at?: string | null
          completed_by?: string | null
          contact_id?: string | null
          created_at?: string
          crew_id?: string | null
          crew_notes?: string | null
          external_id?: string | null
          ghl_appointment_id?: string | null
          id?: string
          notes?: string | null
          price_cents: number
          project_id?: string | null
          property_id: string
          quote_id?: string | null
          scheduled_end: string
          scheduled_start: string
          series_id?: string | null
          service_id: string
          status?: Database["public"]["Enums"]["job_status"]
          updated_at?: string
        }
        Update: {
          account_id?: string | null
          cancellation_reason?: string | null
          completed_at?: string | null
          completed_by?: string | null
          contact_id?: string | null
          created_at?: string
          crew_id?: string | null
          crew_notes?: string | null
          external_id?: string | null
          ghl_appointment_id?: string | null
          id?: string
          notes?: string | null
          price_cents?: number
          project_id?: string | null
          property_id?: string
          quote_id?: string | null
          scheduled_end?: string
          scheduled_start?: string
          series_id?: string | null
          service_id?: string
          status?: Database["public"]["Enums"]["job_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "jobs_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "jobs_completed_by_fkey"
            columns: ["completed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "jobs_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "jobs_crew_id_fkey"
            columns: ["crew_id"]
            isOneToOne: false
            referencedRelation: "crews"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "jobs_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "jobs_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "jobs_quote_id_fkey"
            columns: ["quote_id"]
            isOneToOne: false
            referencedRelation: "quotes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "jobs_series_id_fkey"
            columns: ["series_id"]
            isOneToOne: false
            referencedRelation: "job_series"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "jobs_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
        ]
      }
      leads: {
        Row: {
          account_id: string | null
          bathrooms: number | null
          bedrooms: number | null
          bid_due_on: string | null
          campaign_id: string | null
          channel: string
          closed_at: string | null
          contact_id: string
          created_at: string
          creative: string | null
          expected_value_cents: number | null
          external_id: string | null
          first_response_at: string | null
          ghl_opportunity_id: string | null
          id: string
          lost_reason: string | null
          next_follow_up_on: string | null
          notes: string | null
          owner_id: string | null
          requested_date: string | null
          service_id: string | null
          service_type: Database["public"]["Enums"]["lead_service_type"] | null
          site_visit_at: string | null
          source: string | null
          sqft: number | null
          stage: Database["public"]["Enums"]["lead_stage"]
          stage_changed_at: string
          updated_at: string
          win_probability_bps: number | null
        }
        ComputedFields: never
        Insert: {
          account_id?: string | null
          bathrooms?: number | null
          bedrooms?: number | null
          bid_due_on?: string | null
          campaign_id?: string | null
          channel?: string
          closed_at?: string | null
          contact_id: string
          created_at?: string
          creative?: string | null
          expected_value_cents?: number | null
          external_id?: string | null
          first_response_at?: string | null
          ghl_opportunity_id?: string | null
          id?: string
          lost_reason?: string | null
          next_follow_up_on?: string | null
          notes?: string | null
          owner_id?: string | null
          requested_date?: string | null
          service_id?: string | null
          service_type?: Database["public"]["Enums"]["lead_service_type"] | null
          site_visit_at?: string | null
          source?: string | null
          sqft?: number | null
          stage?: Database["public"]["Enums"]["lead_stage"]
          stage_changed_at?: string
          updated_at?: string
          win_probability_bps?: number | null
        }
        Update: {
          account_id?: string | null
          bathrooms?: number | null
          bedrooms?: number | null
          bid_due_on?: string | null
          campaign_id?: string | null
          channel?: string
          closed_at?: string | null
          contact_id?: string
          created_at?: string
          creative?: string | null
          expected_value_cents?: number | null
          external_id?: string | null
          first_response_at?: string | null
          ghl_opportunity_id?: string | null
          id?: string
          lost_reason?: string | null
          next_follow_up_on?: string | null
          notes?: string | null
          owner_id?: string | null
          requested_date?: string | null
          service_id?: string | null
          service_type?: Database["public"]["Enums"]["lead_service_type"] | null
          site_visit_at?: string | null
          source?: string | null
          sqft?: number | null
          stage?: Database["public"]["Enums"]["lead_stage"]
          stage_changed_at?: string
          updated_at?: string
          win_probability_bps?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "leads_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leads_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "marketing_campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leads_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leads_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "leads_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
        ]
      }
      marketing_campaigns: {
        Row: {
          budget_cents: number | null
          channel: string
          created_at: string
          end_date: string | null
          external_id: string | null
          id: string
          name: string
          platform: Database["public"]["Enums"]["marketing_platform"]
          start_date: string | null
          status: Database["public"]["Enums"]["campaign_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          budget_cents?: number | null
          channel?: string
          created_at?: string
          end_date?: string | null
          external_id?: string | null
          id?: string
          name: string
          platform: Database["public"]["Enums"]["marketing_platform"]
          start_date?: string | null
          status?: Database["public"]["Enums"]["campaign_status"]
          updated_at?: string
        }
        Update: {
          budget_cents?: number | null
          channel?: string
          created_at?: string
          end_date?: string | null
          external_id?: string | null
          id?: string
          name?: string
          platform?: Database["public"]["Enums"]["marketing_platform"]
          start_date?: string | null
          status?: Database["public"]["Enums"]["campaign_status"]
          updated_at?: string
        }
        Relationships: []
      }
      marketing_daily_stats: {
        Row: {
          campaign_id: string
          channel: string
          clicks: number
          created_at: string
          creative: string | null
          date: string
          id: string
          impressions: number
          leads: number
          spend_cents: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          channel?: string
          clicks?: number
          created_at?: string
          creative?: string | null
          date: string
          id?: string
          impressions?: number
          leads?: number
          spend_cents?: number
          updated_at?: string
        }
        Update: {
          campaign_id?: string
          channel?: string
          clicks?: number
          created_at?: string
          creative?: string | null
          date?: string
          id?: string
          impressions?: number
          leads?: number
          spend_cents?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "marketing_daily_stats_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "marketing_campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      message_log: {
        Row: {
          body: string | null
          contact_id: string | null
          created_at: string
          dedupe_key: string
          ghl_message_id: string | null
          id: string
          invoice_id: string | null
          job_id: string | null
          lead_id: string | null
          outcome: string
          reason: string | null
          sent_at: string | null
          template_key: string
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          contact_id?: string | null
          created_at?: string
          dedupe_key: string
          ghl_message_id?: string | null
          id?: string
          invoice_id?: string | null
          job_id?: string | null
          lead_id?: string | null
          outcome: string
          reason?: string | null
          sent_at?: string | null
          template_key: string
        }
        Update: {
          body?: string | null
          contact_id?: string | null
          created_at?: string
          dedupe_key?: string
          ghl_message_id?: string | null
          id?: string
          invoice_id?: string | null
          job_id?: string | null
          lead_id?: string | null
          outcome?: string
          reason?: string | null
          sent_at?: string | null
          template_key?: string
        }
        Relationships: [
          {
            foreignKeyName: "message_log_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "message_log_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "message_log_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "jobs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "message_log_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "message_log_template_key_fkey"
            columns: ["template_key"]
            isOneToOne: false
            referencedRelation: "message_templates"
            referencedColumns: ["key"]
          },
        ]
      }
      message_templates: {
        Row: {
          body: string
          key: string
          label: string
          mode: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          body: string
          key: string
          label: string
          mode?: string
          updated_at?: string
        }
        Update: {
          body?: string
          key?: string
          label?: string
          mode?: string
          updated_at?: string
        }
        Relationships: []
      }
      opt_outs: {
        Row: {
          channel: Database["public"]["Enums"]["opt_out_channel"]
          created_at: string
          id: string
          opted_out_at: string
          reason: string | null
          source: Database["public"]["Enums"]["opt_out_source"]
          updated_at: string
          value: string
        }
        ComputedFields: never
        Insert: {
          channel: Database["public"]["Enums"]["opt_out_channel"]
          created_at?: string
          id?: string
          opted_out_at?: string
          reason?: string | null
          source?: Database["public"]["Enums"]["opt_out_source"]
          updated_at?: string
          value: string
        }
        Update: {
          channel?: Database["public"]["Enums"]["opt_out_channel"]
          created_at?: string
          id?: string
          opted_out_at?: string
          reason?: string | null
          source?: Database["public"]["Enums"]["opt_out_source"]
          updated_at?: string
          value?: string
        }
        Relationships: []
      }
      payment_methods: {
        Row: {
          account_id: string | null
          brand: string | null
          contact_id: string | null
          created_at: string
          exp_month: number | null
          exp_year: number | null
          id: string
          is_default: boolean
          last4: string | null
          stripe_payment_method_id: string
        }
        ComputedFields: never
        Insert: {
          account_id?: string | null
          brand?: string | null
          contact_id?: string | null
          created_at?: string
          exp_month?: number | null
          exp_year?: number | null
          id?: string
          is_default?: boolean
          last4?: string | null
          stripe_payment_method_id: string
        }
        Update: {
          account_id?: string | null
          brand?: string | null
          contact_id?: string | null
          created_at?: string
          exp_month?: number | null
          exp_year?: number | null
          id?: string
          is_default?: boolean
          last4?: string | null
          stripe_payment_method_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_methods_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_methods_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
        ]
      }
      payments: {
        Row: {
          amount_cents: number
          created_at: string
          id: string
          invoice_id: string
          method: Database["public"]["Enums"]["payment_method"]
          notes: string | null
          received_at: string | null
          recorded_by: string | null
          reference: string | null
          refunded_at: string | null
          request_id: string | null
          source: string
          status: Database["public"]["Enums"]["payment_status"]
          stripe_charge_id: string | null
          stripe_checkout_session_id: string | null
          stripe_payment_intent_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount_cents: number
          created_at?: string
          id?: string
          invoice_id: string
          method?: Database["public"]["Enums"]["payment_method"]
          notes?: string | null
          received_at?: string | null
          recorded_by?: string | null
          reference?: string | null
          refunded_at?: string | null
          request_id?: string | null
          source?: string
          status?: Database["public"]["Enums"]["payment_status"]
          stripe_charge_id?: string | null
          stripe_checkout_session_id?: string | null
          stripe_payment_intent_id?: string | null
          updated_at?: string
        }
        Update: {
          amount_cents?: number
          created_at?: string
          id?: string
          invoice_id?: string
          method?: Database["public"]["Enums"]["payment_method"]
          notes?: string | null
          received_at?: string | null
          recorded_by?: string | null
          reference?: string | null
          refunded_at?: string | null
          request_id?: string | null
          source?: string
          status?: Database["public"]["Enums"]["payment_status"]
          stripe_charge_id?: string | null
          stripe_checkout_session_id?: string | null
          stripe_payment_intent_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "payments_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_recorded_by_fkey"
            columns: ["recorded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      payout_items: {
        Row: {
          amount_cents: number
          created_at: string
          id: string
          job_assignment_id: string
          payout_id: string
          updated_at: string
          voided: boolean
        }
        ComputedFields: never
        Insert: {
          amount_cents: number
          created_at?: string
          id?: string
          job_assignment_id: string
          payout_id: string
          updated_at?: string
          voided?: boolean
        }
        Update: {
          amount_cents?: number
          created_at?: string
          id?: string
          job_assignment_id?: string
          payout_id?: string
          updated_at?: string
          voided?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "payout_items_job_assignment_id_fkey"
            columns: ["job_assignment_id"]
            isOneToOne: false
            referencedRelation: "job_assignments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payout_items_payout_id_fkey"
            columns: ["payout_id"]
            isOneToOne: false
            referencedRelation: "payouts"
            referencedColumns: ["id"]
          },
        ]
      }
      payouts: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          created_at: string
          id: string
          notes: string | null
          paid_at: string | null
          paid_method: Database["public"]["Enums"]["payment_method"] | null
          paid_reference: string | null
          payout_vendor_ref: string | null
          period_end: string
          period_start: string
          status: Database["public"]["Enums"]["payout_status"]
          subcontractor_id: string
          total_cents: number
          updated_at: string
          void_reason: string | null
          voided_at: string | null
          voided_by: string | null
        }
        ComputedFields: never
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          id?: string
          notes?: string | null
          paid_at?: string | null
          paid_method?: Database["public"]["Enums"]["payment_method"] | null
          paid_reference?: string | null
          payout_vendor_ref?: string | null
          period_end: string
          period_start: string
          status?: Database["public"]["Enums"]["payout_status"]
          subcontractor_id: string
          total_cents?: number
          updated_at?: string
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          id?: string
          notes?: string | null
          paid_at?: string | null
          paid_method?: Database["public"]["Enums"]["payment_method"] | null
          paid_reference?: string | null
          payout_vendor_ref?: string | null
          period_end?: string
          period_start?: string
          status?: Database["public"]["Enums"]["payout_status"]
          subcontractor_id?: string
          total_cents?: number
          updated_at?: string
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "payouts_approved_by_fkey"
            columns: ["approved_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "payouts_subcontractor_id_fkey"
            columns: ["subcontractor_id"]
            isOneToOne: false
            referencedRelation: "subcontractors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payouts_voided_by_fkey"
            columns: ["voided_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      pricing_rules: {
        Row: {
          confirmed_at: string | null
          contingency_bps: number
          crew_size_default: number
          id: boolean
          labor_rate_cents: number
          margin_floor_bps: number
          margin_target_bps: number
          materials_bps: number
          minimum_project_cents: number
          rush_multiplier_bps: number
          selling_rate_cents: number
          travel_cents: number
          updated_at: string
          updated_by: string | null
          version: number
        }
        ComputedFields: never
        Insert: {
          confirmed_at?: string | null
          contingency_bps?: number
          crew_size_default?: number
          id?: boolean
          labor_rate_cents?: number
          margin_floor_bps?: number
          margin_target_bps?: number
          materials_bps?: number
          minimum_project_cents?: number
          rush_multiplier_bps?: number
          selling_rate_cents?: number
          travel_cents?: number
          updated_at?: string
          updated_by?: string | null
          version?: number
        }
        Update: {
          confirmed_at?: string | null
          contingency_bps?: number
          crew_size_default?: number
          id?: boolean
          labor_rate_cents?: number
          margin_floor_bps?: number
          margin_target_bps?: number
          materials_bps?: number
          minimum_project_cents?: number
          rush_multiplier_bps?: number
          selling_rate_cents?: number
          travel_cents?: number
          updated_at?: string
          updated_by?: string | null
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "pricing_rules_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      pricing_space_rates: {
        Row: {
          productivity_sqft_per_hour: number
          rate_per_ksqft_cents: number
          space_type: string
        }
        ComputedFields: never
        Insert: {
          productivity_sqft_per_hour: number
          rate_per_ksqft_cents: number
          space_type: string
        }
        Update: {
          productivity_sqft_per_hour?: number
          rate_per_ksqft_cents?: number
          space_type?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          full_name: string
          is_active: boolean
          phone: string | null
          role: Database["public"]["Enums"]["app_role"]
          subcontractor_id: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          full_name: string
          is_active?: boolean
          phone?: string | null
          role: Database["public"]["Enums"]["app_role"]
          subcontractor_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          full_name?: string
          is_active?: boolean
          phone?: string | null
          role?: Database["public"]["Enums"]["app_role"]
          subcontractor_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_subcontractor_id_fkey"
            columns: ["subcontractor_id"]
            isOneToOne: true
            referencedRelation: "subcontractors"
            referencedColumns: ["id"]
          },
        ]
      }
      projects: {
        Row: {
          account_id: string
          bid_id: string
          bid_version: number
          coi_override_reason: string | null
          completed_at: string | null
          contact_id: string | null
          contract_cents: number
          created_at: string
          created_by: string | null
          deposit_bps: number
          ends_on: string | null
          estimated_cost_cents: number
          estimated_margin_bps: number
          id: string
          lead_id: string
          notes: string | null
          project_number: number
          property_id: string
          starts_on: string | null
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          bid_id: string
          bid_version: number
          coi_override_reason?: string | null
          completed_at?: string | null
          contact_id?: string | null
          contract_cents: number
          created_at?: string
          created_by?: string | null
          deposit_bps?: number
          ends_on?: string | null
          estimated_cost_cents: number
          estimated_margin_bps: number
          id?: string
          lead_id: string
          notes?: string | null
          project_number?: never
          property_id: string
          starts_on?: string | null
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          account_id?: string
          bid_id?: string
          bid_version?: number
          coi_override_reason?: string | null
          completed_at?: string | null
          contact_id?: string | null
          contract_cents?: number
          created_at?: string
          created_by?: string | null
          deposit_bps?: number
          ends_on?: string | null
          estimated_cost_cents?: number
          estimated_margin_bps?: number
          id?: string
          lead_id?: string
          notes?: string | null
          project_number?: never
          property_id?: string
          starts_on?: string | null
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "projects_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "projects_bid_id_fkey"
            columns: ["bid_id"]
            isOneToOne: true
            referencedRelation: "bids"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "projects_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "projects_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "projects_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "projects_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
        ]
      }
      properties: {
        Row: {
          access_instructions: string | null
          account_id: string | null
          address_line1: string
          address_line2: string | null
          bathrooms: number | null
          bedrooms: number | null
          borough: Database["public"]["Enums"]["borough"] | null
          city: string | null
          contact_id: string | null
          created_at: string
          id: string
          is_active: boolean
          label: string | null
          sqft: number | null
          state: string | null
          updated_at: string
          zip: string
        }
        ComputedFields: never
        Insert: {
          access_instructions?: string | null
          account_id?: string | null
          address_line1: string
          address_line2?: string | null
          bathrooms?: number | null
          bedrooms?: number | null
          borough?: Database["public"]["Enums"]["borough"] | null
          city?: string | null
          contact_id?: string | null
          created_at?: string
          id?: string
          is_active?: boolean
          label?: string | null
          sqft?: number | null
          state?: string | null
          updated_at?: string
          zip: string
        }
        Update: {
          access_instructions?: string | null
          account_id?: string | null
          address_line1?: string
          address_line2?: string | null
          bathrooms?: number | null
          bedrooms?: number | null
          borough?: Database["public"]["Enums"]["borough"] | null
          city?: string | null
          contact_id?: string | null
          created_at?: string
          id?: string
          is_active?: boolean
          label?: string | null
          sqft?: number | null
          state?: string | null
          updated_at?: string
          zip?: string
        }
        Relationships: [
          {
            foreignKeyName: "properties_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "properties_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
        ]
      }
      quote_items: {
        Row: {
          created_at: string
          description: string
          id: string
          line_total_cents: number | null
          quantity: number
          quote_id: string
          service_id: string | null
          sort_order: number
          unit_price_cents: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description: string
          id?: string
          line_total_cents?: never
          quantity?: number
          quote_id: string
          service_id?: string | null
          sort_order?: number
          unit_price_cents: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string
          id?: string
          line_total_cents?: never
          quantity?: number
          quote_id?: string
          service_id?: string | null
          sort_order?: number
          unit_price_cents?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "quote_items_quote_id_fkey"
            columns: ["quote_id"]
            isOneToOne: false
            referencedRelation: "quotes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quote_items_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
        ]
      }
      quotes: {
        Row: {
          accepted_at: string | null
          account_id: string | null
          contact_id: string | null
          created_at: string
          created_by: string | null
          declined_at: string | null
          discount_cents: number
          id: string
          lead_id: string | null
          notes: string | null
          property_id: string | null
          quote_number: number
          sent_at: string | null
          status: Database["public"]["Enums"]["quote_status"]
          subtotal_cents: number
          tax_cents: number
          total_cents: number | null
          updated_at: string
          valid_until: string | null
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          account_id?: string | null
          contact_id?: string | null
          created_at?: string
          created_by?: string | null
          declined_at?: string | null
          discount_cents?: number
          id?: string
          lead_id?: string | null
          notes?: string | null
          property_id?: string | null
          quote_number?: never
          sent_at?: string | null
          status?: Database["public"]["Enums"]["quote_status"]
          subtotal_cents?: number
          tax_cents?: number
          total_cents?: never
          updated_at?: string
          valid_until?: string | null
        }
        Update: {
          accepted_at?: string | null
          account_id?: string | null
          contact_id?: string | null
          created_at?: string
          created_by?: string | null
          declined_at?: string | null
          discount_cents?: number
          id?: string
          lead_id?: string | null
          notes?: string | null
          property_id?: string | null
          quote_number?: never
          sent_at?: string | null
          status?: Database["public"]["Enums"]["quote_status"]
          subtotal_cents?: number
          tax_cents?: number
          total_cents?: never
          updated_at?: string
          valid_until?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "quotes_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quotes_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quotes_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "quotes_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quotes_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
        ]
      }
      refunds: {
        Row: {
          amount_cents: number
          created_at: string
          id: string
          payment_id: string
          reason: string | null
          recorded_by: string | null
          request_id: string | null
          source: string
          stripe_refund_id: string | null
        }
        ComputedFields: never
        Insert: {
          amount_cents: number
          created_at?: string
          id?: string
          payment_id: string
          reason?: string | null
          recorded_by?: string | null
          request_id?: string | null
          source?: string
          stripe_refund_id?: string | null
        }
        Update: {
          amount_cents?: number
          created_at?: string
          id?: string
          payment_id?: string
          reason?: string | null
          recorded_by?: string | null
          request_id?: string | null
          source?: string
          stripe_refund_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "refunds_payment_id_fkey"
            columns: ["payment_id"]
            isOneToOne: false
            referencedRelation: "payments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "refunds_recorded_by_fkey"
            columns: ["recorded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      residential_addons: {
        Row: {
          active: boolean
          key: string
          label: string
          minutes: number
          price_cents: number
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          key: string
          label: string
          minutes?: number
          price_cents: number
          sort_order?: number
        }
        Update: {
          active?: boolean
          key?: string
          label?: string
          minutes?: number
          price_cents?: number
          sort_order?: number
        }
        Relationships: []
      }
      residential_pricing: {
        Row: {
          base_cents: number
          base_minutes: number
          confirmed_at: string | null
          deep_bps: number
          discount_biweekly_bps: number
          discount_monthly_bps: number
          discount_weekly_bps: number
          id: boolean
          late_cancel_fee_cents: number
          late_cancel_hours: number
          minimum_visit_cents: number
          move_out_bps: number
          per_100_sqft_cents: number
          per_100_sqft_minutes: number
          per_bathroom_cents: number
          per_bathroom_minutes: number
          per_bedroom_cents: number
          per_bedroom_minutes: number
          post_renovation_bps: number
          standard_bps: number
          updated_at: string
          updated_by: string | null
          version: number
        }
        ComputedFields: never
        Insert: {
          base_cents?: number
          base_minutes?: number
          confirmed_at?: string | null
          deep_bps?: number
          discount_biweekly_bps?: number
          discount_monthly_bps?: number
          discount_weekly_bps?: number
          id?: boolean
          late_cancel_fee_cents?: number
          late_cancel_hours?: number
          minimum_visit_cents?: number
          move_out_bps?: number
          per_100_sqft_cents?: number
          per_100_sqft_minutes?: number
          per_bathroom_cents?: number
          per_bathroom_minutes?: number
          per_bedroom_cents?: number
          per_bedroom_minutes?: number
          post_renovation_bps?: number
          standard_bps?: number
          updated_at?: string
          updated_by?: string | null
          version?: number
        }
        Update: {
          base_cents?: number
          base_minutes?: number
          confirmed_at?: string | null
          deep_bps?: number
          discount_biweekly_bps?: number
          discount_monthly_bps?: number
          discount_weekly_bps?: number
          id?: boolean
          late_cancel_fee_cents?: number
          late_cancel_hours?: number
          minimum_visit_cents?: number
          move_out_bps?: number
          per_100_sqft_cents?: number
          per_100_sqft_minutes?: number
          per_bathroom_cents?: number
          per_bathroom_minutes?: number
          per_bedroom_cents?: number
          per_bedroom_minutes?: number
          post_renovation_bps?: number
          standard_bps?: number
          updated_at?: string
          updated_by?: string | null
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "residential_pricing_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      scheduled_tasks: {
        Row: {
          attempts: number
          automation_run_id: string | null
          completed_at: string | null
          created_at: string
          dedupe_key: string | null
          id: string
          kind: string
          last_error: string | null
          locked_until: string | null
          max_attempts: number
          payload: NonNullable<Json>
          run_at: string
          status: Database["public"]["Enums"]["task_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          automation_run_id?: string | null
          completed_at?: string | null
          created_at?: string
          dedupe_key?: string | null
          id?: string
          kind: string
          last_error?: string | null
          locked_until?: string | null
          max_attempts?: number
          payload?: NonNullable<Json>
          run_at?: string
          status?: Database["public"]["Enums"]["task_status"]
          updated_at?: string
        }
        Update: {
          attempts?: number
          automation_run_id?: string | null
          completed_at?: string | null
          created_at?: string
          dedupe_key?: string | null
          id?: string
          kind?: string
          last_error?: string | null
          locked_until?: string | null
          max_attempts?: number
          payload?: NonNullable<Json>
          run_at?: string
          status?: Database["public"]["Enums"]["task_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "scheduled_tasks_automation_run_id_fkey"
            columns: ["automation_run_id"]
            isOneToOne: false
            referencedRelation: "automation_runs"
            referencedColumns: ["id"]
          },
        ]
      }
      service_checklist_items: {
        Row: {
          created_at: string
          id: string
          label: string
          service_id: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          label: string
          service_id: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          label?: string
          service_id?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "service_checklist_items_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
        ]
      }
      services: {
        Row: {
          base_price_cents: number
          created_at: string
          default_duration_minutes: number
          description: string | null
          id: string
          is_active: boolean
          name: string
          pricing_model: Database["public"]["Enums"]["pricing_model"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          base_price_cents: number
          created_at?: string
          default_duration_minutes: number
          description?: string | null
          id?: string
          is_active?: boolean
          name: string
          pricing_model?: Database["public"]["Enums"]["pricing_model"]
          updated_at?: string
        }
        Update: {
          base_price_cents?: number
          created_at?: string
          default_duration_minutes?: number
          description?: string | null
          id?: string
          is_active?: boolean
          name?: string
          pricing_model?: Database["public"]["Enums"]["pricing_model"]
          updated_at?: string
        }
        Relationships: []
      }
      subcontractor_documents: {
        Row: {
          created_at: string
          expires_on: string | null
          id: string
          storage_path: string
          subcontractor_id: string
          type: Database["public"]["Enums"]["subcontractor_document_type"]
          updated_at: string
          uploaded_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_on?: string | null
          id?: string
          storage_path: string
          subcontractor_id: string
          type: Database["public"]["Enums"]["subcontractor_document_type"]
          updated_at?: string
          uploaded_by?: string | null
        }
        Update: {
          created_at?: string
          expires_on?: string | null
          id?: string
          storage_path?: string
          subcontractor_id?: string
          type?: Database["public"]["Enums"]["subcontractor_document_type"]
          updated_at?: string
          uploaded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "subcontractor_documents_subcontractor_id_fkey"
            columns: ["subcontractor_id"]
            isOneToOne: false
            referencedRelation: "subcontractors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subcontractor_documents_uploaded_by_fkey"
            columns: ["uploaded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      subcontractors: {
        Row: {
          boroughs_served: Database["public"]["Enums"]["borough"][]
          business_entity: Database["public"]["Enums"]["business_entity"]
          coi_expires_on: string | null
          created_at: string
          display_name: string
          email: string | null
          id: string
          legal_name: string | null
          notes: string | null
          pay_rate_bps: number | null
          pay_rate_cents: number | null
          pay_type: Database["public"]["Enums"]["pay_type"]
          payout_vendor_ref: string | null
          phone: string | null
          status: Database["public"]["Enums"]["subcontractor_status"]
          updated_at: string
          w9_received_at: string | null
        }
        ComputedFields: never
        Insert: {
          boroughs_served?: Database["public"]["Enums"]["borough"][]
          business_entity?: Database["public"]["Enums"]["business_entity"]
          coi_expires_on?: string | null
          created_at?: string
          display_name: string
          email?: string | null
          id?: string
          legal_name?: string | null
          notes?: string | null
          pay_rate_bps?: number | null
          pay_rate_cents?: number | null
          pay_type?: Database["public"]["Enums"]["pay_type"]
          payout_vendor_ref?: string | null
          phone?: string | null
          status?: Database["public"]["Enums"]["subcontractor_status"]
          updated_at?: string
          w9_received_at?: string | null
        }
        Update: {
          boroughs_served?: Database["public"]["Enums"]["borough"][]
          business_entity?: Database["public"]["Enums"]["business_entity"]
          coi_expires_on?: string | null
          created_at?: string
          display_name?: string
          email?: string | null
          id?: string
          legal_name?: string | null
          notes?: string | null
          pay_rate_bps?: number | null
          pay_rate_cents?: number | null
          pay_type?: Database["public"]["Enums"]["pay_type"]
          payout_vendor_ref?: string | null
          phone?: string | null
          status?: Database["public"]["Enums"]["subcontractor_status"]
          updated_at?: string
          w9_received_at?: string | null
        }
        Relationships: []
      }
      sync_queue: {
        Row: {
          attempts: number
          completed_at: string | null
          created_at: string
          direction: Database["public"]["Enums"]["sync_direction"]
          entity_id: string | null
          entity_type: string
          id: string
          last_error: string | null
          locked_until: string | null
          max_attempts: number
          next_attempt_at: string
          operation: string
          payload: NonNullable<Json>
          provider: string
          status: Database["public"]["Enums"]["sync_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          completed_at?: string | null
          created_at?: string
          direction: Database["public"]["Enums"]["sync_direction"]
          entity_id?: string | null
          entity_type: string
          id?: string
          last_error?: string | null
          locked_until?: string | null
          max_attempts?: number
          next_attempt_at?: string
          operation: string
          payload?: NonNullable<Json>
          provider: string
          status?: Database["public"]["Enums"]["sync_status"]
          updated_at?: string
        }
        Update: {
          attempts?: number
          completed_at?: string | null
          created_at?: string
          direction?: Database["public"]["Enums"]["sync_direction"]
          entity_id?: string | null
          entity_type?: string
          id?: string
          last_error?: string | null
          locked_until?: string | null
          max_attempts?: number
          next_attempt_at?: string
          operation?: string
          payload?: NonNullable<Json>
          provider?: string
          status?: Database["public"]["Enums"]["sync_status"]
          updated_at?: string
        }
        Relationships: []
      }
      user_preferences: {
        Row: {
          created_at: string
          direction: string
          theme: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          direction?: string
          theme?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          direction?: string
          theme?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      vendors: {
        Row: {
          category: Database["public"]["Enums"]["expense_category"] | null
          created_at: string
          email: string | null
          id: string
          is_active: boolean
          name: string
          notes: string | null
          phone: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category?: Database["public"]["Enums"]["expense_category"] | null
          created_at?: string
          email?: string | null
          id?: string
          is_active?: boolean
          name: string
          notes?: string | null
          phone?: string | null
          updated_at?: string
        }
        Update: {
          category?: Database["public"]["Enums"]["expense_category"] | null
          created_at?: string
          email?: string | null
          id?: string
          is_active?: boolean
          name?: string
          notes?: string | null
          phone?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      webhook_events: {
        Row: {
          error: string | null
          event_id: string
          id: string
          payload_hash: string
          processed_at: string | null
          provider: string
          received_at: string
          status: string
        }
        ComputedFields: never
        Insert: {
          error?: string | null
          event_id: string
          id?: string
          payload_hash: string
          processed_at?: string | null
          provider: string
          received_at?: string
          status?: string
        }
        Update: {
          error?: string | null
          event_id?: string
          id?: string
          payload_hash?: string
          processed_at?: string | null
          provider?: string
          received_at?: string
          status?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      add_growth_decision: {
        Args: {
          p_date: string
          p_decision: string
          p_kind: string
          p_note: string
        }
        Returns: string
      }
      ai_fail: {
        Args: { p_detail?: string; p_usage_id: string }
        Returns: undefined
      }
      ai_reserve: {
        Args: {
          p_actor_id: string
          p_actor_type: string
          p_est_micros: number
          p_feature: string
          p_model: string
          p_provider: string
          p_run_id?: string
        }
        Returns: Json
      }
      ai_settle: {
        Args: {
          p_cache_write: number
          p_cached: number
          p_cost_micros: number
          p_input: number
          p_output: number
          p_usage_id: string
        }
        Returns: undefined
      }
      ai_usage_summary: { Args: Record<PropertyKey, never>; Returns: Json }
      approve_payout: {
        Args: { p_expected_updated_at: string; p_payout_id: string }
        Returns: string
      }
      assign_project_day: {
        Args: {
          p_expected_updated_at: string
          p_job_id: string
          p_override_reason?: string
          p_pay_cents?: number
          p_subcontractor_ids: string[]
        }
        Returns: string
      }
      build_payout_drafts: {
        Args: { p_subcontractor_id?: string; p_week_start: string }
        Returns: Json
      }
      card_request_for_token: { Args: { p_token: string }; Returns: Json }
      claim_scheduled_tasks: {
        Args: { p_limit?: number; p_lock_seconds?: number }
        Returns: {
          attempts: number
          automation_run_id: string | null
          completed_at: string | null
          created_at: string
          dedupe_key: string | null
          id: string
          kind: string
          last_error: string | null
          locked_until: string | null
          max_attempts: number
          payload: NonNullable<Json>
          run_at: string
          status: Database["public"]["Enums"]["task_status"]
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "scheduled_tasks"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      claim_sync_queue: {
        Args: { p_limit?: number; p_lock_seconds?: number }
        Returns: {
          attempts: number
          completed_at: string | null
          created_at: string
          direction: Database["public"]["Enums"]["sync_direction"]
          entity_id: string | null
          entity_type: string
          id: string
          last_error: string | null
          locked_until: string | null
          max_attempts: number
          next_attempt_at: string
          operation: string
          payload: NonNullable<Json>
          provider: string
          status: Database["public"]["Enums"]["sync_status"]
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "sync_queue"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      clear_invoice_collected: {
        Args: { p_invoice_id: string }
        Returns: undefined
      }
      commercial_goal_inputs: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      complete_job: { Args: { p_job_id: string }; Returns: undefined }
      contractor_1099_summary: {
        Args: { p_year: number }
        Returns: {
          approved_cents: number
          business_entity: Database["public"]["Enums"]["business_entity"]
          display_name: string
          legal_name: string
          paid_cents: number
          payout_count: number
          status: Database["public"]["Enums"]["subcontractor_status"]
          subcontractor_id: string
          w9_received_at: string
        }[]
      }
      convert_lead: {
        Args: {
          p_company_name?: string
          p_expected_updated_at: string
          p_lead_id: string
        }
        Returns: Json
      }
      create_ad_campaign: {
        Args: {
          p_channel?: string
          p_name: string
          p_platform: Database["public"]["Enums"]["marketing_platform"]
        }
        Returns: string
      }
      create_booking: {
        Args: {
          p_access_notes?: string
          p_addon_keys: string[]
          p_addons_cents: number
          p_address_line1: string
          p_address_line2?: string
          p_baths_halves: number
          p_beds: number
          p_clean_type: string
          p_cleaning_cents: number
          p_consent?: boolean
          p_consent_version?: string
          p_consent_wording?: string
          p_email: string
          p_first_name: string
          p_first_visit_cents: number
          p_frequency: string
          p_ip_hash?: string
          p_last_name: string
          p_minutes: number
          p_page?: string
          p_phone: string
          p_pricing_version: number
          p_quote_lines: Json
          p_recurring_cents: number
          p_sqft: number
          p_start_at: string
          p_terms_version: string
          p_terms_wording: string
          p_utm?: Json
          p_zip: string
        }
        Returns: Json
      }
      create_card_request: {
        Args: { p_account_id?: string; p_contact_id?: string }
        Returns: string
      }
      create_invoice_from_job: { Args: { p_job_id: string }; Returns: string }
      create_invoice_from_quote: {
        Args: { p_quote_id: string }
        Returns: string
      }
      create_lead: {
        Args: {
          p_address_line1?: string
          p_allow_duplicate?: boolean
          p_borough?: Database["public"]["Enums"]["borough"]
          p_contact_id?: string
          p_email: string
          p_first_name: string
          p_last_name: string
          p_next_follow_up_on?: string
          p_notes?: string
          p_owner_id?: string
          p_phone: string
          p_service_type: Database["public"]["Enums"]["lead_service_type"]
          p_source: string
          p_zip?: string
        }
        Returns: Json
      }
      create_project_from_bid: {
        Args: {
          p_bid_id: string
          p_deposit_bps?: number
          p_ends_on?: string
          p_expected_updated_at: string
          p_starts_on?: string
          p_title?: string
        }
        Returns: Json
      }
      create_project_invoice: {
        Args: {
          p_amount_cents?: number
          p_milestone: string
          p_project_id: string
        }
        Returns: string
      }
      crew_me: {
        Args: Record<PropertyKey, never>
        Returns: {
          coi_expires_on: string
          display_name: string
        }[]
      }
      crew_payouts: { Args: Record<PropertyKey, never>; Returns: Json }
      crew_visit_detail: { Args: { p_job_id: string }; Returns: Json }
      crew_visits: {
        Args: { p_from?: string; p_to?: string }
        Returns: {
          access_instructions: string
          address_line1: string
          address_line2: string
          borough: Database["public"]["Enums"]["borough"]
          checklist_done: number
          checklist_total: number
          client_name: string
          crew_notes: string
          job_id: string
          my_pay_cents: number
          pay_pending: boolean
          photo_count: number
          scheduled_end: string
          scheduled_start: string
          service_name: string
          status: Database["public"]["Enums"]["job_status"]
          teammates: string[]
          zip: string
        }[]
      }
      daily_revenue: { Args: { p_days?: number }; Returns: Json }
      default_card_for_invoice: {
        Args: { p_invoice_id: string }
        Returns: Json
      }
      delete_ad_spend: { Args: { p_id: string }; Returns: undefined }
      delete_ai_budget: {
        Args: { p_key: string; p_scope: string }
        Returns: undefined
      }
      delete_board_session: { Args: { p_id: string }; Returns: undefined }
      delete_expense: { Args: { p_id: string }; Returns: undefined }
      delete_growth_decision: { Args: { p_id: string }; Returns: undefined }
      delete_invoice_draft: {
        Args: { p_invoice_id: string }
        Returns: undefined
      }
      delete_payout_draft: { Args: { p_payout_id: string }; Returns: undefined }
      delete_project_cost: { Args: { p_id: string }; Returns: undefined }
      demo_data_present: { Args: Record<PropertyKey, never>; Returns: boolean }
      finance_summary: {
        Args: { p_months?: number }
        Returns: {
          collected_cents: number
          margin_cents: number
          month_start: string
          outstanding_cents: number
          payouts_cents: number
          revenue_cents: number
        }[]
      }
      find_lead_duplicates: {
        Args: { p_email: string; p_exclude_contact?: string; p_phone: string }
        Returns: {
          contact_id: string
          email: string
          matched: string[]
          name: string
          open_lead_id: string
          open_lead_stage: Database["public"]["Enums"]["lead_stage"]
          phone: string
        }[]
      }
      get_integration_secret: { Args: { p_provider: string }; Returns: string }
      ghl_apply_stage: {
        Args: {
          p_lost_reason?: string
          p_opportunity_id: string
          p_stage: string
        }
        Returns: Json
      }
      ghl_can_text: { Args: { p_contact: string }; Returns: string }
      ghl_claim_message: {
        Args: {
          p_body: string
          p_contact: string
          p_dedupe: string
          p_dry_run: boolean
          p_invoice?: string
          p_job?: string
          p_lead?: string
          p_template: string
        }
        Returns: Json
      }
      ghl_claim_queue: {
        Args: { p_limit?: number; p_lock_seconds?: number }
        Returns: {
          attempts: number
          completed_at: string | null
          created_at: string
          direction: Database["public"]["Enums"]["sync_direction"]
          entity_id: string | null
          entity_type: string
          id: string
          last_error: string | null
          locked_until: string | null
          max_attempts: number
          next_attempt_at: string
          operation: string
          payload: NonNullable<Json>
          provider: string
          status: Database["public"]["Enums"]["sync_status"]
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "sync_queue"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      ghl_due_messages: {
        Args: { p_now?: string }
        Returns: {
          contact_id: string
          dedupe_key: string
          event_at: string
          first_name: string
          ghl_contact_id: string
          invoice_id: string
          job_id: string
          lead_id: string
          pay_token: string
          template_key: string
        }[]
      }
      ghl_finish_message: {
        Args: {
          p_error?: string
          p_ghl_message_id?: string
          p_id: string
          p_outcome: string
        }
        Returns: undefined
      }
      ghl_log_appointment: {
        Args: {
          p_appointment_id: string
          p_end: string
          p_ghl_contact_id: string
          p_start: string
          p_status: string
        }
        Returns: Json
      }
      ghl_log_message: {
        Args: {
          p_at: string
          p_automated?: boolean
          p_body: string
          p_direction: string
          p_ghl_contact_id: string
          p_message_id: string
        }
        Returns: Json
      }
      ghl_queue_defer: {
        Args: { p_id: string; p_until: string }
        Returns: undefined
      }
      ghl_queue_done: {
        Args: { p_id: string; p_note?: string }
        Returns: undefined
      }
      ghl_queue_fail: {
        Args: { p_error: string; p_id: string }
        Returns: string
      }
      ghl_refresh_contact: {
        Args: {
          p_dnd?: boolean
          p_email?: string
          p_ghl_contact_id: string
          p_phone?: string
          p_sms_consent?: boolean
        }
        Returns: boolean
      }
      ghl_send_counts: {
        Args: { p_contact: string; p_now?: string }
        Returns: Json
      }
      ghl_sync_status: { Args: Record<PropertyKey, never>; Returns: Json }
      ghl_touch: {
        Args: { p_note?: string; p_what: string }
        Returns: undefined
      }
      ghl_upsert_lead: {
        Args: {
          p_dnd?: boolean
          p_email: string
          p_first_name: string
          p_ghl_contact_id: string
          p_last_name: string
          p_opportunity_id?: string
          p_phone: string
          p_service_type?: string
          p_sms_consent?: boolean
          p_source?: string
          p_utm?: Json
        }
        Returns: Json
      }
      growth_inputs: { Args: Record<PropertyKey, never>; Returns: Json }
      growth_inputs_for_bots: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      home_pricing_snapshot: { Args: Record<PropertyKey, never>; Returns: Json }
      intake_lead: {
        Args: {
          p_borough?: Database["public"]["Enums"]["borough"]
          p_consent?: boolean
          p_consent_version?: string
          p_consent_wording?: string
          p_email: string
          p_first_name: string
          p_ip_hash?: string
          p_last_name: string
          p_page?: string
          p_phone: string
          p_service_type: Database["public"]["Enums"]["lead_service_type"]
          p_utm?: Json
          p_zip?: string
        }
        Returns: Json
      }
      intake_rate_hit: {
        Args: { p_key: string; p_limit: number; p_window_seconds: number }
        Returns: boolean
      }
      invoice_for_pay_token: { Args: { p_token: string }; Returns: Json }
      lead_conversion_by_source: {
        Args: { p_from: string; p_to: string }
        Returns: {
          booked: number
          conversion_bps: number
          leads: number
          lost: number
          open: number
          source: string
        }[]
      }
      log_board_decision: {
        Args: { p_action_index: number; p_session_id: string }
        Returns: string
      }
      mark_invoice_collected: {
        Args: { p_invoice_id: string; p_note: string }
        Returns: undefined
      }
      mark_overdue_invoices: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      mark_payout_paid: {
        Args: {
          p_method: Database["public"]["Enums"]["payment_method"]
          p_paid_on?: string
          p_payout_id: string
          p_reference: string
        }
        Returns: undefined
      }
      move_lead_stage: {
        Args: {
          p_expected_updated_at: string
          p_lead_id: string
          p_lost_reason?: string
          p_stage: Database["public"]["Enums"]["lead_stage"]
        }
        Returns: string
      }
      my_jobs: {
        Args: { p_from?: string; p_to?: string }
        Returns: {
          access_instructions: string
          address_line1: string
          address_line2: string
          borough: Database["public"]["Enums"]["borough"]
          client_name: string
          crew_notes: string
          job_id: string
          photo_count: number
          scheduled_end: string
          scheduled_start: string
          service_name: string
          status: Database["public"]["Enums"]["job_status"]
          zip: string
        }[]
      }
      payout_candidates: {
        Args: { p_subcontractor_id?: string; p_week_start?: string }
        Returns: {
          assignment_id: string
          client_name: string
          completed_on: string
          invoice_balance_cents: number
          invoice_collected: boolean
          invoice_id: string
          invoice_number: number
          invoice_status: Database["public"]["Enums"]["invoice_status"]
          job_id: string
          pay_cents: number
          payout_id: string
          payout_status: Database["public"]["Enums"]["payout_status"]
          reason_code: string
          service_name: string
          subcontractor_id: string
          subcontractor_name: string
        }[]
      }
      pricing_rules_snapshot: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      public_booking_context: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      public_intake_context: { Args: Record<PropertyKey, never>; Returns: Json }
      reassign_job: {
        Args: {
          p_crew_id: string
          p_end: string
          p_expected_updated_at: string
          p_job_id: string
          p_override_reason?: string
          p_start: string
          p_subcontractor_ids: string[]
        }
        Returns: string
      }
      record_ad_spend: {
        Args: {
          p_campaign_id: string
          p_creative?: string
          p_date: string
          p_spend_cents: number
        }
        Returns: string
      }
      record_compliance_document: {
        Args: {
          p_account_id?: string
          p_bid_id?: string
          p_contract_status?: string
          p_expires_on?: string
          p_issued_on?: string
          p_kind: string
          p_notes?: string
          p_project_id?: string
          p_storage_path: string
          p_title: string
        }
        Returns: string
      }
      record_expense: {
        Args: {
          p_amount_cents: number
          p_category: Database["public"]["Enums"]["expense_category"]
          p_date: string
          p_description?: string
        }
        Returns: string
      }
      record_manual_payment: {
        Args: {
          p_amount_cents: number
          p_invoice_id: string
          p_method: Database["public"]["Enums"]["payment_method"]
          p_received_on?: string
          p_reference?: string
          p_request_id?: string
        }
        Returns: string
      }
      record_project_cost: {
        Args: {
          p_amount_cents: number
          p_category: Database["public"]["Enums"]["expense_category"]
          p_date: string
          p_description: string
          p_project_id: string
        }
        Returns: string
      }
      record_refund: {
        Args: {
          p_amount_cents: number
          p_payment_id: string
          p_reason?: string
          p_request_id?: string
        }
        Returns: string
      }
      record_w9: {
        Args: { p_storage_path: string; p_subcontractor_id: string }
        Returns: string
      }
      remove_compliance_document: { Args: { p_id: string }; Returns: string }
      remove_payment_method: { Args: { p_id: string }; Returns: string }
      remove_subcontractor_document: { Args: { p_id: string }; Returns: string }
      reopen_payout: { Args: { p_payout_id: string }; Returns: undefined }
      retry_ghl_sync: { Args: { p_id: string }; Returns: undefined }
      revenue_by_channel_weekly: { Args: { p_days?: number }; Returns: Json }
      save_ai_budget: {
        Args: {
          p_daily?: number
          p_hard_stop?: boolean
          p_key: string
          p_monthly?: number
          p_scope: string
        }
        Returns: undefined
      }
      save_bid_version: {
        Args: {
          p_bid_id?: string
          p_company_name?: string
          p_cost_lines: Json
          p_expected_rules_version: number
          p_expected_version?: number
          p_floor_override_reason?: string
          p_inputs: Json
          p_lead_id?: string
          p_price_cents: number
          p_title: string
        }
        Returns: Json
      }
      save_board_session: {
        Args: {
          p_advisor_outputs: Json
          p_advisors: string[]
          p_cost_micros: number
          p_est_micros: number
          p_input_hash: string
          p_question: string
          p_rounds: number
          p_run_id?: string
          p_status: string
          p_synthesis: Json
          p_use_context: boolean
        }
        Returns: string
      }
      save_cash_settings: {
        Args: {
          p_buffer_cents: number
          p_cash_start_date: string
          p_fixed_cents: number
          p_starting_cents: number
        }
        Returns: undefined
      }
      save_channel_test: {
        Args: {
          p_channels: string[]
          p_daily_after_cents: number
          p_daily_week1_cents: number
          p_judge_leads: number
          p_judge_spend_cents: number
          p_loser_ratio_x100: number
          p_start_date: string
          p_window_weeks: number
        }
        Returns: undefined
      }
      save_commercial_goal_assumptions: {
        Args: {
          p_avg_project_value_cents: number
          p_bids_per_month: number
          p_net_margin_bps: number
          p_selling_hours_per_week: number
          p_selling_minutes_per_bid: number
          p_win_rate_bps: number
        }
        Returns: undefined
      }
      save_forecast_assumptions: {
        Args: { p_churn_bps: number; p_cleans_per_crew: number }
        Returns: undefined
      }
      save_gate_criteria: { Args: { p_rows: Json }; Returns: undefined }
      save_ghl_settings: {
        Args: {
          p_business_name: string
          p_max_per_contact_per_day: number
          p_max_per_hour: number
          p_opportunity_sync_mode: string
          p_pipeline_id: string
          p_stage_ids: Json
        }
        Returns: undefined
      }
      save_growth_assumptions: {
        Args: {
          p_account_value_cents: number
          p_ad_budget_cents: number
          p_cac_cents: number
          p_cleans_per_cleaner: number
          p_close_rate_bps: number
          p_margin_bps: number
          p_reply_target_minutes: number
          p_visit_price_cents: number
          p_visits_per_month: number
        }
        Returns: undefined
      }
      save_growth_plan: {
        Args: {
          p_commercial_cents: number
          p_milestones: number[]
          p_residential_cents: number
          p_start_date: string
        }
        Returns: undefined
      }
      save_hire_triggers: { Args: { p_rows: Json }; Returns: undefined }
      save_home_pricing: {
        Args: { p_expected_version: number; p_rules: Json }
        Returns: number
      }
      save_invoice: {
        Args: {
          p_deposit_cents: number
          p_discount_cents: number
          p_due_on?: string
          p_expected_updated_at: string
          p_invoice_id: string
          p_lines: Json
          p_notes?: string
        }
        Returns: string
      }
      save_message_template: {
        Args: { p_body: string; p_key: string; p_mode: string }
        Returns: undefined
      }
      save_pricing_rules: {
        Args: { p_expected_version: number; p_rules: Json }
        Returns: number
      }
      save_service_area: {
        Args: { p_cities: string[]; p_zips: string[] }
        Returns: undefined
      }
      save_tier_settings: {
        Args: {
          p_base_cents: number
          p_north_profit_cents: number
          p_strong_cents: number
          p_tier: string
        }
        Returns: undefined
      }
      schedule_project_day: {
        Args: {
          p_end: string
          p_notes?: string
          p_project_id: string
          p_start: string
        }
        Returns: string
      }
      send_invoice: {
        Args: { p_expected_updated_at: string; p_invoice_id: string }
        Returns: string
      }
      set_account_coi_required: {
        Args: { p_account_id: string; p_required: boolean }
        Returns: undefined
      }
      set_ai_kill_switch: { Args: { p_on: boolean }; Returns: undefined }
      set_assignment_pay: {
        Args: { p_assignment_id: string; p_pay_cents: number }
        Returns: undefined
      }
      set_bid_status: {
        Args: {
          p_bid_id: string
          p_expected_updated_at: string
          p_status: string
          p_valid_until?: string
        }
        Returns: Json
      }
      set_checklist_item: {
        Args: { p_done: boolean; p_item_id: string }
        Returns: undefined
      }
      set_commercial_enabled: {
        Args: { p_enabled: boolean }
        Returns: undefined
      }
      set_contract_status: {
        Args: { p_id: string; p_status: string }
        Returns: undefined
      }
      set_integration_secret: {
        Args: { p_provider: string; p_secret: string }
        Returns: undefined
      }
      set_lead_attribution: {
        Args: { p_channel: string; p_creative?: string; p_lead_id: string }
        Returns: string
      }
      set_project_status: {
        Args: {
          p_coi_override_reason?: string
          p_expected_updated_at: string
          p_project_id: string
          p_status: string
        }
        Returns: string
      }
      set_sms_consent: {
        Args: { p_consent: boolean; p_contact_id: string; p_source?: string }
        Returns: undefined
      }
      stripe_link_customer: {
        Args: {
          p_account_id: string
          p_contact_id: string
          p_customer_id: string
        }
        Returns: undefined
      }
      stripe_record_payment: {
        Args: {
          p_amount_cents: number
          p_charge: string
          p_checkout_session: string
          p_invoice_id: string
          p_payment_intent: string
        }
        Returns: Json
      }
      stripe_record_refund: {
        Args: {
          p_amount_cents: number
          p_payment_intent: string
          p_refund_id: string
        }
        Returns: Json
      }
      stripe_save_card: {
        Args: {
          p_account_id: string
          p_brand: string
          p_card_request_id: string
          p_contact_id: string
          p_customer_id: string
          p_exp_month: number
          p_exp_year: number
          p_last4: string
          p_payment_method_id: string
        }
        Returns: string
      }
      update_business_settings: {
        Args: {
          p_default_line_taxable: boolean
          p_invoice_due_days: number
          p_tax_rate_ppm: number
          p_threshold_cents: number
          p_warn_bps: number
        }
        Returns: undefined
      }
      update_lead: {
        Args: {
          p_expected_updated_at: string
          p_lead_id: string
          p_patch: Json
        }
        Returns: string
      }
      void_invoice: {
        Args: { p_invoice_id: string; p_reason: string }
        Returns: undefined
      }
      void_payout: {
        Args: { p_payout_id: string; p_reason: string }
        Returns: undefined
      }
    }
    Enums: {
      account_status: "prospect" | "active" | "paused" | "churned"
      activity_direction: "inbound" | "outbound"
      activity_type:
        | "call"
        | "sms"
        | "email"
        | "note"
        | "meeting"
        | "status_change"
      app_role: "owner" | "admin" | "staff" | "subcontractor"
      automation_run_status:
        | "pending"
        | "running"
        | "succeeded"
        | "failed"
        | "skipped"
      borough: "manhattan" | "brooklyn" | "queens" | "bronx" | "staten_island"
      business_entity: "individual" | "llc" | "corporation"
      campaign_status: "draft" | "active" | "paused" | "ended"
      contact_type: "residential" | "commercial"
      expense_category:
        | "supplies"
        | "equipment"
        | "transit"
        | "marketing"
        | "software"
        | "insurance"
        | "other"
      goal_metric:
        | "revenue_cents"
        | "jobs_completed"
        | "leads"
        | "new_clients"
        | "close_rate_bps"
        | "avg_first_response_minutes"
        | "google_reviews"
        | "residential_jobs_completed"
        | "commercial_contracts_signed"
      goal_period: "week" | "month" | "quarter" | "year"
      invoice_status:
        | "draft"
        | "sent"
        | "partially_paid"
        | "overdue"
        | "paid"
        | "void"
        | "uncollectible"
      job_photo_kind: "before" | "after" | "issue"
      job_status:
        | "scheduled"
        | "in_progress"
        | "completed"
        | "cancelled"
        | "no_access"
      lead_service_type: "residential" | "recurring" | "move_out" | "commercial"
      lead_stage:
        | "new"
        | "site_visit"
        | "contacted"
        | "quoted"
        | "follow_up"
        | "won"
        | "lost"
      marketing_platform:
        | "meta"
        | "google"
        | "tiktok"
        | "nextdoor"
        | "yelp"
        | "thumbtack"
        | "other"
      opt_out_channel: "sms" | "email"
      opt_out_source: "stop_keyword" | "manual" | "ghl" | "unsubscribe_link"
      pay_type: "flat" | "percent" | "hourly"
      payment_method: "card" | "ach" | "check" | "cash" | "zelle" | "other"
      payment_status: "pending" | "succeeded" | "failed" | "refunded"
      payment_terms: "due_on_receipt" | "net_15" | "net_30" | "net_45"
      payout_status: "draft" | "approved" | "paid" | "void"
      pricing_model: "flat" | "hourly" | "per_sqft"
      quote_status: "draft" | "sent" | "accepted" | "declined" | "expired"
      subcontractor_document_type: "w9" | "coi" | "agreement" | "other"
      subcontractor_status: "onboarding" | "active" | "inactive"
      sync_direction: "outbound" | "inbound"
      sync_status: "pending" | "running" | "succeeded" | "failed" | "dead"
      task_status: "pending" | "running" | "succeeded" | "failed" | "cancelled"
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
  public: {
    Enums: {
      account_status: ["prospect", "active", "paused", "churned"],
      activity_direction: ["inbound", "outbound"],
      activity_type: [
        "call",
        "sms",
        "email",
        "note",
        "meeting",
        "status_change",
      ],
      app_role: ["owner", "admin", "staff", "subcontractor"],
      automation_run_status: [
        "pending",
        "running",
        "succeeded",
        "failed",
        "skipped",
      ],
      borough: ["manhattan", "brooklyn", "queens", "bronx", "staten_island"],
      business_entity: ["individual", "llc", "corporation"],
      campaign_status: ["draft", "active", "paused", "ended"],
      contact_type: ["residential", "commercial"],
      expense_category: [
        "supplies",
        "equipment",
        "transit",
        "marketing",
        "software",
        "insurance",
        "other",
      ],
      goal_metric: [
        "revenue_cents",
        "jobs_completed",
        "leads",
        "new_clients",
        "close_rate_bps",
        "avg_first_response_minutes",
        "google_reviews",
        "residential_jobs_completed",
        "commercial_contracts_signed",
      ],
      goal_period: ["week", "month", "quarter", "year"],
      invoice_status: [
        "draft",
        "sent",
        "partially_paid",
        "overdue",
        "paid",
        "void",
        "uncollectible",
      ],
      job_photo_kind: ["before", "after", "issue"],
      job_status: [
        "scheduled",
        "in_progress",
        "completed",
        "cancelled",
        "no_access",
      ],
      lead_service_type: ["residential", "recurring", "move_out", "commercial"],
      lead_stage: [
        "new",
        "site_visit",
        "contacted",
        "quoted",
        "follow_up",
        "won",
        "lost",
      ],
      marketing_platform: [
        "meta",
        "google",
        "tiktok",
        "nextdoor",
        "yelp",
        "thumbtack",
        "other",
      ],
      opt_out_channel: ["sms", "email"],
      opt_out_source: ["stop_keyword", "manual", "ghl", "unsubscribe_link"],
      pay_type: ["flat", "percent", "hourly"],
      payment_method: ["card", "ach", "check", "cash", "zelle", "other"],
      payment_status: ["pending", "succeeded", "failed", "refunded"],
      payment_terms: ["due_on_receipt", "net_15", "net_30", "net_45"],
      payout_status: ["draft", "approved", "paid", "void"],
      pricing_model: ["flat", "hourly", "per_sqft"],
      quote_status: ["draft", "sent", "accepted", "declined", "expired"],
      subcontractor_document_type: ["w9", "coi", "agreement", "other"],
      subcontractor_status: ["onboarding", "active", "inactive"],
      sync_direction: ["outbound", "inbound"],
      sync_status: ["pending", "running", "succeeded", "failed", "dead"],
      task_status: ["pending", "running", "succeeded", "failed", "cancelled"],
    },
  },
} as const
