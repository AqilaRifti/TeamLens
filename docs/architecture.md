# TeamLens Architecture

## Overview

TeamLens is a Next.js application that combines real-time esports data from GRID with AI-powered analysis from Cerebras to generate comprehensive scouting reports.

```
┌─────────────────────────────────────────────────────────────────┐
│                         TeamLens UI                              │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────────┐  │
│  │ GameSelector │  │  TeamSearch  │  │    ReportDisplay     │  │
│  └──────────────┘  └──────────────┘  └──────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                      Next.js API Routes                          │
│  ┌────────────────┐  ┌─────────────────┐  ┌─────────────────┐  │
│  │ /api/teams/    │  │ /api/reports/   │  │ /api/reports/   │  │
│  │    search      │  │    generate     │  │      [id]       │  │
│  └────────────────┘  └─────────────────┘  └─────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
                              │
              ┌───────────────┴───────────────┐
              ▼                               ▼
┌──────────────────────┐        ┌──────────────────────┐
│    GRID Esports API  │        │     Cerebras AI      │
│  ┌────────────────┐  │        │  ┌────────────────┐  │
│  │ Team Search    │  │        │  │ Llama 4 Scout  │  │
│  │ Match History  │  │        │  │ Analysis Gen   │  │
│  │ Player Stats   │  │        │  └────────────────┘  │
│  │ Roster Data    │  │        └──────────────────────┘
│  └────────────────┘  │
└──────────────────────┘
```

## Data Flow

### Report Generation Flow

```
1. User selects game & team
           │
           ▼
2. Frontend calls POST /api/reports/generate
           │
           ▼
3. API fetches data from GRID:
   ├── Team roster
   ├── Recent series (last 10)
   └── Player statistics
           │
           ▼
4. Data aggregated into analysis context
           │
           ▼
5. Cerebras AI generates:
   ├── Team overview
   ├── Player insights
   ├── Strategy analysis
   └── Counter-recommendations
           │
           ▼
6. Report stored in session storage
           │
           ▼
7. Report displayed to user
```

## Component Architecture

### Frontend Components

```
HomePage
├── Header (branding, navigation)
├── Sidebar
│   ├── GameSelector (VALORANT/LoL toggle)
│   ├── TeamSearch (autocomplete search)
│   ├── GenerateButton
│   └── ReportHistory (collapsible list)
└── MainContent
    └── ReportDisplay
        ├── TeamHeader (logo, stats, actions)
        ├── Tabs
        │   ├── Overview (InsightCard)
        │   ├── Players (RosterGrid)
        │   ├── Strategy (InsightCard)
        │   └── Matches (MatchTimeline)
        └── Footer
```

### Service Layer

```typescript
// grid-service.ts
GridService
├── searchTeams(game, query)      // Search teams by name
├── getTeamRoster(teamId)         // Get current roster
├── getRecentSeries(teamId)       // Get match history
└── getPlayerStats(playerId)      // Get player statistics

// cerebras-service.ts
CerebrasService
├── generateAnalysis(context)     // Generate full report
└── streamAnalysis(context)       // Stream response (future)
```

## Data Models

### Core Types

```typescript
type Game = 'valorant' | 'lol';

interface Team {
  id: string;
  name: string;
  game: Game;
  logoUrl: string | null;
  colorPrimary: string | null;
  colorSecondary: string | null;
}

interface ScoutingReport {
  id: string;
  teamId: string;
  teamName: string;
  game: Game;
  generatedAt: Date;
  overview: string;
  playerAnalysis: PlayerAnalysis[];
  teamStrategies: string;
  recommendations: string;
  rawData?: {
    roster: Player[];
    recentSeries: Series[];
  };
}

interface PlayerAnalysis {
  playerId: string;
  nickname: string;
  role: string;
  avgKills: number;
  avgDeaths: number;
  winRate: number;
  insights: string;
}
```

## API Design

### Team Search
```
GET /api/teams/search?game=valorant&q=sentinels

Response:
{
  "teams": [
    { "id": "123", "name": "Sentinels", "game": "valorant", ... }
  ]
}
```

### Generate Report
```
POST /api/reports/generate
Body: { "teamId": "123", "game": "valorant" }

Response:
{
  "report": {
    "id": "rpt_abc123",
    "teamName": "Sentinels",
    "overview": "...",
    "playerAnalysis": [...],
    ...
  }
}
```

## External Integrations

### GRID Esports API

- **Purpose**: Real-time esports data
- **Data**: Teams, players, matches, statistics
- **Auth**: API key in header
- **Rate Limits**: Varies by plan

### Cerebras AI

- **Purpose**: AI-powered analysis generation
- **Model**: Llama 4 Scout (17B active params)
- **Features**: Fast inference, structured output
- **Auth**: API key

## Performance Considerations

1. **Caching**: Team search results cached client-side
2. **Streaming**: AI responses can be streamed (future)
3. **Lazy Loading**: Report tabs load content on demand
4. **Session Storage**: Reports stored in browser session

## Security

- API keys stored in environment variables
- No user data persisted server-side
- CORS configured for production domain
- Input validation on all API routes

## Future Enhancements

- [ ] Real-time match tracking
- [ ] Team comparison mode
- [ ] Historical trend analysis
- [ ] PDF export
- [ ] Webhook notifications
- [ ] Multi-language support
