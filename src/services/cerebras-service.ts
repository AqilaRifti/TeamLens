/**
 * Cerebras AI Service
 * Provides AI-powered analysis for scouting reports with load-balanced API keys
 */

import Cerebras from '@cerebras/cerebras_cloud_sdk';
import { env } from '@/lib/env';
import type {
    Game,
    RawTeamData,
    GeneratedReportContent
} from '@/types/scouting';

// =============================================================================
// Cerebras Service Class
// =============================================================================

export class CerebrasService {
    private apiKeys: string[];
    private currentKeyIndex: number = 0;
    private model: string;
    private keyUsageCount: Map<string, number> = new Map();

    constructor(apiKeys?: string[]) {
        this.apiKeys = apiKeys || env.cerebras.apiKeys;
        this.model = env.cerebras.model;

        // Initialize usage tracking
        for (const key of this.apiKeys) {
            this.keyUsageCount.set(key, 0);
        }
    }

    /**
     * Get the next API key using round-robin load balancing
     */
    getNextApiKey(): string {
        if (this.apiKeys.length === 0) {
            throw new Error('No Cerebras API keys configured');
        }

        const key = this.apiKeys[this.currentKeyIndex];
        this.currentKeyIndex = (this.currentKeyIndex + 1) % this.apiKeys.length;

        // Track usage
        const currentCount = this.keyUsageCount.get(key) || 0;
        this.keyUsageCount.set(key, currentCount + 1);

        return key;
    }

    /**
     * Get usage statistics for all API keys
     */
    getKeyUsageStats(): Map<string, number> {
        return new Map(this.keyUsageCount);
    }

    /**
     * Reset usage statistics
     */
    resetKeyUsageStats(): void {
        for (const key of this.apiKeys) {
            this.keyUsageCount.set(key, 0);
        }
        this.currentKeyIndex = 0;
    }

    /**
     * Create a Cerebras client with the specified API key
     */
    private createClient(apiKey: string): Cerebras {
        return new Cerebras({ apiKey });
    }

    /**
     * Call Cerebras API with retry logic and key rotation on failure
     */
    private async callWithRetry(
        prompt: string,
        systemPrompt: string,
        maxRetries: number = 3
    ): Promise<string> {
        let lastError: Error | null = null;
        const triedKeys = new Set<string>();

        for (let attempt = 0; attempt < maxRetries; attempt++) {
            const apiKey = this.getNextApiKey();

            // Skip if we've already tried this key
            if (triedKeys.has(apiKey) && triedKeys.size < this.apiKeys.length) {
                continue;
            }
            triedKeys.add(apiKey);

            try {
                const client = this.createClient(apiKey);

                console.log(`[Cerebras] Calling API (attempt ${attempt + 1})`);

                const response = await client.chat.completions.create({
                    messages: [
                        { role: 'system', content: systemPrompt },
                        { role: 'user', content: prompt }
                    ],
                    model: this.model,
                    stream: false,
                    max_completion_tokens: 65536,
                    temperature: 0.6,
                    top_p: 0.95
                });

                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                const choices = (response as any).choices as Array<{ message?: { content?: string } }> | undefined;
                const content = choices?.[0]?.message?.content;
                if (!content) {
                    throw new Error('Empty response from Cerebras');
                }

                console.log('[Cerebras] Response received, length:', content.length);
                return content;
            } catch (error) {
                lastError = error as Error;
                console.error(
                    `[Cerebras] API error with key ${apiKey.slice(0, 8)}...: ${lastError.message}`
                );

                // If we have more keys to try, continue
                if (triedKeys.size < this.apiKeys.length) {
                    continue;
                }
            }
        }

        throw lastError || new Error('Cerebras API request failed after retries');
    }

    /**
     * Generate a scouting report from team data
     */
    async generateReport(
        data: RawTeamData,
        game: Game,
        teamName: string
    ): Promise<GeneratedReportContent> {
        const systemPrompt = this.buildSystemPrompt(game);
        const userPrompt = this.buildUserPrompt(data, game, teamName);

        console.log('[Cerebras] Generating report for:', teamName);
        const response = await this.callWithRetry(userPrompt, systemPrompt);

        return this.parseReportResponse(response, data);
    }

    /**
     * Build the system prompt based on game type
     */
    private buildSystemPrompt(game: Game): string {
        const gameSpecific =
            game === 'valorant'
                ? `For VALORANT, focus on:
- Agent compositions and meta picks
- Map pool strengths and weaknesses
- Attack/defense tendencies
- Key players and their signature agents
- Recent tournament performance`
                : `For League of Legends, focus on:
- Champion pools and signature picks
- Draft priorities and flex picks
- Early game vs late game tendencies
- Objective control patterns
- Key players and their roles`;

        return `You are an expert esports analyst. Generate a scouting report for a ${game === 'valorant' ? 'VALORANT' : 'League of Legends'} team.

${gameSpecific}

IMPORTANT INSTRUCTIONS:
1. Use your knowledge of the professional ${game === 'valorant' ? 'VALORANT' : 'LoL'} scene to provide accurate analysis
2. If you recognize the team/players, provide real insights about their playstyle
3. If you don't recognize them, provide general strategic advice for facing unknown opponents
4. Be honest about what you know vs don't know
5. Focus on actionable competitive insights

Respond with ONLY valid JSON in this exact format:
{
  "overview": "2-3 paragraph summary of the team's competitive standing, recent form, and overall playstyle",
  "playerAnalysis": [
    {
      "playerId": "id",
      "nickname": "name",
      "role": "their in-game role",
      "insights": "analysis of their playstyle, strengths, and tendencies"
    }
  ],
  "teamStrategies": "2-3 paragraphs on team tactics, common strategies, and patterns",
  "recommendations": "2-3 paragraphs of actionable advice for playing against this team"
}`;
    }

    /**
     * Build the user prompt with team data
     */
    private buildUserPrompt(
        data: RawTeamData,
        game: Game,
        teamName: string
    ): string {
        // Build roster section
        const rosterStr = data.roster.length > 0
            ? data.roster.map((player) => `- ${player.nickname}`).join('\n')
            : 'No roster data available';

        // Build recent matches section - only include if we have team-specific matches
        let matchesSection = '';
        if (data.recentSeries.length > 0) {
            const matchesStr = data.recentSeries
                .slice(0, 5)
                .map((s) => {
                    const teamsStr = s.teams.map((t) => `${t.name} (${t.scoreAdvantage})`).join(' vs ');
                    return `- ${s.tournament}: ${teamsStr}`;
                })
                .join('\n');
            matchesSection = `\nRECENT MATCHES:\n${matchesStr}`;
        }

        return `Generate a scouting report for: ${teamName}
Game: ${game === 'valorant' ? 'VALORANT' : 'League of Legends'}

ROSTER:
${rosterStr}
${matchesSection}

Provide analysis based on your knowledge of this team in the ${game === 'valorant' ? 'VALORANT' : 'LoL'} competitive scene. If this is a well-known team, include specific insights about their playstyle and key players. If not well-known, provide general strategic guidance.

Respond with ONLY valid JSON.`;
    }

    /**
     * Parse the AI response into structured report content
     */
    private parseReportResponse(
        response: string,
        data: RawTeamData
    ): GeneratedReportContent {
        console.log('[Cerebras] Parsing response...');

        try {
            // Clean up the response - remove markdown code blocks if present
            let cleanedResponse = response.trim();

            // Remove ```json and ``` markers
            cleanedResponse = cleanedResponse.replace(/^```json\s*/i, '');
            cleanedResponse = cleanedResponse.replace(/^```\s*/i, '');
            cleanedResponse = cleanedResponse.replace(/\s*```$/i, '');

            // Try to extract JSON from the response
            const jsonMatch = cleanedResponse.match(/\{[\s\S]*\}/);
            if (jsonMatch) {
                const parsed = JSON.parse(jsonMatch[0]);

                console.log('[Cerebras] Successfully parsed JSON response');

                // Validate and extract fields
                const overview = typeof parsed.overview === 'string'
                    ? parsed.overview
                    : 'Overview not available';

                const teamStrategies = typeof parsed.teamStrategies === 'string'
                    ? parsed.teamStrategies
                    : 'Team strategies not available';

                const recommendations = typeof parsed.recommendations === 'string'
                    ? parsed.recommendations
                    : Array.isArray(parsed.recommendations)
                        ? parsed.recommendations.join('\n\n')
                        : 'Recommendations not available';

                // Parse player analysis
                const playerAnalysis = Array.isArray(parsed.playerAnalysis)
                    ? parsed.playerAnalysis.map((pa: Record<string, unknown>) => ({
                        playerId: String(pa.playerId || ''),
                        nickname: String(pa.nickname || ''),
                        role: String(pa.role || 'Player'),
                        insights: String(pa.insights || 'No insights available')
                    }))
                    : data.roster.map((player) => ({
                        playerId: player.id,
                        nickname: player.nickname,
                        role: player.title || 'Player',
                        insights: 'Analysis not available'
                    }));

                return {
                    overview,
                    playerAnalysis,
                    teamStrategies,
                    recommendations
                };
            }
        } catch (e) {
            console.error('[Cerebras] Failed to parse response as JSON:', e);
            console.log('[Cerebras] Raw response:', response.slice(0, 500));
        }

        // Fallback: create structured response from raw text
        console.log('[Cerebras] Using fallback parsing');
        return {
            overview: 'Unable to generate structured overview. Please try again.',
            playerAnalysis: data.roster.map((player) => ({
                playerId: player.id,
                nickname: player.nickname,
                role: player.title || 'Player',
                insights: 'Analysis pending - please regenerate report'
            })),
            teamStrategies: 'Unable to generate team strategies. Please try again.',
            recommendations: 'Unable to generate recommendations. Please try again.'
        };
    }
}

// =============================================================================
// Singleton Instance
// =============================================================================

let cerebrasServiceInstance: CerebrasService | null = null;

export function getCerebrasService(): CerebrasService {
    if (!cerebrasServiceInstance) {
        cerebrasServiceInstance = new CerebrasService();
    }
    return cerebrasServiceInstance;
}

// =============================================================================
// Utility Functions
// =============================================================================

/**
 * Check if Cerebras service is properly configured
 */
export function isCerebrasConfigured(): boolean {
    return env.cerebras.apiKeys.length > 0;
}
