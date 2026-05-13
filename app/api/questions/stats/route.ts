import { NextResponse } from 'next/server';
import connectMongo from '@/lib/mongodb';
import { Question } from '@/models/Question';

export async function GET() {
  try {
    await connectMongo();

    // Total question count
    const totalQuestions = await Question.countDocuments();

    // Distinct subjects
    const subjects: string[] = await Question.distinct('subject');

    // Distinct years
    const years: number[] = await Question.distinct('year');

    // Distinct shifts
    const shifts: string[] = await Question.distinct('shift');

    // Distinct question types
    const types: string[] = await Question.distinct('type');

    // Per-subject stats with topics
    const subjectStats = await Question.aggregate([
      {
        $group: {
          _id: { subject: '$subject', topic: '$topic' },
          questionCount: { $sum: 1 },
        },
      },
      {
        $group: {
          _id: '$_id.subject',
          questionCount: { $sum: '$questionCount' },
          topics: {
            $push: {
              topic: '$_id.topic',
              questionCount: '$questionCount',
            },
          },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    // General Aptitude count
    const gaCount = await Question.countDocuments({ isGeneralAptitude: true });
    const csCount = totalQuestions - gaCount;

    // Build a structured response
    const subjectsData: Record<string, { question_count: number; topics: Record<string, { question_count: number }> }> = {};
    for (const s of subjectStats) {
      const topicsMap: Record<string, { question_count: number }> = {};
      for (const t of s.topics) {
        topicsMap[t.topic || 'General'] = { question_count: t.questionCount };
      }
      subjectsData[s._id] = {
        question_count: s.questionCount,
        topics: topicsMap,
      };
    }

    return NextResponse.json({
      totalQuestions,
      subjects,
      years: years.filter(Boolean).sort(),
      shifts: shifts.filter(Boolean),
      types,
      gaCount,
      csCount,
      subjectsData,
    }, { status: 200 });
  } catch (error: any) {
    console.error('Stats Error:', error);
    return NextResponse.json({ error: error.message || 'Error fetching stats' }, { status: 500 });
  }
}
