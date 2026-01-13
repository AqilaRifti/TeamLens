/**
 * GRID Esports Data API Service
 * Provides access to team, player, and match data for VALORANT and LoL
 * 
 * Title IDs:
 * - Valorant: 6
 * - League of Legends: 3
 */

import { env } from '@/lib/env';
import type {
  Team,
  Player,
  Series,
  Game,
  ApiError
} from '@/types/scouting';

// =============================================================================
// Constants
// =============================================================================

const TITLE_IDS: Record<Game, string> = {
  valorant: '6',
  lol: '3'
};

// =============================================================================
// GraphQL Queries
// =============================================================================

const SEARCH_TEAMS_QUERY = `
  query SearchTeams($first: Int!, $titleId: ID!, $nameFilter: StringFilter) {
    teams(first: $first, filter: { titleId: $titleId, name: $nameFilter }) {
      edges {
        node {
          id
          name
          colorPrimary
          colorSecondary
          logoUrl
        }
      }
    }
  }
`;

const GET_TEAM_QUERY = `
  query GetTeam($id: ID!) {
    team(id: $id) {
      id
      name
      colorPrimary
      colorSecondary
      logoUrl
    }
  }
`;

const GET_TEAM_ROSTER_QUERY = `
  query GetTeamRoster($teamId: ID!) {
    players(filter: { teamIdFilter: { id: $teamId } }, first: 10) {
      edges {
        node {
          id
          nickname
          title {
            name
          }
        }
      }
    }
  }
`;

const GET_TEAM_SERIES_QUERY = `
  query GetTeamSeries($teamId: ID!, $titleId: ID!, $first: Int!) {
    allSeries(
      first: $first
      filter: { teamId: $teamId, titleId: $titleId }
      orderBy: StartTimeScheduled
      orderDirection: DESC
    ) {
      edges {
        node {
          id
          title {
            name
          }
          tournament {
            name
          }
          startTimeScheduled
          format {
            name
          }
          teams {
            baseInfo {
              id
              name
            }
            scoreAdvantage
          }
        }
      }
    }
  }
`;

const GET_RECENT_SERIES_QUERY = `
  query GetRecentSeries($titleId: ID!, $first: Int!) {
    allSeries(
      first: $first
      filter: { titleId: $titleId }
      orderBy: StartTimeScheduled
      orderDirection: DESC
    ) {
      edges {
        node {
          id
          title {
            name
          }
          tournament {
            name
          }
          startTimeScheduled
          format {
            name
          }
          teams {
            baseInfo {
              id
              name
            }
            scoreAdvantage
          }
        }
      }
    }
  }
`;

// =============================================================================
// GRID Service Class
// =============================================================================

export class GRIDService {
  private endpoint: string;
  private apiKey: string;

  constructor() {
    this.endpoint = env.grid.apiUrl;
    this.apiKey = env.grid.apiKey;
  }

  /**
   * Execute a GraphQL query with retry logic
   */
  private async executeQuery<T>(
    query: string,
    variables: Record<string, unknown> = {},
    retries = 3
  ): Promise<T> {
    let lastError: Error | null = null;

    for (let attempt = 0; attempt < retries; attempt++) {
      try {
        console.log(`[GRID] Executing query (attempt ${attempt + 1})`);

        const response = await fetch(this.endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-api-key': this.apiKey
          },
          body: JSON.stringify({ query, variables })
        });

        if (!response.ok) {
          const errorText = await response.text();
          console.error(`[GRID] HTTP error ${response.status}:`, errorText);

          if (response.status === 429) {
            const delay = Math.pow(2, attempt) * 1000;
            await this.sleep(delay);
            continue;
          }
          throw new Error(`GRID API error: ${response.status}`);
        }

        const json = await response.json();

        if (json.errors && json.errors.length > 0) {
          console.error('[GRID] GraphQL errors:', json.errors);
          throw new Error(json.errors[0].message);
        }

        return json.data as T;
      } catch (error) {
        lastError = error as Error;
        console.error(`[GRID] Query failed (attempt ${attempt + 1}):`, lastError.message);

        if (attempt < retries - 1) {
          const delay = Math.pow(2, attempt) * 1000;
          await this.sleep(delay);
        }
      }
    }

    throw lastError || new Error('GRID API request failed');
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  /**
   * Search for teams by name, filtered by game
   */
  async searchTeams(query: string, game: Game = 'valorant'): Promise<Team[]> {
    try {
      const titleId = TITLE_IDS[game];
      const data = await this.executeQuery<{
        teams: {
          edges: Array<{
            node: {
              id: string;
              name: string;
              colorPrimary: string | null;
              colorSecondary: string | null;
              logoUrl: string | null;
            };
          }>;
        };
      }>(SEARCH_TEAMS_QUERY, {
        first: 50,
        titleId,
        nameFilter: { contains: query }
      });

      const teams = data.teams.edges.map((edge) => ({
        id: edge.node.id,
        name: edge.node.name,
        logoUrl: edge.node.logoUrl,
        colorPrimary: edge.node.colorPrimary,
        colorSecondary: edge.node.colorSecondary,
        game
      }));

      console.log(`[GRID] Found ${teams.length} ${game} teams matching "${query}"`);
      return teams;
    } catch (error) {
      console.error('[GRID] searchTeams error:', error);
      return [];
    }
  }

  /**
   * Get a single team by ID
   */
  async getTeam(teamId: string, game: Game = 'valorant'): Promise<Team | null> {
    try {
      const data = await this.executeQuery<{
        team: {
          id: string;
          name: string;
          colorPrimary: string | null;
          colorSecondary: string | null;
          logoUrl: string | null;
        } | null;
      }>(GET_TEAM_QUERY, { id: teamId });

      if (!data.team) return null;

      return {
        id: data.team.id,
        name: data.team.name,
        logoUrl: data.team.logoUrl,
        colorPrimary: data.team.colorPrimary,
        colorSecondary: data.team.colorSecondary,
        game
      };
    } catch (error) {
      console.error('[GRID] getTeam error:', error);
      return null;
    }
  }

  /**
   * Get team roster (players)
   */
  async getTeamRoster(teamId: string): Promise<Player[]> {
    try {
      const data = await this.executeQuery<{
        players: {
          edges: Array<{
            node: {
              id: string;
              nickname: string;
              title: { name: string } | null;
            };
          }>;
        };
      }>(GET_TEAM_ROSTER_QUERY, { teamId });

      return data.players.edges.map((edge) => ({
        id: edge.node.id,
        nickname: edge.node.nickname,
        title: edge.node.title?.name || 'Player',
        teamId
      }));
    } catch (error) {
      console.error('[GRID] getTeamRoster error:', error);
      return [];
    }
  }

  /**
   * Get series for a specific team, filtered by game
   */
  async getTeamSeries(teamId: string, game: Game = 'valorant', limit = 10): Promise<Series[]> {
    try {
      const titleId = TITLE_IDS[game];
      const data = await this.executeQuery<{
        allSeries: {
          edges: Array<{
            node: {
              id: string;
              title: { name: string } | null;
              tournament: { name: string } | null;
              startTimeScheduled: string;
              format: { name: string } | null;
              teams: Array<{
                baseInfo: { id: string; name: string } | null;
                scoreAdvantage: number;
              }>;
            };
          }>;
        };
      }>(GET_TEAM_SERIES_QUERY, { teamId, titleId, first: limit });

      const series = data.allSeries.edges.map((edge) => ({
        id: edge.node.id,
        title: edge.node.title?.name || 'Unknown',
        tournament: edge.node.tournament?.name || 'Unknown Tournament',
        startTimeScheduled: edge.node.startTimeScheduled,
        format: edge.node.format?.name || 'Unknown',
        teams: edge.node.teams.map((t) => ({
          id: t.baseInfo?.id || '',
          name: t.baseInfo?.name || 'Unknown Team',
          scoreAdvantage: t.scoreAdvantage || 0
        }))
      }));

      console.log(`[GRID] Found ${series.length} ${game} series for team ${teamId}`);
      return series;
    } catch (error) {
      console.error('[GRID] getTeamSeries error:', error);
      return [];
    }
  }

  /**
   * Get recent series for a game
   */
  async getRecentSeries(game: Game = 'valorant', limit = 50): Promise<Series[]> {
    try {
      const titleId = TITLE_IDS[game];
      const data = await this.executeQuery<{
        allSeries: {
          edges: Array<{
            node: {
              id: string;
              title: { name: string } | null;
              tournament: { name: string } | null;
              startTimeScheduled: string;
              format: { name: string } | null;
              teams: Array<{
                baseInfo: { id: string; name: string } | null;
                scoreAdvantage: number;
              }>;
            };
          }>;
        };
      }>(GET_RECENT_SERIES_QUERY, { titleId, first: limit });

      return data.allSeries.edges.map((edge) => ({
        id: edge.node.id,
        title: edge.node.title?.name || 'Unknown',
        tournament: edge.node.tournament?.name || 'Unknown Tournament',
        startTimeScheduled: edge.node.startTimeScheduled,
        format: edge.node.format?.name || 'Unknown',
        teams: edge.node.teams.map((t) => ({
          id: t.baseInfo?.id || '',
          name: t.baseInfo?.name || 'Unknown Team',
          scoreAdvantage: t.scoreAdvantage || 0
        }))
      }));
    } catch (error) {
      console.error('[GRID] getRecentSeries error:', error);
      return [];
    }
  }

  /**
   * Fetch all data needed for a scouting report
   */
  async fetchScoutingData(teamId: string, game: Game = 'valorant'): Promise<{
    team: Team | null;
    roster: Player[];
    recentSeries: Series[];
  }> {
    console.log(`[GRID] Fetching scouting data for team ${teamId} (${game})`);

    // Fetch team info
    const team = await this.getTeam(teamId, game);
    console.log('[GRID] Team:', team?.name || 'Not found');

    // Fetch roster
    const roster = await this.getTeamRoster(teamId);
    console.log('[GRID] Roster size:', roster.length);

    // Fetch series for this team filtered by game
    const recentSeries = await this.getTeamSeries(teamId, game, 10);
    console.log('[GRID] Series count:', recentSeries.length);

    return {
      team,
      roster,
      recentSeries
    };
  }
}

// =============================================================================
// Singleton Instance
// =============================================================================

let gridServiceInstance: GRIDService | null = null;

export function getGRIDService(): GRIDService {
  if (!gridServiceInstance) {
    gridServiceInstance = new GRIDService();
  }
  return gridServiceInstance;
}

// =============================================================================
// Error Handling
// =============================================================================

export function createApiError(
  error: unknown,
  retryable = true
): ApiError {
  if (error instanceof Error) {
    return {
      type: 'api',
      message: error.message,
      retryable
    };
  }
  return {
    type: 'unknown',
    message: 'An unexpected error occurred',
    retryable
  };
}
