'use client';

/**
 * ReportDisplay Component
 * Enhanced scouting report with rich visuals and interconnections
 */

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
    IconDownload,
    IconCopy,
    IconUser,
    IconTarget,
    IconBulb,
    IconChartBar,
    IconCalendar,
    IconSwords
} from '@tabler/icons-react';
import { TeamHeader } from './team-header';
import { RosterGrid } from './roster-grid';
import { MatchTimeline } from './match-timeline';
import { InsightCard, extractHighlights } from './insight-card';
import type { ScoutingReport } from '@/types/scouting';
import { toast } from 'sonner';

interface ReportDisplayProps {
    report: ScoutingReport | null;
    isLoading?: boolean;
    onRegenerate?: () => void;
}

export function ReportDisplay({ report, isLoading = false, onRegenerate }: ReportDisplayProps) {
    if (isLoading) {
        return <ReportSkeleton />;
    }

    if (!report) {
        return (
            <Card className="flex min-h-[400px] flex-col items-center justify-center p-8 border-primary/10">
                <div className="text-center space-y-3">
                    <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-primary/20 to-accent/20 border border-primary/10">
                        <IconChartBar className="h-8 w-8 text-primary" />
                    </div>
                    <h3 className="font-semibold bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text">No Report Selected</h3>
                    <p className="text-sm text-muted-foreground max-w-sm">
                        Select a team and generate a report to see AI-powered analysis,
                        player insights, and strategic recommendations.
                    </p>
                </div>
            </Card>
        );
    }

    const handleExportPDF = () => {
        window.print();
        toast.success('Print dialog opened');
    };

    const overviewHighlights = extractHighlights(report.overview, report.game);
    const strategyHighlights = extractHighlights(report.teamStrategies, report.game);

    return (
        <div className="space-y-6 print:space-y-4">
            {/* Team Header */}
            <TeamHeader
                report={report}
                onExport={handleExportPDF}
                onRegenerate={onRegenerate}
            />

            {/* Main Content Tabs */}
            <Tabs defaultValue="overview" className="w-full">
                <TabsList className="grid w-full grid-cols-4 lg:w-auto lg:inline-grid">
                    <TabsTrigger value="overview" className="gap-2">
                        <IconChartBar className="h-4 w-4 hidden sm:block" />
                        Overview
                    </TabsTrigger>
                    <TabsTrigger value="players" className="gap-2">
                        <IconUser className="h-4 w-4 hidden sm:block" />
                        Players
                    </TabsTrigger>
                    <TabsTrigger value="strategy" className="gap-2">
                        <IconTarget className="h-4 w-4 hidden sm:block" />
                        Strategy
                    </TabsTrigger>
                    <TabsTrigger value="matches" className="gap-2">
                        <IconCalendar className="h-4 w-4 hidden sm:block" />
                        Matches
                    </TabsTrigger>
                </TabsList>

                {/* Overview Tab */}
                <TabsContent value="overview" className="space-y-4 mt-4">
                    <InsightCard
                        type="overview"
                        title="Team Overview"
                        content={report.overview}
                        highlights={overviewHighlights}
                    />

                    <InsightCard
                        type="recommendation"
                        title="Key Recommendations"
                        content={report.recommendations}
                        defaultOpen={true}
                    />

                    {/* Quick Player Preview */}
                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-base flex items-center justify-between">
                                <span className="flex items-center gap-2">
                                    <IconUser className="h-5 w-5" />
                                    Key Players
                                </span>
                                <Button variant="ghost" size="sm" asChild>
                                    <a href="#players">View All →</a>
                                </Button>
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="flex flex-wrap gap-2">
                                {report.playerAnalysis.slice(0, 5).map((player) => (
                                    <Badge
                                        key={player.playerId}
                                        variant="secondary"
                                        className="py-1.5 px-3"
                                    >
                                        <span className="font-medium">{player.nickname}</span>
                                        <span className="ml-2 text-muted-foreground">
                                            {player.role}
                                        </span>
                                    </Badge>
                                ))}
                            </div>
                        </CardContent>
                    </Card>
                </TabsContent>

                {/* Players Tab */}
                <TabsContent value="players" className="mt-4" id="players">
                    <RosterGrid
                        players={report.playerAnalysis}
                        game={report.game}
                    />
                </TabsContent>

                {/* Strategy Tab */}
                <TabsContent value="strategy" className="space-y-4 mt-4">
                    <InsightCard
                        type="strategy"
                        title="Team Strategies & Patterns"
                        content={report.teamStrategies}
                        highlights={strategyHighlights}
                    />

                    <InsightCard
                        type="recommendation"
                        title="Counter-Strategy Recommendations"
                        content={report.recommendations}
                    />
                </TabsContent>

                {/* Matches Tab */}
                <TabsContent value="matches" className="mt-4">
                    <MatchTimeline
                        series={report.rawData?.recentSeries || []}
                        teamName={report.teamName}
                    />
                </TabsContent>
            </Tabs>

            {/* Footer */}
            <div className="text-center text-xs text-muted-foreground print:block pt-4 border-t">
                <p>TeamLens • Data from GRID Esports • Analysis by Cerebras AI</p>
                <p className="mt-1">Report ID: {report.id}</p>
            </div>
        </div>
    );
}

function ReportSkeleton() {
    return (
        <div className="space-y-6">
            {/* Header Skeleton */}
            <Card className="overflow-hidden border-primary/10">
                <div className="h-32 bg-gradient-to-r from-primary/10 to-accent/10 animate-pulse" />
                <CardContent className="pt-12 pb-4">
                    <Skeleton className="h-8 w-48" />
                    <Skeleton className="mt-2 h-4 w-32" />
                    <Separator className="my-4" />
                    <div className="grid grid-cols-3 gap-4">
                        {[1, 2, 3].map((i) => (
                            <Skeleton key={i} className="h-16 rounded-lg" />
                        ))}
                    </div>
                </CardContent>
            </Card>

            {/* Tabs Skeleton */}
            <Skeleton className="h-10 w-full max-w-md" />

            {/* Content Skeleton */}
            {[1, 2].map((i) => (
                <Card key={i} className="border-primary/5">
                    <CardHeader>
                        <Skeleton className="h-6 w-32" />
                    </CardHeader>
                    <CardContent>
                        <Skeleton className="h-4 w-full" />
                        <Skeleton className="h-4 w-full mt-2" />
                        <Skeleton className="h-4 w-3/4 mt-2" />
                    </CardContent>
                </Card>
            ))}
        </div>
    );
}

// Keep the text export function for clipboard
function formatReportAsText(report: ScoutingReport): string {
    const lines = [
        `SCOUTING REPORT: ${report.teamName}`,
        `Game: ${report.game === 'valorant' ? 'VALORANT' : 'League of Legends'}`,
        `Generated: ${new Date(report.generatedAt).toLocaleString()}`,
        '',
        '=== OVERVIEW ===',
        report.overview,
        '',
        '=== PLAYER ANALYSIS ===',
        ...report.playerAnalysis.map((p) => {
            const hasStats = p.avgKills > 0 || p.avgDeaths > 0 || p.winRate > 0;
            const statsLine = hasStats
                ? `  Stats: ${p.avgKills.toFixed(1)} avg kills | ${p.avgDeaths.toFixed(1)} avg deaths | ${p.winRate.toFixed(1)}% win rate\n`
                : '';
            return `${p.nickname} (${p.role})\n${statsLine}  ${p.insights}`;
        }),
        '',
        '=== TEAM STRATEGIES ===',
        report.teamStrategies,
        '',
        '=== RECOMMENDATIONS ===',
        report.recommendations,
        '',
        '---',
        'Data: GRID Esports API | Analysis: Cerebras AI',
        `Report ID: ${report.id}`
    ];

    return lines.join('\n');
}
