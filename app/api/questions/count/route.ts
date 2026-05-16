import { NextRequest, NextResponse } from 'next/server';
import connectMongo from '@/lib/mongodb';
import { Question } from '@/models/Question';

/**
 * GET /api/questions/count?subject=...&topic=...&year=...&shift=...&includeGA=true
 * Returns the count of questions matching the provided filters.
 */
export async function GET(req: NextRequest) {
  try {
    await connectMongo();

    const { searchParams } = req.nextUrl;
    const subject = searchParams.get('subject');
    const topic = searchParams.get('topic');
    const year = searchParams.get('year');
    const shift = searchParams.get('shift');
    const includeGA = searchParams.get('includeGA') !== 'false'; // default true

    // Build the query filter
    const query: Record<string, any> = {};

    if (year) query.year = Number(year);
    if (shift) query.shift = shift;

    if (subject && topic) {
      // Specific topic within a subject
      query.subject = subject;
      query.topic = topic;
    } else if (subject) {
      // All topics within a subject, optionally including GA
      if (includeGA) {
        query.$or = [
          { subject },
          { isGeneralAptitude: true },
        ];
      } else {
        query.subject = subject;
      }
    } else {
      // No subject filter
      if (!includeGA) {
        query.isGeneralAptitude = { $ne: true };
      }
    }

    // For subject+topic case, GA is separate
    if (subject && topic && includeGA) {
      // Count topic questions + GA questions separately
      const baseQuery: Record<string, any> = { subject, topic };
      if (year) baseQuery.year = Number(year);
      if (shift) baseQuery.shift = shift;

      const gaQuery: Record<string, any> = { isGeneralAptitude: true };
      if (year) gaQuery.year = Number(year);
      if (shift) gaQuery.shift = shift;

      const [topicCount, gaCount] = await Promise.all([
        Question.countDocuments(baseQuery),
        Question.countDocuments(gaQuery),
      ]);

      return NextResponse.json({
        count: topicCount + gaCount,
        topicCount,
        gaCount,
      });
    }

    const count = await Question.countDocuments(query);

    // Also get GA count for display purposes
    const gaQuery: Record<string, any> = { isGeneralAptitude: true };
    if (year) gaQuery.year = Number(year);
    if (shift) gaQuery.shift = shift;
    const gaCount = await Question.countDocuments(gaQuery);

    // CS count = total matching minus GA
    const totalQuery: Record<string, any> = {};
    if (year) totalQuery.year = Number(year);
    if (shift) totalQuery.shift = shift;
    if (subject) totalQuery.subject = subject;
    if (topic) totalQuery.topic = topic;
    const csCount = await Question.countDocuments({
      ...totalQuery,
      isGeneralAptitude: { $ne: true },
    });

    return NextResponse.json({
      count,
      csCount,
      gaCount: includeGA ? gaCount : 0,
    });
  } catch (error: any) {
    console.error('Count Error:', error);
    return NextResponse.json(
      { error: error.message || 'Error counting questions' },
      { status: 500 }
    );
  }
}
