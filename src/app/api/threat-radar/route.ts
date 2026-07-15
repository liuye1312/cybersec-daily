import { NextResponse } from 'next/server';
import { getThreatRadarStats } from '@/lib/db';

export async function GET() {
  const stats = getThreatRadarStats();
  return NextResponse.json(stats);
}
