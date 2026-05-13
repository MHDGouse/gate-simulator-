import { NextResponse } from 'next/server';
import connectMongo from '@/lib/mongodb';
import { Question } from '@/models/Question';

export async function GET(req: Request) {
  try {
    await connectMongo();

    const { searchParams } = new URL(req.url);
    const mode = searchParams.get('mode') || 'full_length'; // 'full_length', 'subject', 'topic'
    const type = searchParams.get('type'); // 'PYQ', 'Practice', or null (all types)
    const subjectsRaw = searchParams.get('subjects'); // comma-separated
    const topicsRaw = searchParams.get('topics'); // comma-separated
    const year = searchParams.get('year');

    const subjects = subjectsRaw ? subjectsRaw.split(',') : [];
    const topics = topicsRaw ? topicsRaw.split(',') : [];

    let questions: any[] = [];

    if (mode === 'full_length') {
      // Mock GATE full length test: up to 10 GA questions + up to 55 Core questions
      const query: Record<string, any> = {};
      if (type) query.type = type;
      if (year) query.year = Number(year);
      if (subjects.length) query.subject = { $in: subjects };

      // GA questions
      const gaQuery = { ...query, isGeneralAptitude: true };
      const gaCount = await Question.countDocuments(gaQuery);
      const gaQuestions = gaCount > 0
        ? await Question.aggregate([
            { $match: gaQuery },
            { $sample: { size: Math.min(gaCount, 10) } }
          ]).exec()
        : [];

      // Core questions
      const coreQuery = { ...query, isGeneralAptitude: { $ne: true } };
      const coreCount = await Question.countDocuments(coreQuery);
      const coreQuestions = coreCount > 0
        ? await Question.aggregate([
            { $match: coreQuery },
            { $sample: { size: Math.min(coreCount, 55) } }
          ]).exec()
        : [];

      questions = [...gaQuestions, ...coreQuestions];
    } else if (mode === 'subject') {
      // Subject-wise mix test
      const query: Record<string, any> = { isGeneralAptitude: { $ne: true } };
      if (type) query.type = type;
      if (subjects.length) query.subject = { $in: subjects };
      if (year) query.year = Number(year);

      const count = await Question.countDocuments(query);
      questions = count > 0
        ? await Question.aggregate([
            { $match: query },
            { $sample: { size: Math.min(count, 30) } }
          ]).exec()
        : [];
    } else if (mode === 'topic') {
      // Topic-wise test
      const query: Record<string, any> = { isGeneralAptitude: { $ne: true } };
      if (type) query.type = type;
      if (subjects.length) query.subject = { $in: subjects };
      if (topics.length) query.topic = { $in: topics };
      if (year) query.year = Number(year);

      const count = await Question.countDocuments(query);
      questions = count > 0
        ? await Question.aggregate([
            { $match: query },
            { $sample: { size: Math.min(count, 15) } }
          ]).exec()
        : [];
    } else {
      return NextResponse.json({ error: 'Invalid mode' }, { status: 400 });
    }

    return NextResponse.json({ questions }, { status: 200 });
  } catch (error: any) {
    console.error('Test Generation Error:', error);
    return NextResponse.json({ error: error.message || 'Error generating test' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    await connectMongo();
    const body = await req.json();

    // Support both single question and bulk insertion (array)
    if (Array.isArray(body)) {
      const questions = await Question.insertMany(body);
      return NextResponse.json({ message: `${questions.length} questions inserted`, questions }, { status: 201 });
    }

    const question = await Question.create(body);
    return NextResponse.json({ question }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Error adding question' }, { status: 500 });
  }
}
