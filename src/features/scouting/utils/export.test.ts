/**
 * Property tests for export utilities
 * Validates: Requirements 7.1, 7.2, 7.3
 */

import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { formatReportAsText, exportAsJSON } from './export';
import type { ScoutingReport, PlayerAnalysis, Game } from '@/types/scouting';

// Arbitrary generators for test data
const gameArb: fc.Arbitrary<Game> = fc.constantFrom('valorant', 'lol');

const playerAnalysisArb: fc.Arbitrary<PlayerAnalysis> = fc.record({
    playerId: fc.uuid(),
    nickname: fc.string({ minLength: 1, maxLength: 20 }).filter(s => s.trim().length > 0),
    role: fc.string({ minLength: 1, maxLength: 20 }).filter(s => s.trim().length > 0),
    avgKills: fc.float({ min: 0, max: 30, noNaN: true }),
    avgDeaths: fc.float({ min: 0, max: 30, noNaN: true }),
    winRate: fc.float({ min: 0, max: 100, noNaN: true }),
    insights: fc.string({ minLength: 1, maxLength: 500 }).filter(s => s.trim().length > 0),
});

const scoutingReportArb: fc.Arbitrary<ScoutingReport> = fc.record({
    id: fc.uuid(),
    teamId: fc.uuid(),
    teamName: fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0),
    game: gameArb,
    generatedAt: fc.integer({ min: 1704067200000, max: 1798761600000 }).map(ts => new Date(ts)),
    overview: fc.string({ minLength: 1, maxLength: 1000 }).filter(s => s.trim().length > 0),
    playerAnalysis: fc.array(playerAnalysisArb, { minLength: 1, maxLength: 5 }),
    teamStrategies: fc.string({ minLength: 1, maxLength: 1000 }).filter(s => s.trim().length > 0),
    recommendations: fc.string({ minLength: 1, maxLength: 1000 }).filter(s => s.trim().length > 0),
});

describe('Export Utilities - Property Tests', () => {
    describe('Property 12: Export Content Completeness', () => {
        it('text export contains all report sections', () => {
            fc.assert(
                fc.property(scoutingReportArb, (report) => {
                    const text = formatReportAsText(report);

                    // Must contain team name
                    expect(text).toContain(report.teamName.toUpperCase());

                    // Must contain game label
                    const gameLabel = report.game === 'valorant' ? 'VALORANT' : 'League of Legends';
                    expect(text).toContain(gameLabel);

                    // Must contain overview section
                    expect(text).toContain('OVERVIEW');
                    expect(text).toContain(report.overview);

                    // Must contain player analysis section
                    expect(text).toContain('PLAYER ANALYSIS');
                    for (const player of report.playerAnalysis) {
                        expect(text).toContain(player.nickname);
                        expect(text).toContain(player.role);
                        expect(text).toContain(player.insights);
                    }

                    // Must contain team strategies section
                    expect(text).toContain('TEAM STRATEGIES');
                    expect(text).toContain(report.teamStrategies);

                    // Must contain recommendations section
                    expect(text).toContain('RECOMMENDATIONS');
                    expect(text).toContain(report.recommendations);

                    // Must contain attribution
                    expect(text).toContain('GRID Esports API');
                    expect(text).toContain('Cerebras AI');

                    // Must contain report ID
                    expect(text).toContain(report.id);
                }),
                { numRuns: 50 }
            );
        });

        it('text export includes timestamp', () => {
            fc.assert(
                fc.property(scoutingReportArb, (report) => {
                    const text = formatReportAsText(report);
                    // Should contain "Generated:" with a date
                    expect(text).toContain('Generated:');
                    // Should contain "Exported:" with current timestamp
                    expect(text).toContain('Exported:');
                }),
                { numRuns: 20 }
            );
        });

        it('text export includes player statistics', () => {
            fc.assert(
                fc.property(scoutingReportArb, (report) => {
                    const text = formatReportAsText(report);

                    for (const player of report.playerAnalysis) {
                        // Stats should be formatted with 1 decimal place
                        expect(text).toContain(player.avgKills.toFixed(1));
                        expect(text).toContain(player.avgDeaths.toFixed(1));
                        expect(text).toContain(`${player.winRate.toFixed(1)}%`);
                    }
                }),
                { numRuns: 30 }
            );
        });

        it('JSON export is valid and contains all fields', () => {
            fc.assert(
                fc.property(scoutingReportArb, (report) => {
                    const json = exportAsJSON(report);

                    // Should be valid JSON
                    const parsed = JSON.parse(json);

                    // Should contain all required fields
                    expect(parsed.id).toBe(report.id);
                    expect(parsed.teamId).toBe(report.teamId);
                    expect(parsed.teamName).toBe(report.teamName);
                    expect(parsed.game).toBe(report.game);
                    expect(parsed.overview).toBe(report.overview);
                    expect(parsed.teamStrategies).toBe(report.teamStrategies);
                    expect(parsed.recommendations).toBe(report.recommendations);
                    expect(parsed.playerAnalysis).toHaveLength(report.playerAnalysis.length);
                }),
                { numRuns: 30 }
            );
        });

        it('JSON export preserves player analysis data', () => {
            fc.assert(
                fc.property(scoutingReportArb, (report) => {
                    const json = exportAsJSON(report);
                    const parsed = JSON.parse(json);

                    for (let i = 0; i < report.playerAnalysis.length; i++) {
                        const original = report.playerAnalysis[i];
                        const exported = parsed.playerAnalysis[i];

                        expect(exported.playerId).toBe(original.playerId);
                        expect(exported.nickname).toBe(original.nickname);
                        expect(exported.role).toBe(original.role);
                        expect(exported.avgKills).toBe(original.avgKills);
                        expect(exported.avgDeaths).toBe(original.avgDeaths);
                        expect(exported.winRate).toBe(original.winRate);
                        expect(exported.insights).toBe(original.insights);
                    }
                }),
                { numRuns: 30 }
            );
        });
    });
});
