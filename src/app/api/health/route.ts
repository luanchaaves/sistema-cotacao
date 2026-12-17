import { NextResponse } from 'next/server';

export async function GET() {
  return NextResponse.json({
    status: 'ok',
    service: 'sistema-cotacao',
    version: '2.1.0-shield',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    memory: process.memoryUsage(),
    checks: {
      liveness: 'PASS',
      readiness: 'PASS'
    }
  });
}
