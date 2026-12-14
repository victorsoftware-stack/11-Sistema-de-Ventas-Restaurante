import { NextResponse } from 'next/server';
import { sql } from 'drizzle-orm';
import { getDb } from '@/infrastructure/db';

export async function GET() {
  try {
    const db = getDb();
    await db.execute(sql`SELECT 1`);
    return NextResponse.json(
      {
        status: 'ok',
        service: 'BT Restaurant POS',
        currency: 'COP',
        database: 'connected',
        timestamp: new Date().toISOString(),
      },
      { status: 200, headers: { 'Cache-Control': 'no-store' } }
    );
  } catch {
    return NextResponse.json(
      {
        status: 'degraded',
        service: 'BT Restaurant POS',
        database: 'unavailable',
      },
      { status: 503, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}
