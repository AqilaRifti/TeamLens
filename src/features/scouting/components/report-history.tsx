'use client';

/**
 * ReportHistory Component
 * Enhanced list of previously generated scouting reports
 */

import { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger
} from '@/components/ui/alert-dialog';
import {
    IconTrash,
    IconEye,
    IconFileText,
    IconCalendar,
    IconChevronRight
} from '@tabler/icons-react';
import type { ScoutingReportSummary } from '@/types/scouting';
import { toast } from 'sonner';

interface ReportHistoryProps {
    reports: ScoutingReportSummary[];
    isLoading?: boolean;
    onSelect: (reportId: string) => void;
    onDelete: (reportId: string) => void;
}

export function ReportHistory({
    reports,
    isLoading = false,
    onSelect,
    onDelete
}: ReportHistoryProps) {
    const [deletingId, setDeletingId] = useState<string | null>(null);

    const handleDelete = async (reportId: string) => {
        setDeletingId(reportId);
        try {
            const response = await fetch(`/api/reports/${reportId}`, {
                method: 'DELETE'
            });

            if (response.ok) {
                onDelete(reportId);
                toast.success('Report deleted');
            } else {
                toast.error('Failed to delete report');
            }
        } catch (error) {
            toast.error('Failed to delete report');
        } finally {
            setDeletingId(null);
        }
    };

    if (isLoading) {
        return (
            <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                    <Card key={i}>
                        <CardContent className="flex items-center justify-between p-4">
                            <div className="flex items-center gap-4">
                                <Skeleton className="h-12 w-12 rounded-xl" />
                                <div>
                                    <Skeleton className="h-5 w-32" />
                                    <Skeleton className="mt-1.5 h-4 w-24" />
                                </div>
                            </div>
                            <Skeleton className="h-9 w-20" />
                        </CardContent>
                    </Card>
                ))}
            </div>
        );
    }

    if (reports.length === 0) {
        return (
            <Card className="flex min-h-[250px] flex-col items-center justify-center p-8">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-muted mb-4">
                    <IconFileText className="h-8 w-8 text-muted-foreground" />
                </div>
                <h3 className="font-semibold text-lg">No Reports Yet</h3>
                <p className="text-center text-muted-foreground mt-1 max-w-sm">
                    Generate your first scouting report to analyze opponent teams
                    and get AI-powered insights.
                </p>
            </Card>
        );
    }

    return (
        <div className="space-y-3">
            {reports.map((report) => {
                const isValorant = report.game === 'valorant';
                const gameColor = isValorant ? '#FF4655' : '#0BC6E3';

                return (
                    <Card
                        key={report.id}
                        className="group overflow-hidden transition-all hover:shadow-md hover:border-primary/30"
                    >
                        <CardContent className="p-0">
                            <div
                                role="button"
                                tabIndex={0}
                                onClick={() => onSelect(report.id)}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter' || e.key === ' ') {
                                        e.preventDefault();
                                        onSelect(report.id);
                                    }
                                }}
                                className="flex w-full items-center gap-4 p-4 text-left cursor-pointer"
                            >
                                {/* Team Avatar */}
                                <div
                                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl transition-transform group-hover:scale-105"
                                    style={{ backgroundColor: `${gameColor}20` }}
                                >
                                    <span
                                        className="text-xl font-bold"
                                        style={{ color: gameColor }}
                                    >
                                        {report.teamName.charAt(0)}
                                    </span>
                                </div>

                                {/* Report Info */}
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2">
                                        <h3 className="font-semibold truncate">
                                            {report.teamName}
                                        </h3>
                                        <Badge
                                            variant={isValorant ? 'destructive' : 'default'}
                                            className="shrink-0 text-xs"
                                        >
                                            {isValorant ? 'VAL' : 'LoL'}
                                        </Badge>
                                    </div>
                                    <div className="flex items-center gap-2 mt-1 text-sm text-muted-foreground">
                                        <IconCalendar className="h-3.5 w-3.5" />
                                        <span>{formatDate(report.generatedAt)}</span>
                                    </div>
                                </div>

                                {/* Actions */}
                                <div className="flex items-center gap-2 shrink-0">
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        className="opacity-0 group-hover:opacity-100 transition-opacity"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            onSelect(report.id);
                                        }}
                                    >
                                        <IconEye className="h-4 w-4 mr-1" />
                                        View
                                    </Button>

                                    <AlertDialog>
                                        <AlertDialogTrigger asChild>
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity"
                                                disabled={deletingId === report.id}
                                                onClick={(e) => e.stopPropagation()}
                                            >
                                                <IconTrash className="h-4 w-4 text-destructive" />
                                            </Button>
                                        </AlertDialogTrigger>
                                        <AlertDialogContent>
                                            <AlertDialogHeader>
                                                <AlertDialogTitle>Delete Report</AlertDialogTitle>
                                                <AlertDialogDescription>
                                                    Are you sure you want to delete the scouting report for{' '}
                                                    <strong>{report.teamName}</strong>? This action cannot be
                                                    undone.
                                                </AlertDialogDescription>
                                            </AlertDialogHeader>
                                            <AlertDialogFooter>
                                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                <AlertDialogAction
                                                    onClick={() => handleDelete(report.id)}
                                                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                                >
                                                    Delete
                                                </AlertDialogAction>
                                            </AlertDialogFooter>
                                        </AlertDialogContent>
                                    </AlertDialog>

                                    <IconChevronRight className="h-5 w-5 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                );
            })}
        </div>
    );
}

function formatDate(date: Date | string): string {
    const d = typeof date === 'string' ? new Date(date) : date;
    const now = new Date();
    const diff = now.getTime() - d.getTime();

    // Less than 1 minute
    if (diff < 60000) {
        return 'Just now';
    }

    // Less than 1 hour
    if (diff < 3600000) {
        const minutes = Math.floor(diff / 60000);
        return `${minutes} minute${minutes !== 1 ? 's' : ''} ago`;
    }

    // Less than 24 hours
    if (diff < 86400000) {
        const hours = Math.floor(diff / 3600000);
        return `${hours} hour${hours !== 1 ? 's' : ''} ago`;
    }

    // Less than 7 days
    if (diff < 604800000) {
        const days = Math.floor(diff / 86400000);
        return `${days} day${days !== 1 ? 's' : ''} ago`;
    }

    // Otherwise show full date
    return d.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: d.getFullYear() !== now.getFullYear() ? 'numeric' : undefined
    });
}
