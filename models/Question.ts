import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IQuestion extends Document {
  text: string;
  extraText?: string;
  options?: { id: string; text: string }[];
  correctAnswer: any; // String, Array of Strings, or Object {min, max}
  marks: number;
  questionType: 'MCQ' | 'MSQ' | 'NAT';
  type: 'PYQ' | 'Practice';
  subject: string;
  topic?: string;
  isGeneralAptitude: boolean;
  year?: number; // Only if PYQ
  shift?: string; // Only if PYQ
  page?: string;
}

const QuestionSchema = new Schema<IQuestion>(
  {
    text: { type: String, required: true },
    extraText: { type: String },
    options: [
      {
        id: { type: String, required: true },
        text: { type: String, required: true },
      },
    ],
    correctAnswer: { type: Schema.Types.Mixed, required: true },
    marks: { type: Number, required: true },
    questionType: { type: String, enum: ['MCQ', 'MSQ', 'NAT'], required: true },
    type: { type: String, enum: ['PYQ', 'Practice'], required: true },
    subject: { type: String, required: true, index: true },
    topic: { type: String, index: true },
    isGeneralAptitude: { type: Boolean, default: false },
    year: { type: Number },
    shift: { type: String },
    page: { type: String },
  },
  { timestamps: true }
);

// Indexes to speed up queries for test generation
QuestionSchema.index({ type: 1, subject: 1 });
QuestionSchema.index({ type: 1, year: 1 });

export const Question: Model<IQuestion> =
  mongoose.models.Question || mongoose.model<IQuestion>('Question', QuestionSchema);
