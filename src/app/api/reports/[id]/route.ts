/**
 * Single Report API Route
 * GET /api/reports/[id] - Get a single report
 * DELETE /api/reports/[id] - Delete a report
 */

import { NextRequest, NextResponse } from 'next/server';
import { getReportService, InMemoryReportService } from '@/services/report-service';
import { env } from '@/lib/env';

// Use in-memory service if Supabase is not configured
const reportService = env.supabase.url
    ? getReportService()
    : new InMemoryReportService();

interface RouteParams {
    params: Promise<{ id: string }>;
}

export async function GET(request: NextRequest, { params }: RouteParams) {
    try {
        const { id } = await params;

        if (!id) {
            return NextResponse.json(
                { error: 'Report ID is required' },
                { status: 400 }
            );
        }

        const report = await reportService.getReport(id);

        if (!report) {
            return NextResponse.json({ error: 'Report not found' }, { status: 404 });
        }

        return NextResponse.json({ report });
    } catch (error) {
        console.error('Get report error:', error);
        return NextResponse.json(
            { error: 'Failed to get report' },
            { status: 500 }
        );
    }
}

export async function DELETE(request: NextRequest, { params }: RouteParams) {
    try {
        const { id } = await params;

        if (!id) {
            return NextResponse.json(
                { error: 'Report ID is required' },
                { status: 400 }
            );
        }

        // Check if report exists
        const exists = await reportService.reportExists(id);
        if (!exists) {
            return NextResponse.json({ error: 'Report not found' }, { status: 404 });
        }

        await reportService.deleteReport(id);

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error('Delete report error:', error);
        return NextResponse.json(
            { error: 'Failed to delete report' },
            { status: 500 }
        );
    }
}
