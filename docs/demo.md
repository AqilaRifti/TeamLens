# TeamLens - Demo Guide

## Quick Demo (2 minutes)

### Setup
1. Ensure the app is running: `npm run dev`
2. Open http://localhost:3000
3. Have API keys configured in `.env`

### Demo Flow

#### 1. Introduction (15 seconds)
> "This is TeamLens - an AI-powered scouting tool for esports. It generates comprehensive analysis reports for VALORANT and League of Legends teams in seconds."

#### 2. Select a Game (10 seconds)
- Click on **VALORANT** in the game selector
- Point out the toggle between games

> "First, we select our game. TeamLens supports both VALORANT and League of Legends."

#### 3. Search for a Team (20 seconds)
- Type "Sentinels" in the search box
- Select from the dropdown

> "Next, we search for the team we want to scout. Let's look at Sentinels - one of the top VALORANT teams."

#### 4. Generate Report (30 seconds)
- Click **"Generate Report"**
- Watch the loading state
- Report appears

> "Now we click Generate Report. TeamLens pulls real match data from GRID and uses Cerebras AI to analyze the team's strategies, player tendencies, and generate counter-recommendations."

#### 5. Explore the Report (45 seconds)

**Overview Tab:**
> "The overview gives us a high-level summary of the team's playstyle and recent performance."

**Players Tab:**
> "The players tab breaks down each roster member - their role, statistics, and individual tendencies."

**Strategy Tab:**
> "Here we see the team's strategic patterns and AI-generated counter-strategies."

**Matches Tab:**
> "And the matches tab shows recent series results with scores and opponents."

#### 6. Report Actions (15 seconds)
- Show copy button
- Show share button
- Show regenerate button

> "You can copy the report, share it with your team, or regenerate with fresh data."

#### 7. Report History (15 seconds)
- Collapse/expand the Recent Reports section
- Click on a previous report

> "All generated reports are saved in your session, so you can quickly reference previous scouting work."

---

## Extended Demo (5 minutes)

### Additional Points to Cover

#### Multi-Game Support
- Switch to League of Legends
- Search for "T1" or "Gen.G"
- Generate a LoL report
- Compare the different data points

#### Deep Dive: Player Analysis
- Click on individual player cards
- Explain the stats shown:
  - Average kills/deaths
  - Win rate
  - Role-specific insights

#### AI Analysis Quality
- Highlight specific insights in the overview
- Show how recommendations are actionable
- Point out game-specific terminology

#### Technical Highlights
- Mention the tech stack:
  - Next.js 16 with App Router
  - GRID Esports API for real-time data
  - Cerebras AI for fast inference
  - shadcn/ui for the interface

---

## Demo Checklist

Before the demo:
- [ ] App running locally
- [ ] API keys configured
- [ ] Test generate a report to warm up APIs
- [ ] Clear report history for clean slate
- [ ] Browser in incognito/clean state

Teams to demo:
- **VALORANT**: Sentinels, Cloud9, LOUD, Fnatic
- **League of Legends**: T1, Gen.G, JDG, G2

---

## Troubleshooting

**Report generation fails:**
- Check API keys in `.env`
- Verify GRID API is accessible
- Check Cerebras API status

**No teams found:**
- Try different search terms
- Check if game is selected correctly
- GRID may not have data for smaller teams

**Slow generation:**
- First request may be slower (cold start)
- Subsequent requests should be faster
- Check network connection
