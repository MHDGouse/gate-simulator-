"use client";
import React, { useState, useEffect } from "react";
import {
  FaTimes,
  FaPlay,
  FaClock,
  FaQuestionCircle,
  FaStar,
  FaExclamationTriangle,
  FaSpinner,
} from "react-icons/fa";
import { Question, ExamCard } from "@/lib/questionLoader";

interface QuestionTypeStats {
  MCQ: number;
  MSQ: number;
  NAT: number;
  total: number;
}

interface ExamStartModalProps {
  card: ExamCard;
  questions: Question[];
  selSubject: string;
  selTopic: string;
  onClose: () => void;
  onBegin: (questions?: Question[]) => void;
}

export default function ExamStartModal({
  card,
  questions,
  selSubject,
  selTopic,
  onClose,
  onBegin,
}: ExamStartModalProps) {
  const [dbStats, setDbStats] = useState<QuestionTypeStats | null>(null);
  const [loading, setLoading] = useState(false);

  // Fetch question type breakdown from DB if no local questions
  useEffect(() => {
    if (questions.length > 0) return;

    setLoading(true);
    const params = new URLSearchParams();
    if (selSubject) params.set("subject", selSubject);
    if (selTopic) params.set("topic", selTopic);

    fetch(`/api/questions/stats?${params.toString()}`)
      .then((res) => res.json())
      .then((data) => {
        // Count question types from the subjectsData or aggregate
        // We can also add a separate endpoint, but for now use total counts
        setDbStats({
          MCQ: 0, // We'll show total from card
          MSQ: 0,
          NAT: 0,
          total: data.totalQuestions || card.totalQ,
        });
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [questions.length, selSubject, selTopic, card.totalQ]);

  // Use local questions if available, otherwise use card/DB stats
  const hasLocalQuestions = questions.length > 0;
  const totalQ = hasLocalQuestions ? questions.length : (dbStats?.total || card.totalQ);
  const mcqCount = hasLocalQuestions ? questions.filter((q) => q.questionType === "MCQ").length : 0;
  const msqCount = hasLocalQuestions ? questions.filter((q) => q.questionType === "MSQ").length : 0;
  const natCount = hasLocalQuestions ? questions.filter((q) => q.questionType === "NAT").length : 0;
  const totalMarks = hasLocalQuestions
    ? questions.reduce((s, q) => s + Number(q.marks || 1), 0)
    : totalQ; // estimate 1 mark per question
  const duration = Math.max(30, totalQ * 3);
  const durationStr =
    duration >= 60
      ? `${Math.floor(duration / 60)}h ${duration % 60 > 0 ? `${duration % 60}m` : ""}`.trim()
      : `${duration} min`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-[#1a3a6b] to-[#2b579a] p-6 text-white relative">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-1.5 rounded-full hover:bg-white/20 transition-colors"
          >
            <FaTimes />
          </button>
          <h2 className="text-2xl font-black">{card.title}</h2>
          <p className="text-blue-200 text-sm mt-1">{card.subtitle}</p>
          {(selSubject || selTopic) && (
            <div className="mt-3 flex flex-wrap gap-2">
              {selSubject && (
                <span className="bg-white/20 text-xs px-2 py-1 rounded-full">
                  📚 {selSubject}
                </span>
              )}
              {selTopic && (
                <span className="bg-white/20 text-xs px-2 py-1 rounded-full">
                  🎯 {selTopic.length > 40 ? selTopic.slice(0, 40) + "…" : selTopic}
                </span>
              )}
            </div>
          )}
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-3 gap-0 divide-x divide-[#dee2e6] border-b border-[#dee2e6]">
          <Stat label="Questions" value={loading ? "…" : totalQ} icon={<FaQuestionCircle className="text-[#2b579a]" />} />
          <Stat label="Total Marks" value={loading ? "…" : totalMarks} icon={<FaStar className="text-yellow-500" />} />
          <Stat label="Duration" value={loading ? "…" : durationStr} icon={<FaClock className="text-green-600" />} />
        </div>

        {/* Question Type Breakdown */}
        <div className="p-5">
          {hasLocalQuestions ? (
            <>
              <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">
                Question Types
              </h3>
              <div className="grid grid-cols-3 gap-3">
                <TypeBadge label="MCQ" count={mcqCount} color="blue" desc="Single correct" />
                <TypeBadge label="MSQ" count={msqCount} color="purple" desc="Multiple correct" />
                <TypeBadge label="NAT" count={natCount} color="green" desc="Numerical" />
              </div>
            </>
          ) : (
            <div className="text-center py-2">
              <p className="text-sm text-gray-600">
                Questions will be randomly selected from the database when you begin.
              </p>
              <p className="text-xs text-gray-400 mt-1">
                {totalQ} questions available · {card.csQ} CS / Tech · {card.gaQ} Aptitude
              </p>
            </div>
          )}

          {/* Marking scheme */}
          <div className="mt-4 p-4 bg-amber-50 border border-amber-200 rounded-xl">
            <div className="flex items-start gap-2">
              <FaExclamationTriangle className="text-amber-500 shrink-0 mt-0.5" size={14} />
              <div className="text-xs text-amber-800 space-y-0.5">
                <p className="font-bold">GATE Marking Scheme</p>
                <p>MCQ 1-mark: <span className="font-semibold">+1 correct, –⅓ wrong</span></p>
                <p>MCQ 2-mark: <span className="font-semibold">+2 correct, –⅔ wrong</span></p>
                <p>MSQ &amp; NAT: <span className="font-semibold">No negative marking</span></p>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Buttons */}
        <div className="px-5 pb-5 flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 py-3 border border-[#dee2e6] text-gray-600 font-semibold rounded-xl hover:bg-gray-50 transition-colors"
          >
            Cancel
          </button>
          <button
            id="begin-exam-btn"
            onClick={() => onBegin(questions)}
            disabled={totalQ === 0 || loading}
            className="flex-[2] py-3 bg-[#2b579a] hover:bg-blue-800 text-white font-bold rounded-xl flex items-center justify-center gap-2 transition-all shadow-md disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {loading ? (
              <><FaSpinner className="animate-spin" size={13} /> Loading…</>
            ) : (
              <><FaPlay size={13} /> Begin Exam</>
            )}
          </button>
        </div>

        {totalQ === 0 && !loading && (
          <p className="text-center text-red-500 text-sm pb-4 px-5">
            No questions found in the database. Try inserting some questions first.
          </p>
        )}
      </div>
    </div>
  );
}

function Stat({ label, value, icon }: { label: string; value: number | string; icon: React.ReactNode }) {
  return (
    <div className="p-4 text-center">
      <div className="flex justify-center mb-1">{icon}</div>
      <p className="text-2xl font-black text-gray-800">{value}</p>
      <p className="text-xs text-gray-400">{label}</p>
    </div>
  );
}

function TypeBadge({ label, count, color, desc }: { label: string; count: number; color: "blue" | "purple" | "green"; desc: string }) {
  const colors = {
    blue: "bg-blue-50 border-blue-200 text-blue-700",
    purple: "bg-purple-50 border-purple-200 text-purple-700",
    green: "bg-green-50 border-green-200 text-green-700",
  };
  return (
    <div className={`p-3 rounded-xl border text-center ${colors[color]}`}>
      <p className="text-xl font-black">{count}</p>
      <p className="text-sm font-bold">{label}</p>
      <p className="text-xs opacity-70">{desc}</p>
    </div>
  );
}
