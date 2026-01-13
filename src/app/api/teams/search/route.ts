/**
 * Team Search API Route
 * POST /api/teams/search
 *
 * Searches for teams by name using the GRID API
 */

import { NextRequest, NextResponse } from 'next/server';
import { getGRIDService } from '@/services/grid-service';
import type { TeamSearchRequest, TeamSearchResponse, Game } from '@/types/scouting';

export async function POST(request: NextRequest) {
    try {
        const body = (await request.json()) as TeamSearchRequest;

        // Validate request
        if (!body.query || typeof body.query !== 'string') {
            return NextResponse.json(
                { error: 'Query parameter is required' },
                { status: 400 }
            );
        }

        const query = body.query.trim();
        if (query.length === 0) {
            return NextResponse.json({ teams: [] } as TeamSearchResponse);
        }

        // Validate game if provided
        const game = body.game as Game | undefined;
        if (game && !['valorant', 'lol'].includes(game)) {
            return NextResponse.json(
                { error: 'Invalid game. Must be "valorant" or "lol"' },
                { status: 400 }
            );
        }

        // Search teams
        const gridService = getGRIDService();
        const teams = await gridService.searchTeams(query, game);

        return NextResponse.json({ teams } as TeamSearchResponse);
    } catch (error) {
        console.error('Team search error:', error);
        return NextResponse.json(
            { error: 'Failed to search teams' },
            { status: 500 }
        );
    }
}
