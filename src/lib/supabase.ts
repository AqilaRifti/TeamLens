/**
 * Supabase client configuration
 * Used for storing and retrieving scouting reports
 *
 * SQL Schema for scouting_reports table:
 * ```sql
 * CREATE TABLE scouting_reports (
 *   id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 *   team_id VARCHAR(255) NOT NULL,
 *   team_name VARCHAR(255) NOT NULL,
 *   game VARCHAR(50) NOT NULL CHECK (game IN ('valorant', 'lol')),
 *   generated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
 *   overview TEXT NOT NULL,
 *   player_analysis JSONB NOT NULL,
 *   team_strategies TEXT NOT NULL,
 *   recommendations TEXT NOT NULL,
 *   raw_data JSONB NOT NULL,
 *   created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
 * );
 *
 * -- Indexes for faster queries
 * CREATE INDEX idx_reports_generated_at ON scouting_reports(generated_at DESC);
 * CREATE INDEX idx_reports_team_id ON scouting_reports(team_id);
 * CREATE INDEX idx_reports_game ON scouting_reports(game);
 * ```
 */

import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { env } from './env';
import type { ScoutingReportRow } from '@/types/scouting';

// =============================================================================
// Database Types
// =============================================================================

export interface Database {
    public: {
        Tables: {
            scouting_reports: {
                Row: ScoutingReportRow;
                Insert: Omit<ScoutingReportRow, 'id' | 'created_at'>;
                Update: Partial<Omit<ScoutingReportRow, 'id' | 'created_at'>>;
            };
        };
    };
}

// =============================================================================
// Client Creation
// =============================================================================

let supabaseClient: SupabaseClient<Database> | null = null;

/**
 * Get the Supabase client instance (singleton)
 * Uses anon key for client-side operations
 */
export function getSupabaseClient(): SupabaseClient<Database> {
    if (!supabaseClient) {
        if (!env.supabase.url || !env.supabase.anonKey) {
            throw new Error(
                'Supabase configuration missing. Please set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY'
            );
        }

        supabaseClient = createClient<Database>(
            env.supabase.url,
            env.supabase.anonKey,
            {
                auth: {
                    persistSession: false
                }
            }
        );
    }

    return supabaseClient;
}

/**
 * Get a Supabase client with service role key for server-side operations
 * This bypasses Row Level Security - use with caution
 */
export function getSupabaseAdmin(): SupabaseClient<Database> {
    if (!env.supabase.url || !env.supabase.serviceRoleKey) {
        throw new Error(
            'Supabase admin configuration missing. Please set SUPABASE_SERVICE_ROLE_KEY'
        );
    }

    return createClient<Database>(env.supabase.url, env.supabase.serviceRoleKey, {
        auth: {
            persistSession: false,
            autoRefreshToken: false
        }
    });
}

// =============================================================================
// Health Check
// =============================================================================

export async function checkSupabaseConnection(): Promise<boolean> {
    try {
        const client = getSupabaseClient();
        const { error } = await client
            .from('scouting_reports')
            .select('id')
            .limit(1);

        // Table might not exist yet, but connection is valid if no network error
        return !error || error.code === 'PGRST116';
    } catch {
        return false;
    }
}
