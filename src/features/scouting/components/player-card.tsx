'use client';

/**
 * PlayerCard Component
 * Enhanced player analysis card with visual indicators
 */

import { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import {
    Collapsible,
    CollapsibleContent,
    CollapsibleTrigger
} from '@/components/ui/collapsible';
import {
    IconChevronDown,
    IconUser,
    IconFlame,
    IconShield,
    IconStar,
    IconTarget
} from '@tabler/icons-react';
import type { PlayerAnalysis, Game } from '@/types/scouting';

interface PlayerCardProps {
    player: PlayerAnalysis;
    game: Game;
    index: number;
}

// Role colors and icons
const roleConfig: Record<string, { color: string; icon: React.ReactNode; bgColor: string }> = {
    // VALORANT roles
    'duelist': { color: 'text-red-500', bgColor: 'bg-red-500/10', icon: <IconFlame className="h-4 w-4" /> },
    'controller': { color: 'text-purple-500', bgColor: 'bg-purple-500/10', icon: <IconTarget className="h-4 w-4" /> },
    'sentinel': { color: 'text-green-500', bgColor: 'bg-green-500/10', icon: <IconShield className="h-4 w-4" /> },
    'initiator': { color: 'text-blue-500', bgColor: 'bg-blue-500/10', icon: <IconStar className="h-4 w-4" /> },
    // LoL roles
    'top': { color: 'text-amber-500', bgColor: 'bg-amber-500/10', icon: <IconShield className="h-4 w-4" /> },
    'jungle': { color: 'text-green-500', bgColor: 'bg-green-500/10', icon: <IconTarget className="h-4 w-4" /> },
    'mid': { color: 'text-purple-500', bgColor: 'bg-purple-500/10', icon: <IconFlame className="h-4 w-4" /> },
    'adc': { color: 'text-red-500', bgColor: 'bg-red-500/10', icon: <IconStar className="h-4 w-4" /> },
    'support': { color: 'text-blue-500', bgColor: 'bg-blue-500/10', icon: <IconShield className="h-4 w-4" /> },
    // Default
    'default': { color: 'text-muted-foreground', bgColor: 'bg-muted', icon: <IconUser className="h-4 w-4" /> }
};

function getRoleConfig(role: string) {
    const normalizedRole = role.toLowerCase();
    return roleConfig[normalizedRole] || roleConfig['default'];
}

export function PlayerCard({ player, game, index }: PlayerCardProps) {
    const [isOpen, setIsOpen] = useState(false);
    const config = getRoleConfig(player.role);
    const hasStats = player.avgKills > 0 || player.avgDeaths > 0 || player.winRate > 0;

    // Calculate KDA if we have stats
    const kda = hasStats && player.avgDeaths > 0
        ? (player.avgKills / player.avgDeaths).toFixed(2)
        : null;

    return (
        <Card className="overflow-hidden transition-all hover:shadow-md">
            <Collapsible open={isOpen} onOpenChange={setIsOpen}>
                <CollapsibleTrigger asChild>
                    <button className="w-full text-left">
                        <CardContent className="p-4">
                            <div className="flex items-center gap-3">
                                {/* Player Avatar */}
                                <div className={`flex h-12 w-12 items-center justify-center rounded-full ${config.bgColor}`}>
                                    <span className={`text-lg font-bold ${config.color}`}>
                                        {player.nickname.charAt(0).toUpperCase()}
                                    </span>
                                </div>

                                {/* Player Info */}
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2">
                                        <h4 className="font-semibold truncate">{player.nickname}</h4>
                                        <Badge
                                            variant="outline"
                                            className={`${config.color} border-current text-xs`}
                                        >
                                            <span className="mr-1">{config.icon}</span>
                                            {player.role}
                                        </Badge>
                                    </div>

                                    {/* Quick Stats */}
                                    {hasStats && (
                                        <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
                                            {kda && (
                                                <span className="flex items-center gap-1">
                                                    <IconTarget className="h-3 w-3" />
                                                    {kda} KDA
                                                </span>
                                            )}
                                            {player.winRate > 0 && (
                                                <span className={`flex items-center gap-1 ${player.winRate >= 50 ? 'text-green-500' : 'text-red-500'
                                                    }`}>
                                                    {player.winRate.toFixed(0)}% WR
                                                </span>
                                            )}
                                        </div>
                                    )}
                                </div>

                                {/* Expand Icon */}
                                <IconChevronDown className={`h-5 w-5 text-muted-foreground transition-transform ${isOpen ? 'rotate-180' : ''
                                    }`} />
                            </div>
                        </CardContent>
                    </button>
                </CollapsibleTrigger>

                <CollapsibleContent>
                    <div className="border-t px-4 pb-4 pt-3 space-y-3">
                        {/* Detailed Stats */}
                        {hasStats && (
                            <div className="grid grid-cols-3 gap-3">
                                <StatBox
                                    label="Avg Kills"
                                    value={player.avgKills.toFixed(1)}
                                    color="text-green-500"
                                />
                                <StatBox
                                    label="Avg Deaths"
                                    value={player.avgDeaths.toFixed(1)}
                                    color="text-red-500"
                                />
                                <StatBox
                                    label="Win Rate"
                                    value={`${player.winRate.toFixed(0)}%`}
                                    color={player.winRate >= 50 ? 'text-green-500' : 'text-amber-500'}
                                />
                            </div>
                        )}

                        {/* Game-specific info */}
                        {game === 'valorant' && player.topAgents && player.topAgents.length > 0 && (
                            <div>
                                <p className="text-xs text-muted-foreground mb-1">Top Agents</p>
                                <div className="flex flex-wrap gap-1">
                                    {player.topAgents.map((agent) => (
                                        <Badge key={agent} variant="secondary" className="text-xs">
                                            {agent}
                                        </Badge>
                                    ))}
                                </div>
                            </div>
                        )}

                        {game === 'lol' && player.championPool && player.championPool.length > 0 && (
                            <div>
                                <p className="text-xs text-muted-foreground mb-1">Champion Pool</p>
                                <div className="flex flex-wrap gap-1">
                                    {player.championPool.map((champ) => (
                                        <Badge key={champ} variant="secondary" className="text-xs">
                                            {champ}
                                        </Badge>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Insights */}
                        <div>
                            <p className="text-xs text-muted-foreground mb-1">Analysis</p>
                            <p className="text-sm leading-relaxed">{player.insights}</p>
                        </div>
                    </div>
                </CollapsibleContent>
            </Collapsible>
        </Card>
    );
}

function StatBox({ label, value, color }: { label: string; value: string; color: string }) {
    return (
        <div className="rounded-lg bg-muted/50 p-2 text-center">
            <p className="text-xs text-muted-foreground">{label}</p>
            <p className={`font-semibold ${color}`}>{value}</p>
        </div>
    );
}
