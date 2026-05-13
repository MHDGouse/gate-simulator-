import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IQuestionAttempt {
  questionId: string;
  subject: string;
  topic?: string;
  timeTaken: number; // in seconds
  isCorrect: boolean;
  isAttempted: boolean;
  userAnswer: any;
  marks: number;
  questionType?: string;
}

export interface ITestAttempt extends Document {
  userId?: mongoose.Types.ObjectId;
  testType: string;
  score: number;
  totalMarks: number;
  totalTimeTaken: number; // in seconds
  details: IQuestionAttempt[];
  createdAt: Date;
}

const QuestionAttemptSchema = new Schema<IQuestionAttempt>({
  questionId: { type: String, required: true },
  subject: { type: String, required: true },
  topic: { type: String },
  timeTaken: { type: Number, default: 0 },
  isCorrect: { type: Boolean, required: true },
  isAttempted: { type: Boolean, required: true },
  userAnswer: { type: Schema.Types.Mixed },
  marks: { type: Number, required: true },
  questionType: { type: String },
});

const TestAttemptSchema = new Schema<ITestAttempt>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    testType: { type: String, default: 'Practice' },
    score: { type: Number, required: true },
    totalMarks: { type: Number, required: true },
    totalTimeTaken: { type: Number, default: 0 },
    details: { type: [QuestionAttemptSchema], default: [] },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

// Delete the model if it exists to allow hot-reloading in Next.js development
if (mongoose.models.TestAttempt) {
  delete mongoose.models.TestAttempt;
}

export const TestAttempt: Model<ITestAttempt> = mongoose.model<ITestAttempt>('TestAttempt', TestAttemptSchema);
