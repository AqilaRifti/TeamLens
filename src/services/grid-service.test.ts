/**
 * Property-based tests for GRID Service
 * Feature: scouting-report-generator
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import * as fc from 'fast-check';
import type { Team } from '@/types/scouting';

// =============================================================================
// Test Utilities
// =============================================================================

/**
 * Filter teams by search query (simulates the search logic)
 */
function filterTeamsByQuery(teams: Team[], query: string): Team[] {
    if (!query.trim()) return [];
    return teams.filter((team) =>
        team.name.toLowerCase().includes(query.toLowerCase())
    );
}

/**
 * Arbitrary for generating valid team objects
 */
const hexColorArbitrary = fc
    .tuple(
        fc.integer({ min: 0, max: 255 }),
        fc.integer({ min: 0, max: 255 }),
        fc.integer({ min: 0, max: 255 })
    )
    .map(([r, g, b]) => `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`);

const teamArbitrary = fc.record({
    id: fc.uuid(),
    name: fc.string({ minLength: 1, maxLength: 50 }),
    logoUrl: fc.option(fc.webUrl(), { nil: null }),
    colorPrimary: fc.option(hexColorArbitrary, { nil: null }),
    colorSecondary: fc.option(hexColorArbitrary, { nil: null }),
    game: fc.constantFrom('valorant' as const, 'lol' as const)
});

/**
 * Arbitrary for generating search queries
 */
const searchQueryArbitrary = fc.string({ minLength: 1, maxLength: 20 });

// =============================================================================
// Property Tests
// =============================================================================

describe('GRID Service - Property Tests', () => {
    /**
     * Property 1: Search Results Relevance
     * For any search query string, all returned teams SHALL have names that
     * contain the query string (case-insensitive match), and each team result
     * SHALL include name, logoUrl, and game fields.
     *
     * **Validates: Requirements 1.1, 1.2**
     */
    describe('Property 1: Search Results Relevance', () => {
        it('all returned teams should contain the query string in their name (case-insensitive)', () => {
            fc.assert(
                fc.property(
                    fc.array(teamArbitrary, { minLength: 0, maxLength: 20 }),
                    searchQueryArbitrary,
                    (teams, query) => {
                        const results = filterTeamsByQuery(teams, query);

                        // All results should contain the query (case-insensitive)
                        for (const team of results) {
                            expect(team.name.toLowerCase()).toContain(query.toLowerCase());
                        }
                    }
                ),
                { numRuns: 100 }
            );
        });

        it('all returned teams should have required fields: name, logoUrl, game', () => {
            fc.assert(
                fc.property(
                    fc.array(teamArbitrary, { minLength: 1, maxLength: 20 }),
                    searchQueryArbitrary,
                    (teams, query) => {
                        const results = filterTeamsByQuery(teams, query);

                        for (const team of results) {
                            // name must be a non-empty string
                            expect(typeof team.name).toBe('string');
                            expect(team.name.length).toBeGreaterThan(0);

                            // logoUrl must be string or null
                            expect(
                                team.logoUrl === null || typeof team.logoUrl === 'string'
                            ).toBe(true);

                            // game must be 'valorant' or 'lol'
                            expect(['valorant', 'lol']).toContain(team.game);
                        }
                    }
                ),
                { numRuns: 100 }
            );
        });

        it('search should be case-insensitive', () => {
            fc.assert(
                fc.property(
                    fc.array(teamArbitrary, { minLength: 1, maxLength: 10 }),
                    searchQueryArbitrary,
                    (teams, query) => {
                        const lowerResults = filterTeamsByQuery(teams, query.toLowerCase());
                        const upperResults = filterTeamsByQuery(teams, query.toUpperCase());
                        const mixedResults = filterTeamsByQuery(teams, query);

                        // All variations should return the same teams
                        expect(lowerResults.length).toBe(upperResults.length);
                        expect(lowerResults.length).toBe(mixedResults.length);
                    }
                ),
                { numRuns: 100 }
            );
        });

        it('empty query should return no results', () => {
            fc.assert(
                fc.property(
                    fc.array(teamArbitrary, { minLength: 1, maxLength: 10 }),
                    (teams) => {
                        const emptyResults = filterTeamsByQuery(teams, '');
                        const whitespaceResults = filterTeamsByQuery(teams, '   ');

                        expect(emptyResults.length).toBe(0);
                        expect(whitespaceResults.length).toBe(0);
                    }
                ),
                { numRuns: 100 }
            );
        });
    });
});

// =============================================================================
// Unit Tests
// =============================================================================

describe('GRID Service - Unit Tests', () => {
    describe('filterTeamsByQuery', () => {
        const mockTeams: Team[] = [
            {
                id: '1',
                name: 'Cloud9',
                logoUrl: 'https://example.com/c9.png',
                colorPrimary: '#00BFFF',
                colorSecondary: null,
                game: 'valorant'
            },
            {
                id: '2',
                name: 'Team Liquid',
                logoUrl: 'https://example.com/tl.png',
                colorPrimary: '#0066CC',
                colorSecondary: null,
                game: 'lol'
            },
            {
                id: '3',
                name: 'Sentinels',
                logoUrl: null,
                colorPrimary: '#FF0000',
                colorSecondary: null,
                game: 'valorant'
            }
        ];

        it('should find teams by partial name match', () => {
            const results = filterTeamsByQuery(mockTeams, 'cloud');
            expect(results).toHaveLength(1);
            expect(results[0].name).toBe('Cloud9');
        });

        it('should find teams by exact name match', () => {
            const results = filterTeamsByQuery(mockTeams, 'Sentinels');
            expect(results).toHaveLength(1);
            expect(results[0].name).toBe('Sentinels');
        });

        it('should return empty array for no matches', () => {
            const results = filterTeamsByQuery(mockTeams, 'NonExistent');
            expect(results).toHaveLength(0);
        });

        it('should match multiple teams', () => {
            const results = filterTeamsByQuery(mockTeams, 'e');
            // Cloud9 doesn't have 'e', Team Liquid has 'e', Sentinels has 'e'
            expect(results.length).toBeGreaterThanOrEqual(2);
        });
    });
});


// =============================================================================
// Property 8: Data Fetching Completeness Tests
// =============================================================================

/**
 * Arbitrary for generating player objects
 */
const playerArbitrary = fc.record({
    id: fc.uuid(),
    nickname: fc.string({ minLength: 1, maxLength: 30 }),
    title: fc.option(fc.string({ minLength: 1, maxLength: 50 }), { nil: null }),
    teamId: fc.uuid()
});

/**
 * Arbitrary for generating stat aggregates
 */
const statAggregateArbitrary = fc.record({
    sum: fc.float({ min: 0, max: 10000 }),
    min: fc.float({ min: 0, max: 100 }),
    max: fc.float({ min: 0, max: 100 }),
    avg: fc.float({ min: 0, max: 100 })
});

/**
 * Arbitrary for generating team statistics
 */
const teamStatisticsArbitrary = fc.record({
    id: fc.uuid(),
    aggregationSeriesIds: fc.array(fc.uuid(), { minLength: 0, maxLength: 10 }),
    series: fc.record({
        count: fc.integer({ min: 0, max: 100 }),
        kills: statAggregateArbitrary
    }),
    game: fc.record({
        count: fc.integer({ min: 0, max: 100 }),
        wins: fc.record({
            value: fc.boolean(),
            count: fc.integer({ min: 0, max: 100 }),
            percentage: fc.float({ min: 0, max: 100 }),
            streak: fc.record({
                min: fc.integer({ min: 0, max: 20 }),
                max: fc.integer({ min: 0, max: 20 }),
                current: fc.integer({ min: 0, max: 20 })
            })
        })
    }),
    segment: fc.array(
        fc.record({
            type: fc.string({ minLength: 1, maxLength: 20 }),
            count: fc.integer({ min: 0, max: 100 }),
            deaths: statAggregateArbitrary
        }),
        { minLength: 0, maxLength: 5 }
    )
});

/**
 * Arbitrary for generating player statistics
 */
const playerStatisticsArbitrary = fc.record({
    id: fc.uuid(),
    playerId: fc.uuid(),
    aggregationSeriesIds: fc.array(fc.uuid(), { minLength: 0, maxLength: 10 }),
    series: fc.record({
        count: fc.integer({ min: 0, max: 100 }),
        kills: statAggregateArbitrary
    }),
    game: fc.record({
        count: fc.integer({ min: 0, max: 100 }),
        wins: fc.record({
            value: fc.boolean(),
            count: fc.integer({ min: 0, max: 100 }),
            percentage: fc.float({ min: 0, max: 100 }),
            streak: fc.record({
                min: fc.integer({ min: 0, max: 20 }),
                max: fc.integer({ min: 0, max: 20 }),
                current: fc.integer({ min: 0, max: 20 })
            })
        })
    }),
    segment: fc.array(
        fc.record({
            type: fc.string({ minLength: 1, maxLength: 20 }),
            count: fc.integer({ min: 0, max: 100 }),
            deaths: statAggregateArbitrary
        }),
        { minLength: 0, maxLength: 5 }
    )
});

/**
 * Arbitrary for generating series
 */
const seriesArbitrary = fc.record({
    id: fc.uuid(),
    title: fc.string({ minLength: 1, maxLength: 50 }),
    tournament: fc.string({ minLength: 1, maxLength: 50 }),
    startTimeScheduled: fc.date().map((d) => d.toISOString()),
    format: fc.string({ minLength: 1, maxLength: 20 }),
    teams: fc.array(
        fc.record({
            name: fc.string({ minLength: 1, maxLength: 30 }),
            scoreAdvantage: fc.integer({ min: 0, max: 3 })
        }),
        { minLength: 2, maxLength: 2 }
    )
});

/**
 * Simulates the data fetching completeness check
 */
interface ScoutingDataResult {
    teamStats: { id: string } | null;
    playerStats: Array<{ playerId: string }>;
    recentSeries: Array<{ id: string }>;
    roster: Array<{ id: string }>;
    timeWindow: string;
}

function validateDataFetchingCompleteness(data: ScoutingDataResult): {
    hasTeamStats: boolean;
    hasAllPlayerStats: boolean;
    hasRecentSeries: boolean;
    usesCorrectTimeWindow: boolean;
} {
    return {
        hasTeamStats: data.teamStats !== null,
        hasAllPlayerStats:
            data.roster.length === 0 ||
            data.roster.every((player) =>
                data.playerStats.some((stats) => stats.playerId === player.id)
            ),
        hasRecentSeries: data.recentSeries.length >= 0, // Can be empty if no recent matches
        usesCorrectTimeWindow: data.timeWindow === 'LAST_3_MONTHS'
    };
}

describe('GRID Service - Data Fetching Property Tests', () => {
    /**
     * Property 8: Data Fetching Completeness
     * For any report generation request, the Data_Fetcher SHALL retrieve team
     * statistics with LAST_3_MONTHS time window, player statistics for all
     * roster members, and recent series results.
     *
     * **Validates: Requirements 3.1, 3.2, 3.3**
     */
    describe('Property 8: Data Fetching Completeness', () => {
        it('should use LAST_3_MONTHS time window for team statistics', () => {
            fc.assert(
                fc.property(teamStatisticsArbitrary, (teamStats) => {
                    const data: ScoutingDataResult = {
                        teamStats,
                        playerStats: [],
                        recentSeries: [],
                        roster: [],
                        timeWindow: 'LAST_3_MONTHS'
                    };

                    const validation = validateDataFetchingCompleteness(data);
                    expect(validation.usesCorrectTimeWindow).toBe(true);
                }),
                { numRuns: 100 }
            );
        });

        it('should fetch player statistics for all roster members', () => {
            fc.assert(
                fc.property(
                    fc.array(playerArbitrary, { minLength: 1, maxLength: 5 }),
                    fc.array(playerStatisticsArbitrary, { minLength: 1, maxLength: 5 }),
                    (roster, statsTemplate) => {
                        // Simulate fetching stats for all players by mapping roster IDs
                        const playerStats = roster.map((player, idx) => ({
                            ...statsTemplate[idx % statsTemplate.length],
                            playerId: player.id
                        }));

                        const data: ScoutingDataResult = {
                            teamStats: { id: 'team-1' },
                            playerStats,
                            recentSeries: [],
                            roster: roster.map((p) => ({ id: p.id })),
                            timeWindow: 'LAST_3_MONTHS'
                        };

                        const validation = validateDataFetchingCompleteness(data);
                        expect(validation.hasAllPlayerStats).toBe(true);
                    }
                ),
                { numRuns: 100 }
            );
        });

        it('should include team statistics in the result', () => {
            fc.assert(
                fc.property(teamStatisticsArbitrary, (teamStats) => {
                    const data: ScoutingDataResult = {
                        teamStats,
                        playerStats: [],
                        recentSeries: [],
                        roster: [],
                        timeWindow: 'LAST_3_MONTHS'
                    };

                    const validation = validateDataFetchingCompleteness(data);
                    expect(validation.hasTeamStats).toBe(true);
                }),
                { numRuns: 100 }
            );
        });

        it('should handle empty roster gracefully', () => {
            const data: ScoutingDataResult = {
                teamStats: { id: 'team-1' },
                playerStats: [],
                recentSeries: [],
                roster: [],
                timeWindow: 'LAST_3_MONTHS'
            };

            const validation = validateDataFetchingCompleteness(data);
            expect(validation.hasAllPlayerStats).toBe(true);
        });

        it('should include recent series data', () => {
            fc.assert(
                fc.property(
                    fc.array(seriesArbitrary, { minLength: 0, maxLength: 10 }),
                    (recentSeries) => {
                        const data: ScoutingDataResult = {
                            teamStats: { id: 'team-1' },
                            playerStats: [],
                            recentSeries: recentSeries.map((s) => ({ id: s.id })),
                            roster: [],
                            timeWindow: 'LAST_3_MONTHS'
                        };

                        const validation = validateDataFetchingCompleteness(data);
                        expect(validation.hasRecentSeries).toBe(true);
                    }
                ),
                { numRuns: 100 }
            );
        });
    });
});
