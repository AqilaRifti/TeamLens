/**
 * Reports List API Route
 * GET /api/reports
 *
 * Lists scouting reports with pagination
 */

import { NextRequest, NextResponse } from 'next/server';
import { getReportService, InMemoryReportService } from '@/services/report-service';
import { env } from '@/lib/env';
import type { ListReportsResponse } from '@/types/scouting';

// Use in-memory service if Supabase is not configured
const reportService = env.supabase.url
    ? getReportService()
    : new InMemoryReportService();

export async function GET(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url);

        const limit = Math.min(
            parseInt(searchParams.get('limit') || '10', 10),
            100
        );
        const offset = parseInt(searchParams.get('offset') || '0', 10);

        if (isNaN(limit) || limit < 1) {
            return NextResponse.json(
                { error: 'Invalid limit parameter' },
                { status: 400 }
            );
        }

        if (isNaN(offset) || offset < 0) {
            return NextResponse.json(
                { error: 'Invalid offset parameter' },
                { status: 400 }
            );
        }

        const { reports, total } = await reportService.listReports(limit, offset);

        return NextResponse.json({ reports, total } as ListReportsResponse);
    } catch (error) {
        console.error('List reports error:', error);
        return NextResponse.json(
            { error: 'Failed to list reports' },
            { status: 500 }
        );
    }
}
