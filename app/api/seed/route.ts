import { NextResponse } from 'next/server';
import connectMongo from '@/lib/mongodb';
import { Question } from '@/models/Question';
import fs from 'fs';
import path from 'path';

export async function GET() {
  try {
    await connectMongo();

    const count = await Question.countDocuments();
    if (count > 0) {
      return NextResponse.json({ message: 'Database already seeded', count }, { status: 200 });
    }

    const filePath = path.join(process.cwd(), 'public', 'classified_questions.json');
    const fileContents = fs.readFileSync(filePath, 'utf8');
    const data = JSON.parse(fileContents);

    // Filter to get the 2025 paper
    const paper2025 = Array.isArray(data) ? data.find((p: any) => p.source_paper === '2025_paper') || data[0] : data;
    
    const insertData: any[] = [];

    // Process General Aptitude
    if (paper2025.general_aptitude?.questions) {
      paper2025.general_aptitude.questions.forEach((qData: any) => {
        if (!qData.question_text) return;
        insertData.push({
          text: qData.question_text,
          extraText: qData.extra_text,
          options: qData.options ? Object.entries(qData.options).map(([k, v]) => ({ id: k, text: String(v) })) : [],
          correctAnswer: qData.correct_answer,
          marks: qData.marks,
          questionType: qData.question_type,
          type: 'PYQ',
          subject: 'General Aptitude',
          topic: 'General',
          isGeneralAptitude: true,
          year: 2025,
          shift: 'Shift 2',
          page: String(qData.page || ''),
        });
      });
    }

    // Process Subjects
    if (paper2025.subjects) {
      Object.entries(paper2025.subjects).forEach(([subName, subData]: [string, any]) => {
        if (subData.topics) {
          Object.entries(subData.topics).forEach(([topicName, topicData]: [string, any]) => {
            if (topicData.questions) {
              topicData.questions.forEach((qData: any) => {
                if (!qData.question_text) return;
                insertData.push({
                  text: qData.question_text,
                  extraText: qData.extra_text,
                  options: qData.options ? Object.entries(qData.options).map(([k, v]) => ({ id: k, text: String(v) })) : [],
                  correctAnswer: qData.correct_answer,
                  marks: qData.marks,
                  questionType: qData.question_type,
                  type: 'PYQ',
                  subject: subName,
                  topic: topicName,
                  isGeneralAptitude: false,
                  year: 2025,
                  shift: 'Shift 2',
                  page: String(qData.page || ''),
                });
              });
            }
          });
        }
      });
    }

    await Question.insertMany(insertData);

    return NextResponse.json({ message: 'Seeding successful', count: insertData.length }, { status: 201 });
  } catch (error: any) {
    console.error('Seeding error:', error);
    return NextResponse.json({ error: error.message || 'Seeding failed' }, { status: 500 });
  }
}
