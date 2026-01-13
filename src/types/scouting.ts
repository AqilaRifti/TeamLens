/**
 * Core domain types for the Automated Scouting Report Generator
 * Supports VALORANT and League of Legends esports analysis
 */

// =============================================================================
// Game Types
// =============================================================================

export type Game = 'valorant' | 'lol';

// =============================================================================
// Team & Player Types
// =============================================================================

export interface Team {
    id: string;
    name: string;
    logoUrl: string | null;
    colorPrimary: string | null;
    colorSecondary: string | null;
    game: Game;
}

export interface Player {
    id: string;
    nickname: string;
    title: string | null;
    teamId: string;
}

// =============================================================================
// Statistics Types (from GRID API)
// =============================================================================

export interface StatAggregate {
    sum: number;
    min: number;
    max: number;
    avg: number;
}

export interface WinStatistics {
    value: boolean;
    count: number;
    percentage: number;
    streak: {
        min: number;
        max: number;
        current: number;
    };
}

export interface SegmentStatistics {
    type: string;
    count: number;
    deaths: StatAggregate;
}

export interface TeamStatistics {
    id: string;
    aggregationSeriesIds: string[];
    series: {
        count: number;
        kills: StatAggregate;
    };
    game: {
        count: number;
        wins: WinStatistics;
    };
    segment: SegmentStatistics[];
}

export interface PlayerStatistics {
    id: string;
    playerId: string;
    aggregationSeriesIds: string[];
    series: {
        count: number;
        kills: StatAggregate;
    };
    game: {
        count: number;
        wins: WinStatistics;
    };
    segment: SegmentStatistics[];
}

// =============================================================================
// Series Types
// =============================================================================

export interface SeriesTeam {
    name: string;
    scoreAdvantage: number;
}

export interface Series {
    id: string;
    title: string;
    tournament: string;
    startTimeScheduled: string;
    format: string;
    teams: SeriesTeam[];
}

// =============================================================================
// Report Types
// =============================================================================

export interface PlayerAnalysis {
    playerId: string;
    nickname: string;
    role: string;
    avgKills: number;
    avgDeaths: number;
    winRate: number;
    insights: string;
    // VALORANT specific
    topAgents?: string[];
    avgCombatScore?: number;
    // LoL specific
    championPool?: string[];
    preferredPosition?: string;
}

export interface ScoutingReport {
    id: string;
    teamId: string;
    teamName: string;
    game: Game;
    generatedAt: Date;
    overview: string;
    playerAnalysis: PlayerAnalysis[];
    teamStrategies: string;
    recommendations: string;
    rawData: RawTeamData;
}

export interface ScoutingReportSummary {
    id: string;
    teamName: string;
    game: Game;
    generatedAt: Date;
}

export interface RawTeamData {
    teamStats: TeamStatistics;
    playerStats: PlayerStatistics[];
    recentSeries: Series[];
    roster: Player[];
}

// =============================================================================
// API Request/Response Types
// =============================================================================

export interface TeamSearchRequest {
    query: string;
    game?: Game;
}

export interface TeamSearchResponse {
    teams: Team[];
}

export interface GenerateReportRequest {
    teamId: string;
    game: Game;
}

export interface GenerateReportResponse {
    report: ScoutingReport;
}

export interface ListReportsRequest {
    limit?: number;
    offset?: number;
}

export interface ListReportsResponse {
    reports: ScoutingReportSummary[];
    total: number;
}

// =============================================================================
// Cerebras AI Types
// =============================================================================

export interface GeneratedReportContent {
    overview: string;
    playerAnalysis: Array<{
        playerId: string;
        nickname: string;
        role?: string;
        insights: string;
    }>;
    teamStrategies: string;
    recommendations: string;
}

// =============================================================================
// Error Types
// =============================================================================

export interface ApiError {
    type: 'network' | 'api' | 'validation' | 'unknown';
    message: string;
    retryable: boolean;
    statusCode?: number;
}

// =============================================================================
// Database Types (Supabase)
// =============================================================================

export interface ScoutingReportRow {
    id: string;
    team_id: string;
    team_name: string;
    game: Game;
    generated_at: string;
    overview: string;
    player_analysis: PlayerAnalysis[];
    team_strategies: string;
    recommendations: string;
    raw_data: RawTeamData;
    created_at: string;
}
