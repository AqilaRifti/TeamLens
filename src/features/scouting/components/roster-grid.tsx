'use client';

/**
 * RosterGrid Component
 * Grid display of team roster with player cards
 */

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { IconUsers } from '@tabler/icons-react';
import { PlayerCard } from './player-card';
import type { PlayerAnalysis, Game } from '@/types/scouting';

interface RosterGridProps {
    players: PlayerAnalysis[];
    game: Game;
}

export function RosterGrid({ players, game }: RosterGridProps) {
    if (players.length === 0) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-base">
                        <IconUsers className="h-5 w-5" />
                        Roster
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <p className="text-sm text-muted-foreground">
                        No roster data available for this team.
                    </p>
                </CardContent>
            </Card>
        );
    }

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between">
                <h3 className="flex items-center gap-2 text-lg font-semibold">
                    <IconUsers className="h-5 w-5" />
                    Player Analysis ({players.length})
                </h3>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                {players.map((player, index) => (
                    <PlayerCard
                        key={player.playerId}
                        player={player}
                        game={game}
                        index={index}
                    />
                ))}
            </div>
        </div>
    );
}
