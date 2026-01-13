/**
 * Report Generation API Route
 * POST /api/reports/generate
 *
 * Generates a scouting report for a team using GRID data and Cerebras AI
 */

import { NextRequest, NextResponse } from 'next/server';
import { getGRIDService } from '@/services/grid-service';
import { getCerebrasService, isCerebrasConfigured } from '@/services/cerebras-service';
import { getReportService, InMemoryReportService } from '@/services/report-service';
import type {
    GenerateReportRequest,
    GenerateReportResponse,
    ScoutingReport,
    PlayerAnalysis,
    Game,
    RawTeamData
} from '@/types/scouting';
import { env } from '@/lib/env';

// Use in-memory service if Supabase is not configured
const reportService = env.supabase.url
    ? getReportService()
    : new InMemoryReportService();

export async function POST(request: NextRequest) {
    try {
        const body = (await request.json()) as GenerateReportRequest;

        // Validate request
        if (!body.teamId || typeof body.teamId !== 'string') {
            return NextResponse.json(
                { error: 'teamId is required' },
                { status: 400 }
            );
        }

        if (!body.game || !['valorant', 'lol'].includes(body.game)) {
            return NextResponse.json(
                { error: 'game must be "valorant" or "lol"' },
                { status: 400 }
            );
        }

        // Check if Cerebras is configured
        if (!isCerebrasConfigured()) {
            return NextResponse.json(
                { error: 'AI service not configured. Please set CEREBRAS_API_KEYS.' },
                { status: 503 }
            );
        }

        const game = body.game as Game;

        // Fetch data from GRID
        const gridService = getGRIDService();
        const scoutingData = await gridService.fetchScoutingData(body.teamId, game);

        if (!scoutingData.team) {
            return NextResponse.json(
                { error: 'Team not found' },
                { status: 404 }
            );
        }

        // Set the game on the team
        scoutingData.team.game = game;

        // Build raw data for AI (without statistics since API doesn't provide them)
        const rawData: RawTeamData = {
            teamStats: {
                id: '',
                aggregationSeriesIds: [],
                series: { count: 0, kills: { sum: 0, min: 0, max: 0, avg: 0 } },
                game: { count: 0, wins: { value: false, count: 0, percentage: 0, streak: { min: 0, max: 0, current: 0 } } },
                segment: []
            },
            playerStats: [],
            recentSeries: scoutingData.recentSeries,
            roster: scoutingData.roster
        };

        // Generate report using Cerebras AI
        const cerebrasService = getCerebrasService();
        const generatedContent = await cerebrasService.generateReport(
            rawData,
            game,
            scoutingData.team.name
        );

        // Build player analysis from AI response
        const playerAnalysis: PlayerAnalysis[] = scoutingData.roster.map((player) => {
            const aiInsight = generatedContent.playerAnalysis.find(
                (pa) => pa.playerId === player.id ||
                    pa.nickname.toLowerCase() === player.nickname.toLowerCase()
            );

            // Get role from AI analysis or fall back to player title
            const role = (aiInsight as { role?: string })?.role || player.title || 'Player';

            return {
                playerId: player.id,
                nickname: player.nickname,
                role,
                avgKills: 0, // Stats not available from this API
                avgDeaths: 0,
                winRate: 0,
                insights: aiInsight?.insights || 'No insights available',
                ...(game === 'valorant' && {
                    topAgents: [],
                    avgCombatScore: 0
                }),
                ...(game === 'lol' && {
                    championPool: [],
                    preferredPosition: undefined
                })
            };
        });

        // Create the report object
        const reportData: Omit<ScoutingReport, 'id'> = {
            teamId: body.teamId,
            teamName: scoutingData.team.name,
            game,
            generatedAt: new Date(),
            overview: generatedContent.overview,
            playerAnalysis,
            teamStrategies: generatedContent.teamStrategies,
            recommendations: generatedContent.recommendations,
            rawData
        };

        // Save to database
        const reportId = await reportService.createReport(reportData);

        // Fetch the complete report
        const report = await reportService.getReport(reportId);

        if (!report) {
            return NextResponse.json(
                { error: 'Failed to retrieve generated report' },
                { status: 500 }
            );
        }

        return NextResponse.json({ report } as GenerateReportResponse);
    } catch (error) {
        console.error('Report generation error:', error);
        return NextResponse.json(
            {
                error:
                    error instanceof Error ? error.message : 'Failed to generate report'
            },
            { status: 500 }
        );
    }
}
