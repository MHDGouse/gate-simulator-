import { NextResponse } from 'next/server';
import { verifyJwt } from '@/lib/auth';
import connectMongo from '@/lib/mongodb';
import { TestAttempt } from '@/models/TestAttempt';

export async function POST(req: Request) {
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
        console.log("Invalid token, continuing as guest");
      }
    }

    await connectMongo();
    
    const body = await req.json();
    const { testType, score, totalMarks, totalTimeTaken, details } = body;

    if (!testType || score === undefined || totalMarks === undefined || !details) {
      return NextResponse.json({ error: 'Missing required test data' }, { status: 400 });
    }

    const attemptData: any = {
      testType,
      score,
      totalMarks,
      totalTimeTaken: totalTimeTaken || 0,
      details,
    };
    if (userId) attemptData.userId = userId;

    const attempt = await TestAttempt.create(attemptData);

    return NextResponse.json({ message: 'Test attempt saved', attemptId: attempt._id }, { status: 201 });
  } catch (error: any) {
    console.error('Test Submission Error:', error);
    return NextResponse.json({ error: error.message || 'Error saving test attempt' }, { status: 500 });
  }
}
