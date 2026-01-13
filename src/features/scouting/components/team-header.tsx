'use client';

/**
 * TeamHeader Component
 * Enhanced team header with logo, colors, and quick stats
 */

import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import {
    IconDownload,
    IconCopy,
    IconShare,
    IconRefresh,
    IconCalendar,
    IconUsers,
    IconTrophy
} from '@tabler/icons-react';
import type { ScoutingReport, Series } from '@/types/scouting';
import { toast } from 'sonner';

interface TeamHeaderProps {
    report: ScoutingReport;
    onExport?: () => void;
    onRegenerate?: () => void;
}

export function TeamHeader({ report, onExport, onRegenerate }: TeamHeaderProps) {
    const handleCopy = async () => {
        const text = `Scouting Report: ${report.teamName}\n\n${report.overview}`;
        await navigator.clipboard.writeText(text);
        toast.success('Overview copied to clipboard');
    };

    const handleShare = async () => {
        if (navigator.share) {
            try {
                await navigator.share({
                    title: `Scouting Report: ${report.teamName}`,
                    text: report.overview.slice(0, 200) + '...',
                    url: window.location.href
                });
            } catch (e) {
                // User cancelled or share failed
            }
        } else {
            await navigator.clipboard.writeText(window.location.href);
            toast.success('Link copied to clipboard');
        }
    };

    // Calculate quick stats from raw data
    const matchCount = report.rawData?.recentSeries?.length || 0;
    const playerCount = report.playerAnalysis?.length || 0;

    // Get recent tournament
    const recentTournament = report.rawData?.recentSeries?.[0]?.tournament || 'Unknown';

    return (
        <Card className="overflow-hidden">
            {/* Team Banner */}
            <div
                className="relative h-32 bg-gradient-to-r from-primary/20 to-primary/5"
                style={{
                    background: report.rawData?.roster?.[0]
                        ? `linear-gradient(135deg, ${getTeamColor(report.game)}20 0%, ${getTeamColor(report.game)}05 100%)`
                        : undefined
                }}
            >
                {/* Team Logo */}
                <div className="absolute -bottom-8 left-6">
                    <div
                        className="flex h-20 w-20 items-center justify-center rounded-xl border-4 border-background shadow-lg"
                        style={{ backgroundColor: getTeamColor(report.game) }}
                    >
                        <span className="text-3xl font-bold text-white">
                            {report.teamName.charAt(0)}
                        </span>
                    </div>
                </div>

                {/* Actions */}
                <div className="absolute right-4 top-4 flex gap-2">
                    <Button variant="secondary" size="sm" onClick={handleCopy}>
                        <IconCopy className="h-4 w-4" />
                    </Button>
                    <Button variant="secondary" size="sm" onClick={handleShare}>
                        <IconShare className="h-4 w-4" />
                    </Button>
                    {onExport && (
                        <Button variant="secondary" size="sm" onClick={onExport}>
                            <IconDownload className="h-4 w-4" />
                        </Button>
                    )}
                </div>
            </div>

            <CardContent className="pt-12 pb-4">
                {/* Team Name & Badge */}
                <div className="flex items-start justify-between">
                    <div>
                        <h1 className="text-2xl font-bold">{report.teamName}</h1>
                        <div className="flex items-center gap-2 mt-1">
                            <Badge
                                variant={report.game === 'valorant' ? 'destructive' : 'default'}
                                className="text-xs"
                            >
                                {report.game === 'valorant' ? 'VALORANT' : 'League of Legends'}
                            </Badge>
                            <span className="text-sm text-muted-foreground">
                                Generated {formatDate(report.generatedAt)}
                            </span>
                        </div>
                    </div>

                    {onRegenerate && (
                        <Button variant="outline" size="sm" onClick={onRegenerate}>
                            <IconRefresh className="mr-2 h-4 w-4" />
                            Regenerate
                        </Button>
                    )}
                </div>

                <Separator className="my-4" />

                {/* Quick Stats */}
                <div className="grid grid-cols-3 gap-4">
                    <QuickStat
                        icon={<IconUsers className="h-4 w-4" />}
                        label="Roster Size"
                        value={playerCount.toString()}
                    />
                    <QuickStat
                        icon={<IconCalendar className="h-4 w-4" />}
                        label="Recent Matches"
                        value={matchCount.toString()}
                    />
                    <QuickStat
                        icon={<IconTrophy className="h-4 w-4" />}
                        label="Tournament"
                        value={truncate(recentTournament, 20)}
                    />
                </div>
            </CardContent>
        </Card>
    );
}

function QuickStat({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
    return (
        <div className="flex items-center gap-3 rounded-lg bg-gradient-to-br from-muted/50 to-accent/20 p-3 border border-border/50">
            <div className="text-primary">{icon}</div>
            <div>
                <p className="text-xs text-muted-foreground">{label}</p>
                <p className="font-medium text-sm">{value}</p>
            </div>
        </div>
    );
}

function getTeamColor(game: string): string {
    // Using theme-aligned colors (chart-5 for VALORANT, chart-2 for LoL)
    return game === 'valorant' ? 'oklch(0.65 0.2 25)' : 'oklch(0.75 0.18 200)';
}

function formatDate(date: Date | string): string {
    const d = typeof date === 'string' ? new Date(date) : date;
    return d.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
    });
}

function truncate(str: string, length: number): string {
    if (str.length <= length) return str;
    return str.slice(0, length) + '...';
}
