/**
 * Test script to verify GRID API integration
 * Run with: npx tsx scripts/test-grid-api.ts
 */

const GRID_API_URL = 'https://api-op.grid.gg/central-data/graphql';
const GRID_API_KEY = process.env.GRID_API_KEY || '';

// Title IDs
const VALORANT_ID = '6';
const LOL_ID = '3';

async function query(gql: string, variables: Record<string, unknown> = {}) {
    const response = await fetch(GRID_API_URL, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'x-api-key': GRID_API_KEY
        },
        body: JSON.stringify({ query: gql, variables })
    });
    return response.json();
}

async function main() {
    console.log('Testing GRID API with proper game filtering...\n');

    // 1. Search VALORANT teams
    console.log('=== VALORANT Teams (searching "Sentinels") ===');
    const valorantTeams = await query(`
        query($titleId: ID!, $nameFilter: StringFilter) {
            teams(first: 10, filter: { titleId: $titleId, name: $nameFilter }) {
                edges {
                    node {
                        id
                        name
                        logoUrl
                    }
                }
            }
        }
    `, { titleId: VALORANT_ID, nameFilter: { contains: 'Sentinels' } });
    console.log(JSON.stringify(valorantTeams, null, 2));

    // 2. Get team roster
    const teamId = valorantTeams.data?.teams?.edges?.[0]?.node?.id;
    if (teamId) {
        console.log(`\n=== Roster for team ${teamId} ===`);
        const roster = await query(`
            query($teamId: ID!) {
                players(first: 10, filter: { teamIdFilter: { id: $teamId } }) {
                    edges {
                        node {
                            id
                            nickname
                            title { name }
                        }
                    }
                }
            }
        `, { teamId });
        console.log(JSON.stringify(roster, null, 2));

        // 3. Get team series
        console.log(`\n=== Recent VALORANT series for team ${teamId} ===`);
        const series = await query(`
            query($teamId: ID!, $titleId: ID!) {
                allSeries(
                    first: 5
                    filter: { teamId: $teamId, titleId: $titleId }
                    orderBy: StartTimeScheduled
                    orderDirection: DESC
                ) {
                    edges {
                        node {
                            id
                            title { name }
                            tournament { name }
                            startTimeScheduled
                            teams {
                                baseInfo { id name }
                                scoreAdvantage
                            }
                        }
                    }
                }
            }
        `, { teamId, titleId: VALORANT_ID });
        console.log(JSON.stringify(series, null, 2));
    }

    // 4. Test LoL teams
    console.log('\n=== League of Legends Teams (searching "T1") ===');
    const lolTeams = await query(`
        query($titleId: ID!, $nameFilter: StringFilter) {
            teams(first: 10, filter: { titleId: $titleId, name: $nameFilter }) {
                edges {
                    node {
                        id
                        name
                        logoUrl
                    }
                }
            }
        }
    `, { titleId: LOL_ID, nameFilter: { contains: 'T1' } });
    console.log(JSON.stringify(lolTeams, null, 2));

    console.log('\n✅ GRID API integration test complete!');
}

main().catch(console.error);
