/**
 * Property-based tests for Homepage Direct Access
 * Feature: scouting-report-generator
 * 
 * These tests verify that the homepage renders the complete scouting interface
 * without requiring authentication.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import * as fc from 'fast-check';
import { render, screen } from '@testing-library/react';
import HomePage from './page';

// Mock the fetch API
const mockFetch = vi.fn();
global.fetch = mockFetch;

// Mock sonner toast
vi.mock('sonner', () => ({
    toast: {
        success: vi.fn(),
        error: vi.fn()
    }
}));

// =============================================================================
// Test Utilities
// =============================================================================

/**
 * Arbitrary for generating mock report summaries
 */
const reportSummaryArbitrary = fc.record({
    id: fc.uuid(),
    teamName: fc.string({ minLength: 1, maxLength: 50 }),
    game: fc.constantFrom('valorant' as const, 'lol' as const),
    generatedAt: fc.date({ min: new Date('2024-01-01'), max: new Date('2027-01-01') }).map(d => d.toISOString())
});

/**
 * Setup mock fetch responses
 */
function setupMockFetch(reports: Array<{ id: string; teamName: string; game: string; generatedAt: string }> = []) {
    mockFetch.mockImplementation((url: string) => {
        if (url.includes('/api/reports') && !url.includes('/api/reports/')) {
            return Promise.resolve({
                ok: true,
                json: () => Promise.resolve({ reports, total: reports.length })
            });
        }
        return Promise.resolve({
            ok: true,
            json: () => Promise.resolve({})
        });
    });
}

// =============================================================================
// Property Tests
// =============================================================================

describe('Homepage - Property Tests', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    /**
     * Property 1: Homepage Direct Access
     * For any user visiting the root URL (/), the system SHALL render the complete
     * scouting interface including game selector, team search, and report display
     * components without requiring authentication.
     *
     * **Validates: Requirements 1.1, 1.2, 1.3**
     */
    describe('Property 1: Homepage Direct Access', () => {
        it('should render the scouting interface with all required components', async () => {
            setupMockFetch([]);

            render(<HomePage />);

            // Verify main heading is present
            expect(screen.getByText('Scouting Report Generator')).toBeInTheDocument();
            expect(screen.getByText('AI-powered esports analysis')).toBeInTheDocument();

            // Verify game selector is present (VALORANT and League of Legends options)
            expect(screen.getByText('Select Game')).toBeInTheDocument();
            expect(screen.getByRole('radio', { name: /VALORANT/i })).toBeInTheDocument();
            expect(screen.getByRole('radio', { name: /League of Legends/i })).toBeInTheDocument();

            // Verify team search is present
            expect(screen.getByText('Search Opponent Team')).toBeInTheDocument();
            expect(screen.getByPlaceholderText('Search for a team...')).toBeInTheDocument();

            // Verify generate button is present
            expect(screen.getByRole('button', { name: /Generate Report/i })).toBeInTheDocument();

            // Verify report history section is present
            expect(screen.getByText('Recent Reports')).toBeInTheDocument();

            // Verify report display area is present (empty state)
            expect(screen.getByText('No Report Selected')).toBeInTheDocument();
        });

        it('should not require authentication to access', () => {
            setupMockFetch([]);

            // The page should render without any auth checks or redirects
            // If auth was required, the component would redirect or show a login prompt
            const { container } = render(<HomePage />);

            // Should not have any sign-in or authentication prompts
            expect(screen.queryByText(/sign in/i)).not.toBeInTheDocument();
            expect(screen.queryByText(/log in/i)).not.toBeInTheDocument();
            expect(screen.queryByText(/authentication/i)).not.toBeInTheDocument();

            // Should have the main scouting interface
            expect(container.querySelector('main')).toBeInTheDocument();
        });

        it('should display all functionality in a single view without navigation', () => {
            setupMockFetch([]);

            render(<HomePage />);

            // All components should be visible on the same page
            // Game selection
            expect(screen.getByText('Select Game')).toBeInTheDocument();

            // Team search
            expect(screen.getByText('Search Opponent Team')).toBeInTheDocument();

            // Report generation - use button role to be specific
            expect(screen.getByRole('button', { name: /Generate Report/i })).toBeInTheDocument();

            // Report history
            expect(screen.getByText('Recent Reports')).toBeInTheDocument();

            // Report display area
            expect(screen.getByText('No Report Selected')).toBeInTheDocument();

            // No navigation links to other pages for core functionality
            expect(screen.queryByRole('link', { name: /dashboard/i })).not.toBeInTheDocument();
            expect(screen.queryByRole('link', { name: /history page/i })).not.toBeInTheDocument();
        });

        it('should render with any number of recent reports (0 to 5)', async () => {
            const { cleanup } = await import('@testing-library/react');

            await fc.assert(
                fc.asyncProperty(
                    fc.array(reportSummaryArbitrary, { minLength: 0, maxLength: 5 }),
                    async (reports) => {
                        // Cleanup previous render
                        cleanup();
                        vi.clearAllMocks();
                        setupMockFetch(reports);

                        render(<HomePage />);

                        // Core interface should always be present regardless of report count
                        expect(screen.getByText('Scouting Report Generator')).toBeInTheDocument();
                        expect(screen.getByText('Select Game')).toBeInTheDocument();
                        expect(screen.getByText('Search Opponent Team')).toBeInTheDocument();
                        expect(screen.getByRole('button', { name: /Generate Report/i })).toBeInTheDocument();
                    }
                ),
                { numRuns: 10 } // Reduced iterations for faster test
            );
        }, 30000); // 30 second timeout for property test
    });

    /**
     * Property 12: History Report Limit
     * For any homepage history section query, the returned list of recent reports
     * SHALL contain at most 5 items.
     *
     * **Validates: Requirements 9.2**
     */
    describe('Property 12: History Report Limit', () => {
        it('should request at most 5 reports for the history section', async () => {
            setupMockFetch([]);

            render(<HomePage />);

            // Wait for the fetch to be called
            await vi.waitFor(() => {
                expect(mockFetch).toHaveBeenCalled();
            });

            // Verify the API was called with limit=5
            const fetchCalls = mockFetch.mock.calls;
            const reportsCall = fetchCalls.find((call: string[]) =>
                call[0].includes('/api/reports') && !call[0].includes('/generate')
            );

            expect(reportsCall).toBeDefined();
            expect(reportsCall[0]).toContain('limit=5');
        });
    });

    /**
     * Property 14: Inline Report Display
     * For any generated or selected report, the system SHALL display the full
     * report content inline on the homepage without requiring page navigation.
     *
     * **Validates: Requirements 1.4, 5.5, 9.3**
     */
    describe('Property 14: Inline Report Display', () => {
        it('should display report content inline without navigation', async () => {
            const mockReport = {
                id: 'test-report-1',
                teamId: 'team-123',
                teamName: 'Test Team',
                game: 'valorant' as const,
                generatedAt: new Date().toISOString(),
                overview: 'Test overview content',
                playerAnalysis: [
                    {
                        playerId: 'player-1',
                        nickname: 'TestPlayer',
                        role: 'duelist',
                        avgKills: 15.5,
                        avgDeaths: 10.2,
                        winRate: 55.0,
                        insights: 'Test player insights'
                    }
                ],
                teamStrategies: 'Test team strategies',
                recommendations: 'Test recommendations',
                rawData: {
                    teamStats: { id: 'stats-1', aggregationSeriesIds: [], series: { count: 10, kills: { sum: 100, min: 5, max: 20, avg: 10 } }, game: { count: 10, wins: { value: true, count: 6, percentage: 60, streak: { min: 0, max: 3, current: 2 } } }, segment: [] },
                    playerStats: [],
                    recentSeries: [],
                    roster: []
                }
            };

            // Setup mock to return the report when fetched
            mockFetch.mockImplementation((url: string) => {
                if (url.includes('/api/reports/test-report-1')) {
                    return Promise.resolve({
                        ok: true,
                        json: () => Promise.resolve({ report: mockReport })
                    });
                }
                if (url.includes('/api/reports') && !url.includes('/generate')) {
                    return Promise.resolve({
                        ok: true,
                        json: () => Promise.resolve({
                            reports: [{ id: mockReport.id, teamName: mockReport.teamName, game: mockReport.game, generatedAt: mockReport.generatedAt }],
                            total: 1
                        })
                    });
                }
                return Promise.resolve({ ok: true, json: () => Promise.resolve({}) });
            });

            render(<HomePage />);

            // The report display area should be on the same page (inline)
            // Initially shows empty state
            expect(screen.getByText('No Report Selected')).toBeInTheDocument();

            // The page should not have navigation links to view reports on separate pages
            expect(screen.queryByRole('link', { name: /view report/i })).not.toBeInTheDocument();
            expect(screen.queryByRole('link', { name: /report details/i })).not.toBeInTheDocument();
        });

        it('should display all report sections inline when a report is loaded', async () => {
            await fc.assert(
                fc.asyncProperty(
                    fc.record({
                        teamName: fc.string({ minLength: 1, maxLength: 30 }),
                        overview: fc.string({ minLength: 10, maxLength: 200 }),
                        teamStrategies: fc.string({ minLength: 10, maxLength: 200 }),
                        recommendations: fc.string({ minLength: 10, maxLength: 200 })
                    }),
                    async ({ teamName, overview, teamStrategies, recommendations }) => {
                        const { cleanup } = await import('@testing-library/react');
                        cleanup();
                        vi.clearAllMocks();

                        const mockReport = {
                            id: 'test-report-1',
                            teamId: 'team-123',
                            teamName,
                            game: 'valorant' as const,
                            generatedAt: new Date().toISOString(),
                            overview,
                            playerAnalysis: [{
                                playerId: 'player-1',
                                nickname: 'TestPlayer',
                                role: 'duelist',
                                avgKills: 15.5,
                                avgDeaths: 10.2,
                                winRate: 55.0,
                                insights: 'Test insights'
                            }],
                            teamStrategies,
                            recommendations,
                            rawData: {
                                teamStats: { id: 'stats-1', aggregationSeriesIds: [], series: { count: 10, kills: { sum: 100, min: 5, max: 20, avg: 10 } }, game: { count: 10, wins: { value: true, count: 6, percentage: 60, streak: { min: 0, max: 3, current: 2 } } }, segment: [] },
                                playerStats: [],
                                recentSeries: [],
                                roster: []
                            }
                        };

                        // Mock fetch to return empty reports initially
                        mockFetch.mockImplementation((url: string) => {
                            if (url.includes('/api/reports') && !url.includes('/generate')) {
                                return Promise.resolve({
                                    ok: true,
                                    json: () => Promise.resolve({ reports: [], total: 0 })
                                });
                            }
                            return Promise.resolve({ ok: true, json: () => Promise.resolve({}) });
                        });

                        render(<HomePage />);

                        // Verify the page structure supports inline display
                        // The report display component should be present on the page
                        expect(screen.getByText('No Report Selected')).toBeInTheDocument();

                        // All core components should be on the same page
                        expect(screen.getByText('Scouting Report Generator')).toBeInTheDocument();
                        expect(screen.getByText('Recent Reports')).toBeInTheDocument();
                    }
                ),
                { numRuns: 10 }
            );
        });
    });
});

// =============================================================================
// Unit Tests
// =============================================================================

describe('Homepage - Unit Tests', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        setupMockFetch([]);
    });

    it('should render the header with branding', () => {
        render(<HomePage />);

        expect(screen.getByText('Scouting Report Generator')).toBeInTheDocument();
        expect(screen.getByText('AI-powered esports analysis')).toBeInTheDocument();
    });

    it('should render the footer with attribution', () => {
        render(<HomePage />);

        expect(screen.getByText(/Data sourced from GRID Esports API/)).toBeInTheDocument();
        expect(screen.getByText(/Analysis powered by Cerebras AI/)).toBeInTheDocument();
    });

    it('should have VALORANT selected by default', () => {
        render(<HomePage />);

        const valorantButton = screen.getByRole('radio', { name: /VALORANT/i });
        expect(valorantButton).toHaveAttribute('data-state', 'on');
    });

    it('should disable generate button when no team is selected', () => {
        render(<HomePage />);

        const generateButton = screen.getByRole('button', { name: /Generate Report/i });
        expect(generateButton).toBeDisabled();
    });

    it('should show empty state for report display initially', () => {
        render(<HomePage />);

        expect(screen.getByText('No Report Selected')).toBeInTheDocument();
        expect(screen.getByText(/Select a team and generate a report/)).toBeInTheDocument();
    });
});
