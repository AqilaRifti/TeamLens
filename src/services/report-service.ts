/**
 * Report Service
 * Handles CRUD operations for scouting reports in Supabase
 */

import { getSupabaseClient, getSupabaseAdmin } from '@/lib/supabase';
import type {
    ScoutingReport,
    ScoutingReportSummary,
    ScoutingReportRow,
    Game
} from '@/types/scouting';

// =============================================================================
// Report Service Class
// =============================================================================

export class ReportService {
    private useAdmin: boolean;

    constructor(useAdmin = false) {
        this.useAdmin = useAdmin;
    }

    private getClient() {
        return this.useAdmin ? getSupabaseAdmin() : getSupabaseClient();
    }

    /**
     * Create a new scouting report
     */
    async createReport(report: Omit<ScoutingReport, 'id'>): Promise<string> {
        const client = this.getClient();

        const row = {
            team_id: report.teamId,
            team_name: report.teamName,
            game: report.game,
            generated_at: report.generatedAt.toISOString(),
            overview: report.overview,
            player_analysis: report.playerAnalysis,
            team_strategies: report.teamStrategies,
            recommendations: report.recommendations,
            raw_data: report.rawData
        };

        // Use type assertion to work around Supabase's strict typing
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const { data, error } = await (client as any)
            .from('scouting_reports')
            .insert(row)
            .select('id')
            .single();

        if (error) {
            throw new Error(`Failed to create report: ${error.message}`);
        }

        return data.id;
    }

    /**
     * Get a single report by ID
     */
    async getReport(reportId: string): Promise<ScoutingReport | null> {
        const client = this.getClient();

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const { data, error } = await (client as any)
            .from('scouting_reports')
            .select('*')
            .eq('id', reportId)
            .single();

        if (error) {
            if (error.code === 'PGRST116') {
                return null; // Not found
            }
            throw new Error(`Failed to get report: ${error.message}`);
        }

        return this.rowToReport(data as ScoutingReportRow);
    }

    /**
     * List reports with pagination
     */
    async listReports(
        limit = 10,
        offset = 0
    ): Promise<{ reports: ScoutingReportSummary[]; total: number }> {
        const client = this.getClient();

        // Get total count
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const { count, error: countError } = await (client as any)
            .from('scouting_reports')
            .select('*', { count: 'exact', head: true });

        if (countError) {
            throw new Error(`Failed to count reports: ${countError.message}`);
        }

        // Get paginated results
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const { data, error } = await (client as any)
            .from('scouting_reports')
            .select('id, team_name, game, generated_at')
            .order('generated_at', { ascending: false })
            .range(offset, offset + limit - 1);

        if (error) {
            throw new Error(`Failed to list reports: ${error.message}`);
        }

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const reports: ScoutingReportSummary[] = (data as any[]).map((row: any) => ({
            id: row.id,
            teamName: row.team_name,
            game: row.game as Game,
            generatedAt: new Date(row.generated_at)
        }));

        return { reports, total: count || 0 };
    }

    /**
     * Get recent reports for dashboard
     */
    async getRecentReports(limit = 5): Promise<ScoutingReportSummary[]> {
        const { reports } = await this.listReports(limit, 0);
        return reports;
    }

    /**
     * Delete a report by ID
     */
    async deleteReport(reportId: string): Promise<boolean> {
        const client = this.getClient();

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const { error } = await (client as any)
            .from('scouting_reports')
            .delete()
            .eq('id', reportId);

        if (error) {
            throw new Error(`Failed to delete report: ${error.message}`);
        }

        return true;
    }

    /**
     * Check if a report exists
     */
    async reportExists(reportId: string): Promise<boolean> {
        const client = this.getClient();

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const { data, error } = await (client as any)
            .from('scouting_reports')
            .select('id')
            .eq('id', reportId)
            .single();

        if (error) {
            return false;
        }

        return !!data;
    }

    /**
     * Convert database row to ScoutingReport
     */
    private rowToReport(row: ScoutingReportRow): ScoutingReport {
        return {
            id: row.id,
            teamId: row.team_id,
            teamName: row.team_name,
            game: row.game,
            generatedAt: new Date(row.generated_at),
            overview: row.overview,
            playerAnalysis: row.player_analysis,
            teamStrategies: row.team_strategies,
            recommendations: row.recommendations,
            rawData: row.raw_data
        };
    }
}

// =============================================================================
// Singleton Instance
// =============================================================================

let reportServiceInstance: ReportService | null = null;

export function getReportService(): ReportService {
    if (!reportServiceInstance) {
        reportServiceInstance = new ReportService();
    }
    return reportServiceInstance;
}

// =============================================================================
// In-Memory Report Service (for testing without Supabase)
// =============================================================================

export class InMemoryReportService {
    private reports: Map<string, ScoutingReport> = new Map();
    private idCounter = 0;

    async createReport(report: Omit<ScoutingReport, 'id'>): Promise<string> {
        const id = `report-${++this.idCounter}`;
        const fullReport: ScoutingReport = { ...report, id };
        this.reports.set(id, fullReport);
        return id;
    }

    async getReport(reportId: string): Promise<ScoutingReport | null> {
        return this.reports.get(reportId) || null;
    }

    async listReports(
        limit = 10,
        offset = 0
    ): Promise<{ reports: ScoutingReportSummary[]; total: number }> {
        const allReports = Array.from(this.reports.values())
            .sort((a, b) => b.generatedAt.getTime() - a.generatedAt.getTime());

        const paginatedReports = allReports.slice(offset, offset + limit);

        const summaries: ScoutingReportSummary[] = paginatedReports.map((r) => ({
            id: r.id,
            teamName: r.teamName,
            game: r.game,
            generatedAt: r.generatedAt
        }));

        return { reports: summaries, total: allReports.length };
    }

    async getRecentReports(limit = 5): Promise<ScoutingReportSummary[]> {
        const { reports } = await this.listReports(limit, 0);
        return reports;
    }

    async deleteReport(reportId: string): Promise<boolean> {
        return this.reports.delete(reportId);
    }

    async reportExists(reportId: string): Promise<boolean> {
        return this.reports.has(reportId);
    }

    // Test helper methods
    clear(): void {
        this.reports.clear();
        this.idCounter = 0;
    }

    getAll(): ScoutingReport[] {
        return Array.from(this.reports.values());
    }
}
