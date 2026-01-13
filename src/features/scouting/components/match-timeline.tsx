'use client';

/**
 * MatchTimeline Component
 * Visual timeline of recent matches with results
 */

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { IconCalendar, IconClock, IconTrophy } from '@tabler/icons-react';
import type { Series } from '@/types/scouting';

interface MatchTimelineProps {
    series: Series[];
    teamName: string;
}

export function MatchTimeline({ series, teamName }: MatchTimelineProps) {
    if (series.length === 0) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-base">
                        <IconCalendar className="h-5 w-5" />
                        Match Schedule
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <p className="text-sm text-muted-foreground">
                        No match data available for this team.
                    </p>
                </CardContent>
            </Card>
        );
    }

    // Separate upcoming and past matches
    const now = new Date();
    const upcomingMatches = series.filter(m => new Date(m.startTimeScheduled) > now);
    const pastMatches = series.filter(m => new Date(m.startTimeScheduled) <= now);

    return (
        <div className="space-y-6">
            {/* Upcoming Matches */}
            {upcomingMatches.length > 0 && (
                <Card>
                    <CardHeader className="pb-3">
                        <CardTitle className="flex items-center gap-2 text-base">
                            <IconClock className="h-5 w-5 text-blue-500" />
                            Upcoming Matches ({upcomingMatches.length})
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-3">
                            {upcomingMatches.slice(0, 5).map((match) => (
                                <MatchCard
                                    key={match.id}
                                    match={match}
                                    teamName={teamName}
                                    isUpcoming={true}
                                />
                            ))}
                        </div>
                    </CardContent>
                </Card>
            )}

            {/* Past Matches */}
            {pastMatches.length > 0 && (
                <Card>
                    <CardHeader className="pb-3">
                        <CardTitle className="flex items-center gap-2 text-base">
                            <IconTrophy className="h-5 w-5 text-amber-500" />
                            Recent Results ({pastMatches.length})
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-3">
                            {pastMatches.slice(0, 5).map((match) => (
                                <MatchCard
                                    key={match.id}
                                    match={match}
                                    teamName={teamName}
                                    isUpcoming={false}
                                />
                            ))}
                        </div>
                    </CardContent>
                </Card>
            )}

            {/* Show all matches if no separation */}
            {upcomingMatches.length === 0 && pastMatches.length === 0 && (
                <Card>
                    <CardHeader className="pb-3">
                        <CardTitle className="flex items-center gap-2 text-base">
                            <IconCalendar className="h-5 w-5" />
                            Matches ({series.length})
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-3">
                            {series.slice(0, 10).map((match) => (
                                <MatchCard
                                    key={match.id}
                                    match={match}
                                    teamName={teamName}
                                    isUpcoming={new Date(match.startTimeScheduled) > now}
                                />
                            ))}
                        </div>
                    </CardContent>
                </Card>
            )}

            {/* Info about data */}
            <p className="text-xs text-muted-foreground text-center">
                Match schedules from GRID Esports API. Detailed scores may not be available for all matches.
            </p>
        </div>
    );
}

function MatchCard({
    match,
    teamName,
    isUpcoming
}: {
    match: Series;
    teamName: string;
    isUpcoming: boolean;
}) {
    const opponent = match.teams.find(
        t => t.name.toLowerCase() !== teamName.toLowerCase()
    );
    const teamScore = match.teams.find(
        t => t.name.toLowerCase() === teamName.toLowerCase()
    );
    const matchDate = new Date(match.startTimeScheduled);

    // Check if we have actual score data (not just 0-0)
    const hasScoreData = teamScore && opponent &&
        (teamScore.scoreAdvantage !== 0 || opponent.scoreAdvantage !== 0);
    const isWin = hasScoreData && teamScore!.scoreAdvantage > opponent!.scoreAdvantage;
    const isLoss = hasScoreData && teamScore!.scoreAdvantage < opponent!.scoreAdvantage;

    return (
        <TooltipProvider>
            <Tooltip>
                <TooltipTrigger asChild>
                    <div className={`flex items-center gap-3 p-3 rounded-lg border transition-colors hover:bg-muted/50 ${isUpcoming
                            ? 'border-blue-500/30 bg-blue-500/5'
                            : hasScoreData
                                ? isWin
                                    ? 'border-green-500/30 bg-green-500/5'
                                    : isLoss
                                        ? 'border-red-500/30 bg-red-500/5'
                                        : 'border-muted'
                                : 'border-muted'
                        }`}>
                        {/* Status Indicator */}
                        <div className={`h-2 w-2 rounded-full shrink-0 ${isUpcoming
                                ? 'bg-blue-500 animate-pulse'
                                : hasScoreData
                                    ? isWin ? 'bg-green-500' : isLoss ? 'bg-red-500' : 'bg-muted-foreground'
                                    : 'bg-muted-foreground'
                            }`} />

                        {/* Match Info */}
                        <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-medium">
                                    vs {opponent?.name || 'TBD'}
                                </span>
                                {isUpcoming ? (
                                    <Badge variant="outline" className="text-xs border-blue-500/50 text-blue-500">
                                        <IconClock className="h-3 w-3 mr-1" />
                                        Scheduled
                                    </Badge>
                                ) : hasScoreData ? (
                                    <Badge
                                        variant={isWin ? 'default' : 'destructive'}
                                        className="text-xs"
                                    >
                                        {isWin ? 'W' : 'L'} {teamScore?.scoreAdvantage} - {opponent?.scoreAdvantage}
                                    </Badge>
                                ) : (
                                    <Badge variant="secondary" className="text-xs">
                                        Played
                                    </Badge>
                                )}
                            </div>
                            <p className="text-xs text-muted-foreground mt-0.5 truncate">
                                {match.tournament}
                            </p>
                        </div>

                        {/* Date */}
                        <div className="text-right shrink-0">
                            <p className="text-sm font-medium">
                                {formatMatchDate(matchDate, isUpcoming)}
                            </p>
                            <p className="text-xs text-muted-foreground">
                                {matchDate.toLocaleTimeString('en-US', {
                                    hour: 'numeric',
                                    minute: '2-digit',
                                    hour12: true
                                })}
                            </p>
                        </div>
                    </div>
                </TooltipTrigger>
                <TooltipContent side="left" className="max-w-xs">
                    <div className="text-sm space-y-1">
                        <p className="font-medium">{match.tournament}</p>
                        <p className="text-muted-foreground">{match.format}</p>
                        <p className="text-muted-foreground">
                            {matchDate.toLocaleDateString('en-US', {
                                weekday: 'long',
                                year: 'numeric',
                                month: 'long',
                                day: 'numeric'
                            })}
                        </p>
                        {!isUpcoming && !hasScoreData && (
                            <p className="text-xs text-amber-500 mt-2">
                                Detailed score not available from API
                            </p>
                        )}
                    </div>
                </TooltipContent>
            </Tooltip>
        </TooltipProvider>
    );
}

function formatMatchDate(date: Date, isUpcoming: boolean): string {
    const now = new Date();
    const diff = date.getTime() - now.getTime();
    const absDiff = Math.abs(diff);

    // Same day
    if (absDiff < 86400000 && date.getDate() === now.getDate()) {
        return 'Today';
    }

    // Future dates
    if (isUpcoming) {
        if (diff < 172800000) return 'Tomorrow';
        if (diff < 604800000) {
            const days = Math.ceil(diff / 86400000);
            return `In ${days} days`;
        }
    } else {
        // Past dates
        if (absDiff < 172800000) return 'Yesterday';
        if (absDiff < 604800000) {
            const days = Math.floor(absDiff / 86400000);
            return `${days}d ago`;
        }
    }

    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}
