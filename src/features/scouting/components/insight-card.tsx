'use client';

/**
 * InsightCard Component
 * Styled card for displaying analysis sections with icons
 */

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
    Collapsible,
    CollapsibleContent,
    CollapsibleTrigger
} from '@/components/ui/collapsible';
import {
    IconChevronDown,
    IconChartBar,
    IconTarget,
    IconBulb,
    IconAlertTriangle,
    IconShield,
    IconSword,
    IconCopy
} from '@tabler/icons-react';
import { toast } from 'sonner';

type InsightType = 'overview' | 'strategy' | 'recommendation' | 'strength' | 'weakness';

interface InsightCardProps {
    type: InsightType;
    title: string;
    content: string;
    highlights?: string[];
    defaultOpen?: boolean;
}

const typeConfig: Record<InsightType, {
    icon: React.ReactNode;
    color: string;
    bgColor: string;
    borderColor: string;
}> = {
    overview: {
        icon: <IconChartBar className="h-5 w-5" />,
        color: 'text-blue-500',
        bgColor: 'bg-blue-500/10',
        borderColor: 'border-l-blue-500'
    },
    strategy: {
        icon: <IconTarget className="h-5 w-5" />,
        color: 'text-purple-500',
        bgColor: 'bg-purple-500/10',
        borderColor: 'border-l-purple-500'
    },
    recommendation: {
        icon: <IconBulb className="h-5 w-5" />,
        color: 'text-amber-500',
        bgColor: 'bg-amber-500/10',
        borderColor: 'border-l-amber-500'
    },
    strength: {
        icon: <IconSword className="h-5 w-5" />,
        color: 'text-green-500',
        bgColor: 'bg-green-500/10',
        borderColor: 'border-l-green-500'
    },
    weakness: {
        icon: <IconShield className="h-5 w-5" />,
        color: 'text-red-500',
        bgColor: 'bg-red-500/10',
        borderColor: 'border-l-red-500'
    }
};

export function InsightCard({
    type,
    title,
    content,
    highlights = [],
    defaultOpen = true
}: InsightCardProps) {
    const [isOpen, setIsOpen] = useState(defaultOpen);
    const config = typeConfig[type];

    const handleCopy = async () => {
        await navigator.clipboard.writeText(content);
        toast.success('Copied to clipboard');
    };

    // Parse content into paragraphs
    const paragraphs = content.split('\n\n').filter(p => p.trim());

    return (
        <Card className={`border-l-4 ${config.borderColor} overflow-hidden`}>
            <Collapsible open={isOpen} onOpenChange={setIsOpen}>
                <CollapsibleTrigger asChild>
                    <CardHeader className="cursor-pointer hover:bg-muted/50 transition-colors py-4">
                        <div className="flex items-center justify-between">
                            <CardTitle className="flex items-center gap-3 text-base">
                                <div className={`p-2 rounded-lg ${config.bgColor}`}>
                                    <span className={config.color}>{config.icon}</span>
                                </div>
                                {title}
                            </CardTitle>
                            <div className="flex items-center gap-2">
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        handleCopy();
                                    }}
                                >
                                    <IconCopy className="h-4 w-4" />
                                </Button>
                                <IconChevronDown className={`h-5 w-5 text-muted-foreground transition-transform ${isOpen ? 'rotate-180' : ''
                                    }`} />
                            </div>
                        </div>
                    </CardHeader>
                </CollapsibleTrigger>

                <CollapsibleContent>
                    <CardContent className="pt-0 pb-4">
                        {/* Highlights */}
                        {highlights.length > 0 && (
                            <div className="flex flex-wrap gap-2 mb-4">
                                {highlights.map((highlight, i) => (
                                    <Badge key={i} variant="secondary" className="text-xs">
                                        {highlight}
                                    </Badge>
                                ))}
                            </div>
                        )}

                        {/* Content */}
                        <div className="space-y-3">
                            {paragraphs.map((paragraph, i) => (
                                <p key={i} className="text-sm leading-relaxed text-muted-foreground">
                                    {paragraph}
                                </p>
                            ))}
                        </div>
                    </CardContent>
                </CollapsibleContent>
            </Collapsible>
        </Card>
    );
}

/**
 * Extract key points from text for highlights
 */
export function extractHighlights(text: string, game: 'valorant' | 'lol'): string[] {
    const highlights: string[] = [];
    const lowerText = text.toLowerCase();

    if (game === 'valorant') {
        // VALORANT agents
        const agents = ['jett', 'raze', 'phoenix', 'reyna', 'yoru', 'neon', 'iso', 'clove',
            'brimstone', 'viper', 'omen', 'astra', 'harbor', 'sage', 'cypher', 'killjoy',
            'chamber', 'deadlock', 'sova', 'breach', 'skye', 'kayo', 'fade', 'gekko', 'vyse'];
        agents.forEach(agent => {
            if (lowerText.includes(agent)) {
                highlights.push(agent.charAt(0).toUpperCase() + agent.slice(1));
            }
        });

        // VALORANT maps
        const maps = ['bind', 'haven', 'split', 'ascent', 'icebox', 'breeze', 'fracture',
            'pearl', 'lotus', 'sunset', 'abyss'];
        maps.forEach(map => {
            if (lowerText.includes(map)) {
                highlights.push(map.charAt(0).toUpperCase() + map.slice(1));
            }
        });
    } else {
        // LoL champions (sample)
        const champions = ['faker', 'gumayusi', 'keria', 'zeus', 'oner', 'ahri', 'azir',
            'orianna', 'syndra', 'leblanc', 'zed', 'yasuo', 'yone', 'jinx', 'kaisa'];
        champions.forEach(champ => {
            if (lowerText.includes(champ)) {
                highlights.push(champ.charAt(0).toUpperCase() + champ.slice(1));
            }
        });
    }

    // Strategy keywords
    const strategies = ['aggressive', 'defensive', 'early game', 'late game', 'split push',
        'team fight', 'pick comp', 'dive comp', 'poke comp', 'fast execute', 'default'];
    strategies.forEach(strat => {
        if (lowerText.includes(strat)) {
            highlights.push(strat.split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' '));
        }
    });

    return Array.from(new Set(highlights)).slice(0, 6);
}
