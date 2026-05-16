import { NextRequest, NextResponse } from 'next/server';
import connectMongo from '@/lib/mongodb';
import { Question } from '@/models/Question';

export async function POST(req: NextRequest) {
  try {
    await connectMongo();

    const body = await req.json();
    const { data, year, shift } = body;

    if (!data) {
      return NextResponse.json(
        { error: 'No JSON data provided' },
        { status: 400 }
      );
    }

    // Detect if an item looks like a direct question object (DB format)
    const isQuestionObject = (item: any): boolean =>
      typeof item === 'object' &&
      item !== null &&
      ('text' in item || 'questionType' in item) &&
      !('source_paper' in item) &&
      !('general_aptitude' in item) &&
      !('subjects' in item);

    // Normalize: single question object or flat array → array, else null
    let flatQuestions: any[] | null = null;
    if (!Array.isArray(data) && isQuestionObject(data)) {
      flatQuestions = [data];
    } else if (Array.isArray(data) && data.length > 0 && isQuestionObject(data[0])) {
      flatQuestions = data;
    }

    let insertData: any[] = [];

    if (flatQuestions) {
      // Flat / single-object format: items already match the Question model schema
      insertData = flatQuestions
        .filter((q: any) => q.text)
        .map((q: any) => ({
          text: q.text,
          extraText: q.extraText || undefined,
          options: q.options || [],
          correctAnswer: q.correctAnswer,
          marks: q.marks,
          questionType: q.questionType,
          type: q.type || 'PYQ',
          subject: q.subject || 'Unknown',
          topic: q.topic || 'General',
          isGeneralAptitude: q.isGeneralAptitude || false,
          year: year || q.year || null,
          shift: shift || q.shift || '',
          page: q.page ? String(q.page) : '',
        }));
    } else {
      // Nested format: source_paper with general_aptitude / subjects
      const paper = Array.isArray(data)
        ? data.find((p: any) => p.source_paper?.includes(String(year || ''))) || data[0]
        : data;

      // Process General Aptitude
      if (paper.general_aptitude?.questions) {
        paper.general_aptitude.questions.forEach((qData: any) => {
          if (!qData.question_text) return;
          insertData.push({
            text: qData.question_text,
            extraText: qData.extra_text,
            options: qData.options
              ? Object.entries(qData.options).map(([k, v]) => ({
                  id: k,
                  text: String(v),
                }))
              : [],
            correctAnswer: qData.correct_answer,
            marks: qData.marks,
            questionType: qData.question_type,
            type: 'PYQ',
            subject: 'General Aptitude',
            topic: 'General',
            isGeneralAptitude: true,
            year: year || paper.year || null,
            shift: shift || paper.shift || '',
            page: String(qData.page || ''),
          });
        });
      }

      // Process Subjects
      if (paper.subjects) {
        Object.entries(paper.subjects).forEach(
          ([subName, subData]: [string, any]) => {
            if (subData.topics) {
              Object.entries(subData.topics).forEach(
                ([topicName, topicData]: [string, any]) => {
                  if (topicData.questions) {
                    topicData.questions.forEach((qData: any) => {
                      if (!qData.question_text) return;
                      insertData.push({
                        text: qData.question_text,
                        extraText: qData.extra_text,
                        options: qData.options
                          ? Object.entries(qData.options).map(([k, v]) => ({
                              id: k,
                              text: String(v),
                            }))
                          : [],
                        correctAnswer: qData.correct_answer,
                        marks: qData.marks,
                        questionType: qData.question_type,
                        type: 'PYQ',
                        subject: subName,
                        topic: topicName,
                        isGeneralAptitude: false,
                        year: year || paper.year || null,
                        shift: shift || paper.shift || '',
                        page: String(qData.page || ''),
                      });
                    });
                  }
                }
              );
            }
          }
        );
      }
    }

    if (insertData.length === 0) {
      return NextResponse.json(
        { error: 'No valid questions found in the uploaded JSON' },
        { status: 400 }
      );
    }

    const result = await Question.insertMany(insertData);

    return NextResponse.json(
      {
        message: 'Questions uploaded successfully',
        count: result.length,
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error('Upload error:', error);
    return NextResponse.json(
      { error: error.message || 'Upload failed' },
      { status: 500 }
    );
  }
}
