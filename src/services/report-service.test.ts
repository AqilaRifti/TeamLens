/**
 * Property-based tests for Report Service
 * Feature: scouting-report-generator
 */

import { describe, it, expect, beforeEach } from 'vitest';
import * as fc from 'fast-check';
import { InMemoryReportService } from './report-service';
import type { ScoutingReport, Game, PlayerAnalysis, RawTeamData } from '@/types/scouting';

// =============================================================================
// Test Utilities
// =============================================================================

/**
 * Arbitrary for generating player analysis
 */
const playerAnalysisArbitrary: fc.Arbitrary<PlayerAnalysis> = fc.record({
    playerId: fc.uuid(),
    nickname: fc.string({ minLength: 1, maxLength: 20 }),
    role: fc.constantFrom('duelist', 'controller', 'sentinel', 'initiator', 'flex'),
    avgKills: fc.float({ min: 0, max: 30 }),
    avgDeaths: fc.float({ min: 0, max: 20 }),
    winRate: fc.float({ min: 0, max: 100 }),
    insights: fc.string({ minLength: 10, maxLength: 500 }),
    topAgents: fc.option(fc.array(fc.string({ minLength: 1, maxLength: 20 }), { minLength: 1, maxLength: 5 })),
    avgCombatScore: fc.option(fc.float({ min: 100, max: 400 })),
    championPool: fc.option(fc.array(fc.string({ minLength: 1, maxLength: 20 }), { minLength: 1, maxLength: 10 })),
    preferredPosition: fc.option(fc.constantFrom('top', 'jungle', 'mid', 'adc', 'support'))
});

/**
 * Arbitrary for generating raw team data (simplified)
 */
const rawTeamDataArbitrary: fc.Arbitrary<RawTeamData> = fc.record({
    teamStats: fc.record({
        id: fc.uuid(),
        aggregationSeriesIds: fc.array(fc.uuid(), { minLength: 0, maxLength: 5 }),
        series: fc.record({
            count: fc.integer({ min: 0, max: 100 }),
            kills: fc.record({
                sum: fc.float({ min: 0, max: 10000 }),
                min: fc.float({ min: 0, max: 100 }),
                max: fc.float({ min: 0, max: 100 }),
                avg: fc.float({ min: 0, max: 100 })
            })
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
                deaths: fc.record({
                    sum: fc.float({ min: 0, max: 10000 }),
                    min: fc.float({ min: 0, max: 100 }),
                    max: fc.float({ min: 0, max: 100 }),
                    avg: fc.float({ min: 0, max: 100 })
                })
            }),
            { minLength: 0, maxLength: 3 }
        )
    }),
    playerStats: fc.array(
        fc.record({
            id: fc.uuid(),
            playerId: fc.uuid(),
            aggregationSeriesIds: fc.array(fc.uuid(), { minLength: 0, maxLength: 5 }),
            series: fc.record({
                count: fc.integer({ min: 0, max: 100 }),
                kills: fc.record({
                    sum: fc.float({ min: 0, max: 10000 }),
                    min: fc.float({ min: 0, max: 100 }),
                    max: fc.float({ min: 0, max: 100 }),
                    avg: fc.float({ min: 0, max: 100 })
                })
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
            segment: fc.constant([])
        }),
        { minLength: 1, maxLength: 5 }
    ),
    recentSeries: fc.array(
        fc.record({
            id: fc.uuid(),
            title: fc.string({ minLength: 1, maxLength: 50 }),
            tournament: fc.string({ minLength: 1, maxLength: 50 }),
            startTimeScheduled: fc.constant('2025-01-15T12:00:00.000Z'),
            format: fc.string({ minLength: 1, maxLength: 20 }),
            teams: fc.array(
                fc.record({
                    name: fc.string({ minLength: 1, maxLength: 30 }),
                    scoreAdvantage: fc.integer({ min: 0, max: 3 })
                }),
                { minLength: 2, maxLength: 2 }
            )
        }),
        { minLength: 0, maxLength: 5 }
    ),
    roster: fc.array(
        fc.record({
            id: fc.uuid(),
            nickname: fc.string({ minLength: 1, maxLength: 20 }),
            title: fc.option(fc.string({ minLength: 1, maxLength: 50 }), { nil: null }),
            teamId: fc.uuid()
        }),
        { minLength: 1, maxLength: 5 }
    )
});

/**
 * Arbitrary for generating valid dates
 */
const validDateArbitrary = fc
    .integer({ min: 1704067200000, max: 1798761600000 }) // 2024-01-01 to 2027-01-01
    .map((ts) => new Date(ts));

/**
 * Arbitrary for generating scouting reports (without ID)
 */
const scoutingReportArbitrary: fc.Arbitrary<Omit<ScoutingReport, 'id'>> = fc.record({
    teamId: fc.uuid(),
    teamName: fc.string({ minLength: 1, maxLength: 50 }),
    game: fc.constantFrom('valorant' as Game, 'lol' as Game),
    generatedAt: validDateArbitrary,
    overview: fc.string({ minLength: 10, maxLength: 1000 }),
    playerAnalysis: fc.array(playerAnalysisArbitrary, { minLength: 1, maxLength: 5 }),
    teamStrategies: fc.string({ minLength: 10, maxLength: 2000 }),
    recommendations: fc.string({ minLength: 10, maxLength: 1000 }),
    rawData: rawTeamDataArbitrary
});

// =============================================================================
// Property Tests
// =============================================================================

describe('Report Service - Property Tests', () => {
    /**
     * Property 5: Report Persistence Round-Trip
     * For any valid ScoutingReport object, saving to the database and then
     * retrieving by ID SHALL return an equivalent report object with matching
     * teamId, teamName, game, overview, playerAnalysis, teamStrategies, and
     * recommendations.
     *
     * **Validates: Requirements 8.1, 8.3**
     */
    describe('Property 5: Report Persistence Round-Trip', () => {
        it('should preserve all report fields after save and retrieve', async () => {
            await fc.assert(
                fc.asyncProperty(scoutingReportArbitrary, async (report) => {
                    const service = new InMemoryReportService();

                    // Save the report
                    const id = await service.createReport(report);

                    // Retrieve the report
                    const retrieved = await service.getReport(id);

                    // Verify all fields match
                    expect(retrieved).not.toBeNull();
                    expect(retrieved!.teamId).toBe(report.teamId);
                    expect(retrieved!.teamName).toBe(report.teamName);
                    expect(retrieved!.game).toBe(report.game);
                    expect(retrieved!.overview).toBe(report.overview);
                    expect(retrieved!.teamStrategies).toBe(report.teamStrategies);
                    expect(retrieved!.recommendations).toBe(report.recommendations);
                    expect(retrieved!.playerAnalysis.length).toBe(report.playerAnalysis.length);

                    // Verify generatedAt (compare timestamps)
                    expect(retrieved!.generatedAt.getTime()).toBe(report.generatedAt.getTime());
                }),
                { numRuns: 100 }
            );
        });

        it('should preserve player analysis details', async () => {
            await fc.assert(
                fc.asyncProperty(scoutingReportArbitrary, async (report) => {
                    const service = new InMemoryReportService();
                    const id = await service.createReport(report);
                    const retrieved = await service.getReport(id);

                    expect(retrieved).not.toBeNull();

                    for (let i = 0; i < report.playerAnalysis.length; i++) {
                        const original = report.playerAnalysis[i];
                        const saved = retrieved!.playerAnalysis[i];

                        expect(saved.playerId).toBe(original.playerId);
                        expect(saved.nickname).toBe(original.nickname);
                        expect(saved.role).toBe(original.role);
                        expect(saved.insights).toBe(original.insights);
                    }
                }),
                { numRuns: 100 }
            );
        });
    });

    /**
     * Property 7: History Ordering
     * For any list of reports returned by the history endpoint, reports SHALL
     * be sorted by generatedAt in descending order (most recent first).
     *
     * **Validates: Requirements 8.2**
     */
    describe('Property 7: History Ordering', () => {
        it('should return reports sorted by generatedAt descending', async () => {
            await fc.assert(
                fc.asyncProperty(
                    fc.array(scoutingReportArbitrary, { minLength: 2, maxLength: 10 }),
                    async (reports) => {
                        const service = new InMemoryReportService();

                        // Create all reports
                        for (const report of reports) {
                            await service.createReport(report);
                        }

                        // Get the list
                        const { reports: listed } = await service.listReports(100, 0);

                        // Verify ordering
                        for (let i = 1; i < listed.length; i++) {
                            const prev = listed[i - 1].generatedAt.getTime();
                            const curr = listed[i].generatedAt.getTime();
                            expect(prev).toBeGreaterThanOrEqual(curr);
                        }
                    }
                ),
                { numRuns: 50 }
            );
        });
    });

    /**
     * Property 10: Report Deletion
     * For any report that exists in the database, calling delete with its ID
     * SHALL remove it such that subsequent retrieval returns null.
     *
     * **Validates: Requirements 8.4**
     */
    describe('Property 10: Report Deletion', () => {
        it('should remove report after deletion', async () => {
            await fc.assert(
                fc.asyncProperty(scoutingReportArbitrary, async (report) => {
                    const service = new InMemoryReportService();

                    // Create the report
                    const id = await service.createReport(report);

                    // Verify it exists
                    const beforeDelete = await service.getReport(id);
                    expect(beforeDelete).not.toBeNull();

                    // Delete it
                    const deleted = await service.deleteReport(id);
                    expect(deleted).toBe(true);

                    // Verify it no longer exists
                    const afterDelete = await service.getReport(id);
                    expect(afterDelete).toBeNull();
                }),
                { numRuns: 100 }
            );
        });

        it('should not affect other reports when deleting', async () => {
            await fc.assert(
                fc.asyncProperty(
                    fc.array(scoutingReportArbitrary, { minLength: 2, maxLength: 5 }),
                    async (reports) => {
                        const service = new InMemoryReportService();

                        // Create all reports
                        const ids: string[] = [];
                        for (const report of reports) {
                            ids.push(await service.createReport(report));
                        }

                        // Delete the first one
                        await service.deleteReport(ids[0]);

                        // Verify others still exist
                        for (let i = 1; i < ids.length; i++) {
                            const report = await service.getReport(ids[i]);
                            expect(report).not.toBeNull();
                        }
                    }
                ),
                { numRuns: 50 }
            );
        });
    });

    /**
     * Property 11: Dashboard Report Limit
     * For any dashboard query, the returned list of recent reports SHALL
     * contain at most 5 items.
     *
     * **Validates: Requirements 9.1**
     */
    describe('Property 11: Dashboard Report Limit', () => {
        it('should return at most 5 reports for dashboard', async () => {
            await fc.assert(
                fc.asyncProperty(
                    fc.array(scoutingReportArbitrary, { minLength: 1, maxLength: 20 }),
                    async (reports) => {
                        const service = new InMemoryReportService();

                        // Create all reports
                        for (const report of reports) {
                            await service.createReport(report);
                        }

                        // Get recent reports (dashboard limit)
                        const recent = await service.getRecentReports(5);

                        // Should be at most 5
                        expect(recent.length).toBeLessThanOrEqual(5);

                        // Should be at most the number of reports created
                        expect(recent.length).toBeLessThanOrEqual(reports.length);
                    }
                ),
                { numRuns: 50 }
            );
        });
    });
});

// =============================================================================
// Unit Tests
// =============================================================================

describe('Report Service - Unit Tests', () => {
    let service: InMemoryReportService;

    beforeEach(() => {
        service = new InMemoryReportService();
    });

    const mockReport: Omit<ScoutingReport, 'id'> = {
        teamId: 'team-123',
        teamName: 'Cloud9',
        game: 'valorant',
        generatedAt: new Date('2025-01-01'),
        overview: 'Test overview',
        playerAnalysis: [
            {
                playerId: 'player-1',
                nickname: 'Player1',
                role: 'duelist',
                avgKills: 15.5,
                avgDeaths: 10.2,
                winRate: 55.0,
                insights: 'Test insights'
            }
        ],
        teamStrategies: 'Test strategies',
        recommendations: 'Test recommendations',
        rawData: {
            teamStats: {
                id: 'stats-1',
                aggregationSeriesIds: [],
                series: { count: 10, kills: { sum: 100, min: 5, max: 20, avg: 10 } },
                game: {
                    count: 10,
                    wins: { value: true, count: 6, percentage: 60, streak: { min: 0, max: 3, current: 2 } }
                },
                segment: []
            },
            playerStats: [],
            recentSeries: [],
            roster: []
        }
    };

    it('should create and retrieve a report', async () => {
        const id = await service.createReport(mockReport);
        const retrieved = await service.getReport(id);

        expect(retrieved).not.toBeNull();
        expect(retrieved!.teamName).toBe('Cloud9');
    });

    it('should return null for non-existent report', async () => {
        const retrieved = await service.getReport('non-existent-id');
        expect(retrieved).toBeNull();
    });

    it('should list reports with pagination', async () => {
        // Create 3 reports
        await service.createReport({ ...mockReport, teamName: 'Team1' });
        await service.createReport({ ...mockReport, teamName: 'Team2' });
        await service.createReport({ ...mockReport, teamName: 'Team3' });

        const { reports, total } = await service.listReports(2, 0);

        expect(total).toBe(3);
        expect(reports.length).toBe(2);
    });

    it('should delete a report', async () => {
        const id = await service.createReport(mockReport);

        const deleted = await service.deleteReport(id);
        expect(deleted).toBe(true);

        const retrieved = await service.getReport(id);
        expect(retrieved).toBeNull();
    });

    it('should check if report exists', async () => {
        const id = await service.createReport(mockReport);

        expect(await service.reportExists(id)).toBe(true);
        expect(await service.reportExists('non-existent')).toBe(false);
    });
});
