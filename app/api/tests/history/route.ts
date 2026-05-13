import { NextResponse } from 'next/server';
import { verifyJwt } from '@/lib/auth';
import connectMongo from '@/lib/mongodb';
import { TestAttempt } from '@/models/TestAttempt';

export async function GET(req: Request) {
  try {
    let userId = null;
    const cookieHeader = req.headers.get('cookie') || '';
    const tokenMatch = cookieHeader.match(/(?:^|; )token=([^;]*)/);
    const token = tokenMatch ? tokenMatch[1] : null;

    if (token) {
      try {
        const payload = await verifyJwt(token);
        if (payload?.id) userId = payload.id;
      } catch (e) {
        // Invalid token
      }
    }

    await connectMongo();
    
    let query = {};
    if (userId) {
      // If logged in, fetch user's attempts
      query = { userId };
    } else {
      // If guest, maybe fetch attempts without userId
      query = { userId: { $exists: false } };
    }

    const attempts = await TestAttempt.find(query).sort({ createdAt: -1 }).lean();

    return NextResponse.json({ attempts }, { status: 200 });
  } catch (error: any) {
    console.error('Test History Error:', error);
    return NextResponse.json({ error: error.message || 'Error fetching test history' }, { status: 500 });
  }
}
