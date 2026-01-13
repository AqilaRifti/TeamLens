# TeamLens

**See through the competition.** AI-generated scouting reports for VALORANT and League of Legends teams.

![TeamLens](public/shadcn-dashboard.png)

## What is TeamLens?

TeamLens is an AI-powered esports scouting tool that generates comprehensive analysis reports for professional VALORANT and League of Legends teams. Simply select a game, search for a team, and get instant insights into their strategies, player tendencies, and how to counter them.

## Features

- **Instant Team Analysis** - Generate detailed scouting reports in seconds
- **Multi-Game Support** - VALORANT and League of Legends
- **Player Breakdowns** - Individual player stats, roles, and tendencies
- **Strategy Insights** - Team compositions, playstyles, and patterns
- **Counter-Strategies** - AI-generated recommendations for beating the team
- **Match History** - Recent series results and tournament performance
- **Report History** - Access previously generated reports
- **Export Options** - Copy, share, or print reports

## Tech Stack

- **Frontend**: Next.js 16, React 19, TypeScript, Tailwind CSS
- **UI Components**: shadcn/ui, Radix UI
- **Data Source**: GRID Esports API
- **AI Analysis**: Cerebras AI (Llama 4 Scout)
- **Testing**: Vitest, React Testing Library

## Getting Started

### Prerequisites

- Node.js 20+
- npm or bun
- GRID Esports API key
- Cerebras API key

### Installation

```bash
# Clone the repository
git clone https://github.com/yourusername/teamlens.git
cd teamlens/primary

# Install dependencies
npm install

# Set up environment variables
cp env.example.txt .env
# Edit .env with your API keys

# Run development server
npm run dev
```

### Environment Variables

```env
GRID_API_KEY=your_grid_api_key
CEREBRAS_API_KEY=your_cerebras_api_key
```

## Usage

1. Open TeamLens in your browser
2. Select a game (VALORANT or League of Legends)
3. Search for a team by name
4. Click "Generate Report"
5. View the AI-generated scouting report with:
   - Team overview
   - Player analysis
   - Strategy breakdown
   - Counter-recommendations
   - Recent match history

## Project Structure

```
primary/
├── src/
│   ├── app/                 # Next.js app router
│   │   ├── api/            # API routes
│   │   └── page.tsx        # Homepage
│   ├── components/         # Shared UI components
│   ├── features/
│   │   └── scouting/       # Scouting feature
│   │       ├── components/ # Feature components
│   │       └── utils/      # Utilities
│   ├── services/           # External API services
│   │   ├── grid-service.ts # GRID API integration
│   │   └── cerebras-service.ts # AI service
│   └── types/              # TypeScript types
├── docs/                   # Documentation
└── public/                 # Static assets
```

## API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/teams/search` | GET | Search teams by name and game |
| `/api/reports/generate` | POST | Generate a new scouting report |
| `/api/reports` | GET | List recent reports |
| `/api/reports/[id]` | GET | Get a specific report |
| `/api/reports/[id]` | DELETE | Delete a report |

## Contributing

Contributions are welcome! Please read our contributing guidelines before submitting a PR.

## License

MIT License - see [LICENSE](LICENSE) for details.

## Acknowledgments

- [GRID Esports](https://grid.gg) for esports data
- [Cerebras](https://cerebras.ai) for AI inference
- [shadcn/ui](https://ui.shadcn.com) for UI components
