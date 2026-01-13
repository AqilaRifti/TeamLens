/**
 * Export utilities for scouting reports
 * Provides PDF export and clipboard copy functionality
 */

import type { ScoutingReport } from '@/types/scouting';

/**
 * Format a report as plain text for clipboard export
 */
export function formatReportAsText(report: ScoutingReport): string {
    const timestamp = new Date(report.generatedAt).toLocaleString();
    const gameLabel = report.game === 'valorant' ? 'VALORANT' : 'League of Legends';

    const lines = [
        `═══════════════════════════════════════════════════════════`,
        `SCOUTING REPORT: ${report.teamName.toUpperCase()}`,
        `═══════════════════════════════════════════════════════════`,
        `Game: ${gameLabel}`,
        `Generated: ${timestamp}`,
        `Report ID: ${report.id}`,
        ``,
        `───────────────────────────────────────────────────────────`,
        `OVERVIEW`,
        `───────────────────────────────────────────────────────────`,
        report.overview,
        ``,
        `───────────────────────────────────────────────────────────`,
        `PLAYER ANALYSIS`,
        `───────────────────────────────────────────────────────────`,
        ...report.playerAnalysis.flatMap((player) => [
            ``,
            `▸ ${player.nickname} (${player.role})`,
            `  Stats: ${player.avgKills.toFixed(1)} avg kills | ${player.avgDeaths.toFixed(1)} avg deaths | ${player.winRate.toFixed(1)}% win rate`,
            `  Analysis: ${player.insights}`,
        ]),
        ``,
        `───────────────────────────────────────────────────────────`,
        `TEAM STRATEGIES`,
        `───────────────────────────────────────────────────────────`,
        report.teamStrategies,
        ``,
        `───────────────────────────────────────────────────────────`,
        `RECOMMENDATIONS`,
        `───────────────────────────────────────────────────────────`,
        report.recommendations,
        ``,
        `═══════════════════════════════════════════════════════════`,
        `Data sourced from GRID Esports API`,
        `Analysis powered by Cerebras AI`,
        `Exported: ${new Date().toLocaleString()}`,
        `═══════════════════════════════════════════════════════════`,
    ];

    return lines.join('\n');
}

/**
 * Copy report to clipboard as formatted text
 * Returns true if successful, false otherwise
 */
export async function copyToClipboard(report: ScoutingReport): Promise<boolean> {
    try {
        const text = formatReportAsText(report);
        await navigator.clipboard.writeText(text);
        return true;
    } catch {
        // Fallback for older browsers
        try {
            const text = formatReportAsText(report);
            const textarea = document.createElement('textarea');
            textarea.value = text;
            textarea.style.position = 'fixed';
            textarea.style.opacity = '0';
            document.body.appendChild(textarea);
            textarea.select();
            document.execCommand('copy');
            document.body.removeChild(textarea);
            return true;
        } catch {
            return false;
        }
    }
}

/**
 * Export report to PDF using browser print dialog
 * This creates a print-friendly view and opens the print dialog
 */
export function exportToPDF(report: ScoutingReport): void {
    // Create a print-specific stylesheet
    const printStyles = `
        @media print {
            body * { visibility: hidden; }
            #print-content, #print-content * { visibility: visible; }
            #print-content { position: absolute; left: 0; top: 0; width: 100%; }
            .no-print { display: none !important; }
        }
    `;

    // Create print content
    const printContent = generatePrintHTML(report);

    // Create a hidden iframe for printing
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = 'none';
    document.body.appendChild(iframe);

    const doc = iframe.contentDocument || iframe.contentWindow?.document;
    if (!doc) {
        document.body.removeChild(iframe);
        window.print();
        return;
    }

    doc.open();
    doc.write(`
        <!DOCTYPE html>
        <html>
        <head>
            <title>Scouting Report - ${report.teamName}</title>
            <style>${printStyles}${getPrintCSS()}</style>
        </head>
        <body>
            <div id="print-content">${printContent}</div>
        </body>
        </html>
    `);
    doc.close();

    // Wait for content to load then print
    iframe.onload = () => {
        iframe.contentWindow?.print();
        setTimeout(() => document.body.removeChild(iframe), 1000);
    };
}

/**
 * Generate HTML content for PDF export
 */
function generatePrintHTML(report: ScoutingReport): string {
    const timestamp = new Date(report.generatedAt).toLocaleString();
    const gameLabel = report.game === 'valorant' ? 'VALORANT' : 'League of Legends';
    const gameBadgeColor = report.game === 'valorant' ? '#ef4444' : '#3b82f6';

    const playerCards = report.playerAnalysis.map((player) => `
        <div class="player-card">
            <div class="player-header">
                <span class="player-name">${player.nickname}</span>
                <span class="player-role">${player.role}</span>
            </div>
            <div class="player-stats">
                <div class="stat">
                    <span class="stat-label">Avg Kills</span>
                    <span class="stat-value">${player.avgKills.toFixed(1)}</span>
                </div>
                <div class="stat">
                    <span class="stat-label">Avg Deaths</span>
                    <span class="stat-value">${player.avgDeaths.toFixed(1)}</span>
                </div>
                <div class="stat">
                    <span class="stat-label">Win Rate</span>
                    <span class="stat-value">${player.winRate.toFixed(1)}%</span>
                </div>
            </div>
            <p class="player-insights">${player.insights}</p>
        </div>
    `).join('');

    return `
        <div class="report">
            <header class="report-header">
                <h1>${report.teamName}</h1>
                <div class="meta">
                    <span class="game-badge" style="background-color: ${gameBadgeColor}">${gameLabel}</span>
                    <span class="timestamp">Generated: ${timestamp}</span>
                </div>
            </header>

            <section class="section">
                <h2>Overview</h2>
                <p>${report.overview}</p>
            </section>

            <section class="section">
                <h2>Player Analysis</h2>
                <div class="player-grid">${playerCards}</div>
            </section>

            <section class="section">
                <h2>Team Strategies</h2>
                <p>${report.teamStrategies}</p>
            </section>

            <section class="section">
                <h2>Recommendations</h2>
                <p>${report.recommendations}</p>
            </section>

            <footer class="report-footer">
                <p>Data sourced from GRID Esports API • Analysis powered by Cerebras AI</p>
                <p>Report ID: ${report.id}</p>
            </footer>
        </div>
    `;
}

/**
 * CSS styles for print/PDF export
 */
function getPrintCSS(): string {
    return `
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #1a1a1a; }
        .report { max-width: 800px; margin: 0 auto; padding: 40px; }
        .report-header { margin-bottom: 32px; border-bottom: 2px solid #e5e5e5; padding-bottom: 16px; }
        .report-header h1 { font-size: 28px; font-weight: 700; margin-bottom: 8px; }
        .meta { display: flex; align-items: center; gap: 12px; }
        .game-badge { color: white; padding: 4px 12px; border-radius: 4px; font-size: 12px; font-weight: 600; }
        .timestamp { color: #666; font-size: 14px; }
        .section { margin-bottom: 28px; }
        .section h2 { font-size: 18px; font-weight: 600; margin-bottom: 12px; color: #333; border-left: 4px solid #3b82f6; padding-left: 12px; }
        .section p { white-space: pre-wrap; }
        .player-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 16px; }
        .player-card { border: 1px solid #e5e5e5; border-radius: 8px; padding: 16px; background: #fafafa; }
        .player-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; }
        .player-name { font-weight: 600; font-size: 16px; }
        .player-role { background: #e5e5e5; padding: 2px 8px; border-radius: 4px; font-size: 12px; }
        .player-stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-bottom: 12px; }
        .stat { text-align: center; }
        .stat-label { display: block; font-size: 11px; color: #666; }
        .stat-value { display: block; font-size: 16px; font-weight: 600; }
        .player-insights { font-size: 13px; color: #444; border-top: 1px solid #e5e5e5; padding-top: 12px; }
        .report-footer { margin-top: 32px; padding-top: 16px; border-top: 1px solid #e5e5e5; text-align: center; font-size: 12px; color: #666; }
        @media print { .report { padding: 20px; } .player-grid { grid-template-columns: repeat(2, 1fr); } }
    `;
}

/**
 * Export report data as JSON for backup/import
 */
export function exportAsJSON(report: ScoutingReport): string {
    return JSON.stringify(report, null, 2);
}

/**
 * Download report as a file
 */
export function downloadAsFile(report: ScoutingReport, format: 'txt' | 'json'): void {
    const content = format === 'json' ? exportAsJSON(report) : formatReportAsText(report);
    const mimeType = format === 'json' ? 'application/json' : 'text/plain';
    const extension = format;

    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `scouting-report-${report.teamName.toLowerCase().replace(/\s+/g, '-')}-${report.id}.${extension}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}
