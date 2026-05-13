import { NextResponse } from 'next/server';
import connectMongo from '@/lib/mongodb';
import { Question } from '@/models/Question';

export async function GET(req: Request) {
  try {
    await connectMongo();
    
    const { searchParams } = new URL(req.url);
    const type = searchParams.get('type');
    const subject = searchParams.get('subject');
    const topic = searchParams.get('topic');
    const year = searchParams.get('year');
    
    // Build query
    const query: Record<string, any> = {};
    if (type) query.type = type;
    if (subject) query.subject = subject;
    if (topic) query.topic = topic;
    if (year) query.year = Number(year);

    const questions = await Question.find(query).limit(100).exec();
    
    return NextResponse.json({ questions }, { status: 200 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Error fetching questions' }, { status: 500 });
  }
}
