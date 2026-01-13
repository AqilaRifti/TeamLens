'use client';

/**
 * GameSelector Component
 * Toggle between VALORANT and League of Legends
 */

import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import type { Game } from '@/types/scouting';

interface GameSelectorProps {
    selectedGame: Game;
    onGameChange: (game: Game) => void;
    disabled?: boolean;
}

export function GameSelector({
    selectedGame,
    onGameChange,
    disabled = false
}: GameSelectorProps) {
    return (
        <div className="flex flex-col gap-2">
            <label className="text-sm font-medium text-muted-foreground">
                Select Game
            </label>
            <ToggleGroup
                type="single"
                value={selectedGame}
                onValueChange={(value) => {
                    if (value) onGameChange(value as Game);
                }}
                disabled={disabled}
                className="justify-start"
            >
                <ToggleGroupItem
                    value="valorant"
                    aria-label="VALORANT"
                    className="data-[state=on]:bg-chart-5/20 data-[state=on]:text-chart-5 data-[state=on]:border-chart-5 transition-all"
                >
                    <ValorantIcon className="mr-2 h-4 w-4" />
                    VALORANT
                </ToggleGroupItem>
                <ToggleGroupItem
                    value="lol"
                    aria-label="League of Legends"
                    className="data-[state=on]:bg-chart-2/20 data-[state=on]:text-chart-2 data-[state=on]:border-chart-2 transition-all"
                >
                    <LoLIcon className="mr-2 h-4 w-4" />
                    League of Legends
                </ToggleGroupItem>
            </ToggleGroup>
        </div>
    );
}

// Simple game icons
function ValorantIcon({ className }: { className?: string }) {
    return (
        <svg
            className={className}
            viewBox="0 0 24 24"
            fill="currentColor"
            xmlns="http://www.w3.org/2000/svg"
        >
            <path d="M12 2L2 7v10l10 5 10-5V7L12 2zm0 2.18l7.5 3.75v7.14L12 18.82l-7.5-3.75V7.93L12 4.18z" />
            <path d="M12 6L6 9v6l6 3 6-3V9l-6-3z" />
        </svg>
    );
}

function LoLIcon({ className }: { className?: string }) {
    return (
        <svg
            className={className}
            viewBox="0 0 24 24"
            fill="currentColor"
            xmlns="http://www.w3.org/2000/svg"
        >
            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8z" />
            <path d="M12 6c-3.31 0-6 2.69-6 6s2.69 6 6 6 6-2.69 6-6-2.69-6-6-6zm0 10c-2.21 0-4-1.79-4-4s1.79-4 4-4 4 1.79 4 4-1.79 4-4 4z" />
        </svg>
    );
}
