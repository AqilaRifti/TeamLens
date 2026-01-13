'use client';

/**
 * Homepage - Scouting Report Generator
 * Public access - no authentication required
 * All scouting functionality in a single view
 */

import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger
} from '@/components/ui/collapsible';
import {
  IconChevronDown,
  IconChevronUp,
  IconHistory,
  IconSparkles,
  IconLoader2
} from '@tabler/icons-react';
import {
  GameSelector,
  TeamSearch,
  ReportDisplay,
  ReportHistory
} from '@/features/scouting/components';
import type { Game, Team, ScoutingReport, ScoutingReportSummary } from '@/types/scouting';
import { toast } from 'sonner';

export default function HomePage() {
  // State
  const [selectedGame, setSelectedGame] = useState<Game>('valorant');
  const [selectedTeam, setSelectedTeam] = useState<Team | null>(null);
  const [currentReport, setCurrentReport] = useState<ScoutingReport | null>(null);
  const [recentReports, setRecentReports] = useState<ScoutingReportSummary[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isLoadingHistory, setIsLoadingHistory] = useState(true);
  const [isHistoryOpen, setIsHistoryOpen] = useState(true);

  // Fetch recent reports on mount
  useEffect(() => {
    fetchRecentReports();
  }, []);

  const fetchRecentReports = async () => {
    setIsLoadingHistory(true);
    try {
      const response = await fetch('/api/reports?limit=5');
      if (response.ok) {
        const data = await response.json();
        setRecentReports(data.reports || []);
      }
    } catch (error) {
      console.error('Failed to fetch reports:', error);
    } finally {
      setIsLoadingHistory(false);
    }
  };

  const handleGameChange = (game: Game) => {
    setSelectedGame(game);
    setSelectedTeam(null); // Reset team when game changes
  };

  const handleTeamSelect = (team: Team | null) => {
    setSelectedTeam(team);
  };

  const handleGenerateReport = async () => {
    if (!selectedTeam) {
      toast.error('Please select a team first');
      return;
    }

    setIsGenerating(true);
    setCurrentReport(null);

    try {
      const response = await fetch('/api/reports/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          teamId: selectedTeam.id,
          game: selectedGame
        })
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to generate report');
      }

      const data = await response.json();
      setCurrentReport(data.report);
      toast.success('Report generated successfully!');

      // Refresh recent reports
      fetchRecentReports();
    } catch (error) {
      console.error('Generation error:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to generate report');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSelectHistoricalReport = async (reportId: string) => {
    try {
      const response = await fetch(`/api/reports/${reportId}`);
      if (response.ok) {
        const data = await response.json();
        setCurrentReport(data.report);
        // Update selected game/team to match the report
        if (data.report) {
          setSelectedGame(data.report.game);
        }
      } else {
        toast.error('Failed to load report');
      }
    } catch (error) {
      toast.error('Failed to load report');
    }
  };

  const handleDeleteReport = (reportId: string) => {
    setRecentReports((prev) => prev.filter((r) => r.id !== reportId));
    // Clear current report if it was deleted
    if (currentReport?.id === reportId) {
      setCurrentReport(null);
    }
  };

  const handleRegenerate = () => {
    if (currentReport) {
      // Set the team from current report and regenerate
      setSelectedTeam({
        id: currentReport.teamId,
        name: currentReport.teamName,
        game: currentReport.game,
        logoUrl: null,
        colorPrimary: null,
        colorSecondary: null
      });
      handleGenerateReport();
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-accent/10">
      {/* Header */}
      <header className="border-b bg-card/80 backdrop-blur-md sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-white to-white/70 text-primary shadow-lg shadow-primary/25">
                <IconSparkles className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-xl font-bold bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text">TeamLens</h1>
                <p className="text-sm text-muted-foreground">
                  See through the competition
                </p>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-6">
        <div className="grid gap-6 lg:grid-cols-[350px_1fr]">
          {/* Left Sidebar - Controls */}
          <div className="space-y-6">
            {/* Game & Team Selection */}
            <Card className="border-primary/10 shadow-lg shadow-primary/5">
              <CardHeader className="pb-4">
                <CardTitle className="text-lg flex items-center gap-2">
                  <span className="bg-gradient-to-r from-white to-chart-2 bg-clip-text text-transparent">Generate Report</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <GameSelector
                  selectedGame={selectedGame}
                  onGameChange={handleGameChange}
                  disabled={isGenerating}
                />

                <Separator className="bg-gradient-to-r from-transparent via-border to-transparent" />

                <TeamSearch
                  game={selectedGame}
                  onTeamSelect={handleTeamSelect}
                  selectedTeam={selectedTeam}
                  disabled={isGenerating}
                />

                <Button
                  onClick={handleGenerateReport}
                  disabled={!selectedTeam || isGenerating}
                  className="w-full bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70 shadow-lg shadow-primary/25 transition-all hover:shadow-xl hover:shadow-primary/30"
                  size="lg"
                >
                  {isGenerating ? (
                    <>
                      <IconLoader2 className="mr-2 h-4 w-4 animate-spin" />
                      Generating...
                    </>
                  ) : (
                    <>
                      <IconSparkles className="mr-2 h-4 w-4" />
                      Generate Report
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>

            {/* Recent Reports - Collapsible */}
            <Collapsible open={isHistoryOpen} onOpenChange={setIsHistoryOpen}>
              <Card className="border-chart-2/20">
                <CollapsibleTrigger asChild>
                  <CardHeader className="cursor-pointer hover:bg-accent/50 transition-colors rounded-t-lg">
                    <CardTitle className="flex items-center justify-between text-lg">
                      <span className="flex items-center gap-2">
                        <IconHistory className="h-5 w-5 text-chart-2" />
                        Recent Reports
                      </span>
                      {isHistoryOpen ? (
                        <IconChevronUp className="h-5 w-5 text-muted-foreground" />
                      ) : (
                        <IconChevronDown className="h-5 w-5 text-muted-foreground" />
                      )}
                    </CardTitle>
                  </CardHeader>
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <CardContent className="pt-0">
                    <ReportHistory
                      reports={recentReports}
                      isLoading={isLoadingHistory}
                      onSelect={handleSelectHistoricalReport}
                      onDelete={handleDeleteReport}
                    />
                  </CardContent>
                </CollapsibleContent>
              </Card>
            </Collapsible>
          </div>

          {/* Right Content - Report Display */}
          <div>
            <ReportDisplay
              report={currentReport}
              isLoading={isGenerating}
              onRegenerate={handleRegenerate}
            />
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t mt-auto">
        <div className="container mx-auto px-4 py-4">
          <p className="text-center text-sm text-muted-foreground">
            TeamLens • Data from GRID Esports • Analysis by Cerebras AI
          </p>
        </div>
      </footer>
    </div>
  );
}
