export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          email: string;
          full_name: string | null;
          avatar_url: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          email: string;
          full_name?: string | null;
          avatar_url?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          email?: string;
          full_name?: string | null;
          avatar_url?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      gmb_accounts: {
        Row: {
          id: string;
          profile_id: string;
          account_name: string;
          account_number: string | null;
          access_token: string | null;
          refresh_token: string | null;
          token_expiry: string | null;
          is_active: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          profile_id: string;
          account_name: string;
          account_number?: string | null;
          access_token?: string | null;
          refresh_token?: string | null;
          token_expiry?: string | null;
          is_active?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          profile_id?: string;
          account_name?: string;
          account_number?: string | null;
          access_token?: string | null;
          refresh_token?: string | null;
          token_expiry?: string | null;
          is_active?: string;
          created_at?: string;
          updated_at?: string;
        };
      };
      gmb_locations: {
        Row: {
          id: string;
          account_id: string;
          location_name: string;
          location_id: string;
          address: string | null;
          city: string | null;
          state: string | null;
          country: string | null;
          postal_code: string | null;
          phone: string | null;
          website: string | null;
          category: string | null;
          latitude: string | null;
          longitude: string | null;
          rating: string | null;
          total_reviews: number;
          place_id: string | null;
          is_active: string;
          last_sync_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          account_id: string;
          location_name: string;
          location_id: string;
          address?: string | null;
          city?: string | null;
          state?: string | null;
          country?: string | null;
          postal_code?: string | null;
          phone?: string | null;
          website?: string | null;
          category?: string | null;
          latitude?: string | null;
          longitude?: string | null;
          rating?: string | null;
          total_reviews?: number;
          place_id?: string | null;
          is_active?: string;
          last_sync_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          account_id?: string;
          location_name?: string;
          location_id?: string;
          address?: string | null;
          city?: string | null;
          state?: string | null;
          country?: string | null;
          postal_code?: string | null;
          phone?: string | null;
          website?: string | null;
          category?: string | null;
          latitude?: string | null;
          longitude?: string | null;
          rating?: string | null;
          total_reviews?: number;
          place_id?: string | null;
          is_active?: string;
          last_sync_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      gmb_reviews: {
        Row: {
          id: string;
          location_id: string;
          review_id: string;
          reviewer_name: string;
          reviewer_profile_photo: string | null;
          rating: number;
          comment: string | null;
          review_reply: string | null;
          review_reply_time: string | null;
          star_rating: number | null;
          likes_count: number;
          review_time: string;
          is_hidden: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          location_id: string;
          review_id: string;
          reviewer_name: string;
          reviewer_profile_photo?: string | null;
          rating: number;
          comment?: string | null;
          review_reply?: string | null;
          review_reply_time?: string | null;
          star_rating?: number | null;
          likes_count?: number;
          review_time: string;
          is_hidden?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          location_id?: string;
          review_id?: string;
          reviewer_name?: string;
          reviewer_profile_photo?: string | null;
          rating?: number;
          comment?: string | null;
          review_reply?: string | null;
          review_reply_time?: string | null;
          star_rating?: number | null;
          likes_count?: number;
          review_time?: string;
          is_hidden?: string;
          created_at?: string;
          updated_at?: string;
        };
      };
      gmb_questions: {
        Row: {
          id: string;
          location_id: string;
          question_id: string;
          question: string;
          answer: string | null;
          questioner_name: string | null;
          questioner_profile_photo: string | null;
          answer_time: string | null;
          question_time: string;
          upvotes: number;
          is_active: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          location_id: string;
          question_id: string;
          question: string;
          answer?: string | null;
          questioner_name?: string | null;
          questioner_profile_photo?: string | null;
          answer_time?: string | null;
          question_time: string;
          upvotes?: number;
          is_active?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          location_id?: string;
          question_id?: string;
          question?: string;
          answer?: string | null;
          questioner_name?: string | null;
          questioner_profile_photo?: string | null;
          answer_time?: string | null;
          question_time?: string;
          upvotes?: number;
          is_active?: string;
          created_at?: string;
          updated_at?: string;
        };
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      [_ in never]: never;
    };
    Enums: {
      [_ in never]: never;
    };
  };
}

