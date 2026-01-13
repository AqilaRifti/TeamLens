/**
 * Typed environment variable access
 * Provides type-safe access to environment configuration
 */

// =============================================================================
// Environment Configuration
// =============================================================================

export const env = {
    // GRID API
    grid: {
        apiUrl:
            process.env.GRID_API_URL ||
            'https://api-op.grid.gg/central-data/graphql',
        apiKey: process.env.GRID_API_KEY || ''
    },

    // Cerebras AI
    cerebras: {
        apiKeys: (process.env.CEREBRAS_API_KEYS || '')
            .split(',')
            .map((key) => key.trim())
            .filter(Boolean),
        model: process.env.CEREBRAS_MODEL || 'qwen-3-235b-a22b-instruct-2507'
    },

    // Supabase
    supabase: {
        url: process.env.NEXT_PUBLIC_SUPABASE_URL || '',
        anonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '',
        serviceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY || ''
    }
} as const;

// =============================================================================
// Validation
// =============================================================================

export function validateEnv(): { valid: boolean; missing: string[] } {
    const missing: string[] = [];

    if (!env.grid.apiUrl) missing.push('GRID_API_URL');
    if (env.cerebras.apiKeys.length === 0) missing.push('CEREBRAS_API_KEYS');
    if (!env.supabase.url) missing.push('NEXT_PUBLIC_SUPABASE_URL');
    if (!env.supabase.anonKey) missing.push('NEXT_PUBLIC_SUPABASE_ANON_KEY');

    return {
        valid: missing.length === 0,
        missing
    };
}

// =============================================================================
// Health Check
// =============================================================================

export interface ServiceHealth {
    grid: boolean;
    cerebras: boolean;
    supabase: boolean;
}

export function getServiceHealth(): ServiceHealth {
    return {
        grid: Boolean(env.grid.apiUrl),
        cerebras: env.cerebras.apiKeys.length > 0,
        supabase: Boolean(env.supabase.url && env.supabase.anonKey)
    };
}
