'use client';

/**
 * TeamSearch Component
 * Search and select opponent teams
 */

import { useState, useEffect, useCallback } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { IconSearch, IconX } from '@tabler/icons-react';
import type { Team, Game } from '@/types/scouting';

interface TeamSearchProps {
    game: Game;
    onTeamSelect: (team: Team) => void;
    selectedTeam?: Team | null;
    disabled?: boolean;
}

export function TeamSearch({
    game,
    onTeamSelect,
    selectedTeam,
    disabled = false
}: TeamSearchProps) {
    const [query, setQuery] = useState('');
    const [results, setResults] = useState<Team[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [showResults, setShowResults] = useState(false);

    // Debounced search
    const searchTeams = useCallback(
        async (searchQuery: string) => {
            if (!searchQuery.trim()) {
                setResults([]);
                return;
            }

            setIsLoading(true);
            try {
                const response = await fetch('/api/teams/search', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ query: searchQuery, game })
                });

                if (response.ok) {
                    const data = await response.json();
                    setResults(data.teams || []);
                }
            } catch (error) {
                console.error('Search error:', error);
                setResults([]);
            } finally {
                setIsLoading(false);
            }
        },
        [game]
    );

    // Debounce effect
    useEffect(() => {
        const timer = setTimeout(() => {
            if (query.trim()) {
                searchTeams(query);
                setShowResults(true);
            } else {
                setResults([]);
                setShowResults(false);
            }
        }, 300);

        return () => clearTimeout(timer);
    }, [query, searchTeams]);

    const handleSelect = (team: Team) => {
        onTeamSelect(team);
        setQuery('');
        setShowResults(false);
        setResults([]);
    };

    const clearSelection = () => {
        onTeamSelect(null as unknown as Team);
    };

    if (selectedTeam) {
        return (
            <div className="flex flex-col gap-2">
                <label className="text-sm font-medium text-muted-foreground">
                    Selected Team
                </label>
                <Card className="flex items-center justify-between p-4">
                    <div className="flex items-center gap-3">
                        {selectedTeam.logoUrl ? (
                            <img
                                src={selectedTeam.logoUrl}
                                alt={selectedTeam.name}
                                className="h-10 w-10 rounded object-contain"
                            />
                        ) : (
                            <div
                                className="flex h-10 w-10 items-center justify-center rounded"
                                style={{
                                    backgroundColor: selectedTeam.colorPrimary || '#374151'
                                }}
                            >
                                <span className="text-lg font-bold text-white">
                                    {selectedTeam.name.charAt(0)}
                                </span>
                            </div>
                        )}
                        <div>
                            <p className="font-semibold">{selectedTeam.name}</p>
                            <p className="text-sm text-muted-foreground capitalize">
                                {selectedTeam.game === 'lol' ? 'League of Legends' : 'VALORANT'}
                            </p>
                        </div>
                    </div>
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={clearSelection}
                        disabled={disabled}
                    >
                        <IconX className="h-4 w-4" />
                    </Button>
                </Card>
            </div>
        );
    }

    return (
        <div className="relative flex flex-col gap-2">
            <label className="text-sm font-medium text-muted-foreground">
                Search Opponent Team
            </label>
            <div className="relative">
                <IconSearch className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                    placeholder="Search for a team..."
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onFocus={() => query.trim() && setShowResults(true)}
                    disabled={disabled}
                    className="pl-10"
                />
            </div>

            {showResults && (
                <Card className="absolute top-full z-50 mt-1 max-h-64 w-full overflow-auto">
                    {isLoading ? (
                        <div className="space-y-2 p-2">
                            {[1, 2, 3].map((i) => (
                                <div key={i} className="flex items-center gap-3 p-2">
                                    <Skeleton className="h-8 w-8 rounded" />
                                    <Skeleton className="h-4 w-32" />
                                </div>
                            ))}
                        </div>
                    ) : results.length > 0 ? (
                        <div className="p-1">
                            {results.map((team) => (
                                <button
                                    key={team.id}
                                    onClick={() => handleSelect(team)}
                                    className="flex w-full items-center gap-3 rounded p-2 text-left hover:bg-accent"
                                >
                                    {team.logoUrl ? (
                                        <img
                                            src={team.logoUrl}
                                            alt={team.name}
                                            className="h-8 w-8 rounded object-contain"
                                        />
                                    ) : (
                                        <div
                                            className="flex h-8 w-8 items-center justify-center rounded"
                                            style={{
                                                backgroundColor: team.colorPrimary || '#374151'
                                            }}
                                        >
                                            <span className="text-sm font-bold text-white">
                                                {team.name.charAt(0)}
                                            </span>
                                        </div>
                                    )}
                                    <span className="font-medium">{team.name}</span>
                                </button>
                            ))}
                        </div>
                    ) : query.trim() ? (
                        <div className="p-4 text-center text-sm text-muted-foreground">
                            No teams found for &quot;{query}&quot;
                        </div>
                    ) : null}
                </Card>
            )}
        </div>
    );
}
