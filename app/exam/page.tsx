"use client";
import React, { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  FaClock,
  FaArrowRight,
  FaArrowLeft,
  FaBookmark,
  FaBars,
  FaCalculator,
  FaHome,
  FaCheckCircle,
} from "react-icons/fa";
import Calculator from "@/components/Calculator";
import VirtualKeypad from "@/components/VirtualKeypad";
import { Question } from "@/lib/questionLoader";

/* ── Helpers ── */
function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function computeScore(questions: Question[], answers: Record<number, unknown>): number {
  let score = 0;
  questions.forEach((q) => {
    const userAns = answers[q.id];
    let correct = q.correctAnswer;
    
    // Normalize correct answer if it's a single element array and not MSQ
    if (Array.isArray(correct) && correct.length === 1 && q.questionType !== "MSQ") {
      correct = correct[0];
    }
    
    if (userAns === undefined || userAns === null || userAns === "" || correct == null || (Array.isArray(userAns) && userAns.length === 0)) return;

    const marks = Number(q.marks || 1);
    if (q.questionType === "MCQ") {
      if (userAns === correct || (Array.isArray(correct) && correct.includes(userAns as any))) {
        score += marks;
      } else {
        score -= marks / 3;
      }
    } else if (q.questionType === "MSQ") {
      const userSet = new Set(Array.isArray(userAns) ? userAns : [userAns]);
      const correctSet = new Set(Array.isArray(correct) ? correct : [correct]);
      const allMatch =
        [...correctSet].every((c) => userSet.has(c as string)) &&
        userSet.size === correctSet.size;
      if (allMatch) score += marks;
    } else if (q.questionType === "NAT") {
      const val = parseFloat(userAns as string);
      if (typeof correct === 'number' || typeof correct === 'string') {
        if (!isNaN(val) && val === parseFloat(correct as string)) score += marks;
      } else if (Array.isArray(correct)) {
        if (!isNaN(val) && correct.some(c => parseFloat(c as string) === val)) score += marks;
      } else {
        const ca = correct as { min: string; max: string };
        if (!isNaN(val) && ca?.min != null && ca?.max != null) {
          if (val >= parseFloat(ca.min) && val <= parseFloat(ca.max)) score += marks;
        }
      }
    }
  });
  return Math.round(score * 100) / 100;
}

function isAnswerCorrect(q: Question, ua: unknown): boolean {
  let ca = q.correctAnswer;
  if (Array.isArray(ca) && ca.length === 1 && q.questionType !== "MSQ") {
    ca = ca[0];
  }

  if (ua === undefined || ua === null || ua === "" || ca == null || (Array.isArray(ua) && ua.length === 0)) return false;
  if (q.questionType === "MCQ") {
    return ua === ca || (Array.isArray(ca) && ca.includes(ua as any));
  }
  if (q.questionType === "MSQ") {
    const us = new Set(Array.isArray(ua) ? ua : [ua]);
    const cs = new Set(Array.isArray(ca) ? ca : [ca]);
    return [...cs].every((c) => us.has(c as string)) && us.size === cs.size;
  }
  if (q.questionType === "NAT") {
    const v = parseFloat(ua as string);
    if (typeof ca === 'number' || typeof ca === 'string') {
      return !isNaN(v) && v === parseFloat(ca as string);
    } else if (Array.isArray(ca)) {
      return !isNaN(v) && ca.some(c => parseFloat(c as string) === v);
    } else {
      const c = ca as { min: string; max: string };
      return !isNaN(v) && v >= parseFloat(c.min) && v <= parseFloat(c.max);
    }
  }
  return false;
}

/* ── Result Stat sub-component ── */
function ResultStat({ label, value, color }: { label: string; value: number; color: "blue" | "green" | "red" | "gray" }) {
  const colors = {
    blue: "text-blue-600",
    green: "text-green-600",
    red: "text-red-500",
    gray: "text-gray-500",
  };
  return (
    <div className="bg-white rounded-xl shadow-sm p-4 text-center border border-[#dee2e6]">
      <p className={`text-3xl font-black ${colors[color]}`}>{value}</p>
      <p className="text-xs text-gray-400 mt-0.5">{label}</p>
    </div>
  );
}

/* ── Main Exam Page ── */
export default function ExamPage() {
  const router = useRouter();
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loaded, setLoaded] = useState(false);

  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<number, unknown>>({});
  const [status, setStatus] = useState<Record<number, string>>({});
  const [visited, setVisited] = useState<Record<number, boolean>>({});
  const [submitted, setSubmitted] = useState(false);
  const [showPalette, setShowPalette] = useState(false);
  const [showCalc, setShowCalc] = useState(false);
  const [timeLeft, setTimeLeft] = useState(0);
  const [timeSpent, setTimeSpent] = useState<Record<number, number>>({});
  const currentQIdRef = React.useRef<number | null>(null);

  useEffect(() => {
    if (questions.length) {
      currentQIdRef.current = questions[currentIdx].id;
    }
  }, [currentIdx, questions]);

  /* Load questions from sessionStorage */
  useEffect(() => {
    const raw = sessionStorage.getItem("gate_exam_questions");
    if (!raw) {
      router.replace("/");
      return;
    }
    const qs: Question[] = JSON.parse(raw);
    if (!qs.length) {
      router.replace("/");
      return;
    }
    setQuestions(qs);
    const firstId = qs[0].id;
    setVisited({ [firstId]: true });
    setTimeLeft(Math.max(1800, qs.length * 180));
    setLoaded(true);
  }, [router]);

  /* Timer */
  useEffect(() => {
    if (!loaded || submitted) return;
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          setSubmitted(true);
          return 0;
        }
        return prev - 1;
      });
      setTimeSpent((prev) => {
        const qId = currentQIdRef.current;
        if (qId == null) return prev;
        return { ...prev, [qId]: (prev[qId] || 0) + 1 };
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [loaded, submitted]);

  const question = questions[currentIdx] || ({} as Question);

  const handleOptionSelect = useCallback(
    (optId: string) => {
      if (submitted) return;
      const qId = question.id;
      if (question.questionType === "MSQ") {
        setAnswers((prev) => {
          const cur = Array.isArray(prev[qId]) ? (prev[qId] as string[]) : [];
          const next = cur.includes(optId) ? cur.filter((x) => x !== optId) : [...cur, optId];
          return { ...prev, [qId]: next };
        });
      } else {
        setAnswers((prev) => ({ ...prev, [qId]: optId }));
      }
      setStatus((prev) => {
        const cur = prev[qId];
        if (cur === "marked" || cur === "answered-marked") return { ...prev, [qId]: "answered-marked" };
        return { ...prev, [qId]: "answered" };
      });
    },
    [submitted, question]
  );

  const handleNATInput = useCallback(
    (val: string) => {
      if (submitted) return;
      const qId = question.id;
      setAnswers((prev) => ({ ...prev, [qId]: val }));
      setStatus((prev) => ({ ...prev, [qId]: val ? "answered" : "not-answered" }));
    },
    [submitted, question]
  );

  const clearResponse = useCallback(() => {
    if (submitted) return;
    const qId = question.id;
    setAnswers((prev) => { const n = { ...prev }; delete n[qId]; return n; });
    setStatus((prev) => {
      const cur = prev[qId];
      if (cur === "answered-marked" || cur === "marked") return { ...prev, [qId]: "marked" };
      return { ...prev, [qId]: "not-answered" };
    });
  }, [submitted, question]);

  const goNext = useCallback(() => {
    if (currentIdx < questions.length - 1) {
      const nextId = questions[currentIdx + 1].id;
      setVisited((prev) => ({ ...prev, [nextId]: true }));
      if (!status[question.id]) setStatus((prev) => ({ ...prev, [question.id]: "not-answered" }));
      setCurrentIdx((i) => i + 1);
    }
  }, [currentIdx, questions, question, status]);

  const goPrev = useCallback(() => {
    if (currentIdx > 0) {
      const prevId = questions[currentIdx - 1].id;
      setVisited((prev) => ({ ...prev, [prevId]: true }));
      setCurrentIdx((i) => i - 1);
    }
  }, [currentIdx, questions]);

  const markForReview = useCallback(() => {
    if (submitted) return;
    const qId = question.id;
    const hasAnswer = answers[qId];
    setStatus((prev) => ({ ...prev, [qId]: hasAnswer ? "answered-marked" : "marked" }));
    goNext();
  }, [submitted, question, answers, goNext]);

  const saveAndNext = useCallback(() => {
    if (submitted) return;
    const qId = question.id;
    const hasAnswer = answers[qId];
    setStatus((prev) => ({ ...prev, [qId]: hasAnswer ? "answered" : "not-answered" }));
    goNext();
  }, [submitted, question, answers, goNext]);

  const jumpToQuestion = (idx: number) => {
    if (!status[question.id] && visited[question.id]) {
      setStatus((prev) => ({ ...prev, [question.id]: "not-answered" }));
    }
    setVisited((prev) => ({ ...prev, [questions[idx].id]: true }));
    setCurrentIdx(idx);
    setShowPalette(false);
  };

  const getStatusClass = (idx: number) => {
    const q = questions[idx];
    if (!visited[q.id]) return "not-visited";
    const st = status[q.id];
    if (st === "answered") return "answered";
    if (st === "marked") return "marked-review";
    if (st === "answered-marked") return "answered-marked";
    return "not-answered";
  };

  const stats = {
    answered: Object.values(status).filter((s) => s === "answered").length,
    marked: Object.values(status).filter((s) => s === "marked").length,
    answeredMarked: Object.values(status).filter((s) => s === "answered-marked").length,
    notVisited: questions.length - Object.keys(visited).length,
  };
  let actualNotAnswered = 0;
  questions.forEach((q) => {
    if (visited[q.id] && !["answered", "marked", "answered-marked"].includes(status[q.id])) {
      actualNotAnswered++;
    }
  });

  const submitTest = async () => {
    setSubmitted(true);
    const score = computeScore(questions, answers);
    const maxMarks = questions.reduce((s, q) => s + Number(q.marks || 1), 0);
    const totalTimeTaken = Object.values(timeSpent).reduce((a, b) => a + b, 0);

    const details = questions.map((q) => {
      const ua = answers[q.id];
      return {
        questionId: String((q as any)._id || q.id),
        subject: q.subject || "Unknown",
        topic: q.topic || "",
        timeTaken: timeSpent[q.id] || 0,
        isCorrect: isAnswerCorrect(q, ua),
        isAttempted: ua !== undefined && ua !== null && ua !== "" && !(Array.isArray(ua) && ua.length === 0),
        userAnswer: ua,
        marks: Number(q.marks || 1),
        questionType: q.questionType || "MCQ",
      };
    });

    try {
      await fetch('/api/tests/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          testType: (questions[0] as any)?.type || 'Practice',
          score,
          totalMarks: maxMarks,
          totalTimeTaken,
          details
        })
      });
    } catch(e) { console.error('Failed to save attempt', e); }
  };

  if (!loaded) {
    return (
      <div className="min-h-screen bg-[#f4f6f9] flex items-center justify-center">
        <div className="w-16 h-16 border-4 border-[#2b579a] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  /* ─── RESULTS SCREEN ─── */
  if (submitted) {
    const score = computeScore(questions, answers);
    const maxMarks = questions.reduce((s, q) => s + Number(q.marks || 1), 0);
    const pct = maxMarks > 0 ? Math.round((Math.max(0, score) / maxMarks) * 100) : 0;
    const attempted = Object.keys(answers).length;
    const correct = questions.filter((q) => isAnswerCorrect(q, answers[q.id])).length;

    return (
      <div className="min-h-screen bg-gray-50">
        {/* Header */}
        <div className="bg-gradient-to-r from-[#1a3a6b] to-[#2b579a] text-white p-6 text-center shadow-lg">
          <h1 className="text-3xl font-black">Exam Results</h1>
          <p className="text-blue-200 text-sm mt-1">GATE 2025 PYQ</p>
        </div>

        <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">
          {/* Score circle */}
          <div className="bg-white rounded-2xl shadow-md p-8 flex flex-wrap gap-8 items-center justify-center">
            <div className="text-center">
              <div
                className={`w-40 h-40 rounded-full border-8 flex flex-col items-center justify-center mx-auto ${
                  pct >= 60 ? "border-green-400" : pct >= 33 ? "border-yellow-400" : "border-red-400"
                }`}
              >
                <p className="text-4xl font-black text-[#2b579a]">{score > 0 ? `+${score}` : score}</p>
                <p className="text-xs text-gray-400">/ {maxMarks} marks</p>
              </div>
              <p className="mt-3 text-2xl font-black text-gray-800">{pct}%</p>
            </div>
            <div className="grid grid-cols-2 gap-4 text-center">
              <ResultStat label="Attempted" value={attempted} color="blue" />
              <ResultStat label="Correct" value={correct} color="green" />
              <ResultStat label="Wrong" value={attempted - correct} color="red" />
              <ResultStat label="Not Attempted" value={questions.length - attempted} color="gray" />
            </div>
          </div>

          {/* Question Review */}
          <div className="space-y-4">
            <h2 className="text-xl font-bold text-gray-800 border-b pb-2">Question Review</h2>
            {questions.map((q, idx) => {
              const ua = answers[q.id];
              const ca = q.correctAnswer;
              const correct2 = isAnswerCorrect(q, ua);
              const notAttempted = !ua;

              return (
                <div
                  key={q.id}
                  className={`p-5 rounded-xl border-l-4 ${
                    correct2
                      ? "bg-green-50 border-green-500"
                      : notAttempted
                      ? "bg-gray-50 border-gray-300"
                      : "bg-red-50 border-red-500"
                  }`}
                >
                  <div className="flex justify-between items-start mb-3 flex-wrap gap-2">
                    <h3 className="font-bold text-gray-800">
                      Q{idx + 1} ({q.questionType}) · {q.marks} mark{Number(q.marks) > 1 ? "s" : ""}
                    </h3>
                    <div className="flex gap-2">
                      <span className="text-xs bg-gray-200 text-gray-700 px-2 py-0.5 rounded-full">
                        {q.topic?.slice(0, 35)}{(q.topic?.length ?? 0) > 35 ? "…" : ""}
                      </span>
                      <span
                        className={`text-xs px-2 py-0.5 rounded-full font-bold ${
                          correct2
                            ? "bg-green-200 text-green-800"
                            : notAttempted
                            ? "bg-gray-200 text-gray-600"
                            : "bg-red-200 text-red-800"
                        }`}
                      >
                        {correct2 ? "✓ Correct" : notAttempted ? "— Skipped" : "✗ Wrong"}
                      </span>
                    </div>
                  </div>

                  <p className="text-gray-700 font-medium mb-4 leading-relaxed whitespace-pre-wrap">{q.text}</p>

                  {/* Options MCQ/MSQ */}
                  {q.options?.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-3">
                      {q.options.map((opt) => {
                        const correctOpts = Array.isArray(ca) ? ca : [ca];
                        const isOptCorrect = ca != null && (correctOpts as string[]).includes(opt.id);
                        const isChosen = Array.isArray(ua) ? (ua as string[]).includes(opt.id) : ua === opt.id;
                        let cls = "p-3 rounded-lg border text-sm ";
                        if (isOptCorrect) cls += "bg-green-100 border-green-500 font-bold";
                        else if (isChosen && !isOptCorrect) cls += "bg-red-100 border-red-400";
                        else cls += "bg-white border-gray-200";
                        return (
                          <div key={opt.id} className={cls}>
                            <span className="font-bold mr-1">{opt.id}.</span>{opt.text}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* NAT */}
                  {q.questionType === "NAT" && (
                    <div className="flex gap-4 text-sm flex-wrap">
                      <span className="bg-gray-100 px-3 py-1 rounded-lg">
                        Your answer: <strong>{(ua as string) ?? "—"}</strong>
                      </span>
                      {ca != null && (
                        <span className="bg-green-100 px-3 py-1 rounded-lg text-green-800">
                          Correct: <strong>
                            {Array.isArray(ca) 
                              ? ca.join(" or ") 
                              : typeof ca === "object"
                                ? `${(ca as any).min} to ${(ca as any).max}`
                                : String(ca)
                            }
                          </strong>
                        </span>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <button
            onClick={() => { sessionStorage.removeItem("gate_exam_questions"); router.push("/"); }}
            className="w-full py-3 bg-[#2b579a] text-white font-bold rounded-xl hover:bg-blue-800 transition-colors shadow-md flex items-center justify-center gap-2"
          >
            <FaHome /> Back to Home
          </button>
        </div>
      </div>
    );
  }

  /* ─── EXAM SCREEN ─── */
  return (
    <>
      <div className="flex flex-col h-screen bg-gray-100">
        {/* Header */}
        <header className="bg-[#2b579a] text-white px-4 py-3 shadow-md flex justify-between items-center shrink-0">
          <div className="min-w-0">
            <h1 className="text-xl font-bold">GATE Simulator</h1>
            <p className="text-xs text-blue-200 truncate hidden sm:block max-w-[300px]">
              {question.subject || "CS"} {question.topic ? `· ${question.topic.slice(0, 40)}` : ""}
            </p>
          </div>
          <div className="flex items-center space-x-2 sm:space-x-3 shrink-0">
            <div className="flex items-center bg-blue-800 px-3 py-1.5 rounded-full">
              <FaClock className={`mr-2 ${timeLeft < 300 ? "text-red-400 animate-pulse" : "text-white"}`} />
              <span className={`font-mono text-lg font-bold ${timeLeft < 300 ? "text-red-400" : "text-white"}`}>
                {formatTime(timeLeft)}
              </span>
            </div>
            <button
              onClick={() => setShowCalc((c) => !c)}
              className={`flex items-center space-x-1 px-3 py-1.5 rounded-full text-sm font-semibold transition-colors ${
                showCalc ? "bg-yellow-400 text-gray-900" : "bg-blue-700 text-white hover:bg-blue-600"
              }`}
            >
              <FaCalculator size={13} /><span className="hidden sm:inline ml-1">Calc</span>
            </button>
            <button
              onClick={() => { sessionStorage.removeItem("gate_exam_questions"); router.push("/"); }}
              title="Exit to Home"
              className="flex items-center space-x-1 px-3 py-1.5 rounded-full text-sm font-semibold bg-blue-700 hover:bg-blue-600 transition-colors"
            >
              <FaHome size={13} /><span className="hidden sm:inline ml-1">Exit</span>
            </button>
            <button
              className="md:hidden text-white p-2"
              onClick={() => setShowPalette(!showPalette)}
            >
              <FaBars size={20} />
            </button>
          </div>
        </header>

        <div className="flex flex-1 overflow-hidden relative">
          {/* Main question area */}
          <main className="flex-1 flex flex-col h-full bg-white relative z-0">
            <div className="p-4 sm:p-6 flex-1 overflow-y-auto">
              <div className="flex justify-between items-center mb-5 pb-2 border-b flex-wrap gap-2">
                <div>
                  <h2 className="text-xl font-bold text-gray-800">
                    Question {currentIdx + 1} of {questions.length}
                  </h2>
                  <div className="flex gap-2 mt-1 flex-wrap">
                    <span
                      className={`text-xs px-2 py-0.5 rounded-full font-semibold ${
                        question.questionType === "MCQ"
                          ? "bg-blue-100 text-blue-700"
                          : question.questionType === "MSQ"
                          ? "bg-purple-100 text-purple-700"
                          : "bg-green-100 text-green-700"
                      }`}
                    >
                      {question.questionType}
                    </span>
                    <span className="text-xs text-gray-500">
                      Marks: +{question.marks}{" "}
                      {question.questionType === "MCQ"
                        ? `/ –${(Number(question.marks) / 3).toFixed(2)}`
                        : "(no negative)"}
                    </span>
                  </div>
                </div>
                {question.page && <span className="text-xs text-gray-400">Paper p.{question.page}</span>}
              </div>

              <div className="mb-6">
                <p className="text-base sm:text-lg text-gray-800 leading-relaxed font-medium mb-1 whitespace-pre-wrap">{question.text}</p>
                {question.extraText && (
                  <p className="text-sm text-gray-600 leading-relaxed mt-2 italic">{question.extraText}</p>
                )}
              </div>

              {/* MCQ / MSQ Options */}
              {question.questionType !== "NAT" && (question.options?.length ?? 0) > 0 && (
                <div className="space-y-3">
                  {question.questionType === "MSQ" && (
                    <p className="text-xs text-purple-600 font-semibold mb-2">Select all correct options (MSQ)</p>
                  )}
                  {question.options.map((opt) => {
                    const isSelected =
                      question.questionType === "MSQ"
                        ? Array.isArray(answers[question.id]) && (answers[question.id] as string[]).includes(opt.id)
                        : answers[question.id] === opt.id;
                    return (
                      <label
                        key={opt.id}
                        className={`flex items-start p-4 border rounded-xl cursor-pointer transition-all ${
                          isSelected
                            ? "border-[#2b579a] bg-blue-50 shadow-sm"
                            : "border-gray-200 hover:bg-gray-50"
                        }`}
                      >
                        <input
                          type={question.questionType === "MSQ" ? "checkbox" : "radio"}
                          name={`q-${question.id}`}
                          className="w-5 h-5 mt-0.5 mr-3 shrink-0 accent-[#2b579a]"
                          checked={isSelected}
                          onChange={() => handleOptionSelect(opt.id)}
                        />
                        <span className="text-gray-700">
                          <span className="font-bold mr-1">{opt.id}.</span>{opt.text}
                        </span>
                      </label>
                    );
                  })}
                </div>
              )}

              {/* NAT Input with Virtual Keypad */}
              {question.questionType === "NAT" && (
                <div>
                  <p className="text-xs text-green-700 font-semibold mb-2">Numerical Answer Type — use the keypad below</p>
                  <VirtualKeypad
                    value={(answers[question.id] as string) || ""}
                    onChange={handleNATInput}
                  />
                </div>
              )}
            </div>

            {/* Action Footer */}
            <div className="bg-gray-50 p-4 border-t shrink-0 flex flex-wrap justify-between items-center gap-3">
              <div className="flex space-x-2">
                <button
                  onClick={markForReview}
                  className="px-4 py-2 border border-gray-300 bg-white text-gray-700 text-sm font-semibold rounded shadow-sm hover:bg-gray-100 hidden sm:flex items-center gap-1"
                >
                  <FaBookmark size={12} /> Mark &amp; Next
                </button>
                <button
                  onClick={clearResponse}
                  className="px-4 py-2 border border-gray-300 bg-white text-gray-700 text-sm font-semibold rounded shadow-sm hover:bg-gray-100"
                >
                  Clear
                </button>
              </div>
              <div className="flex space-x-2">
                <button
                  onClick={goPrev}
                  disabled={currentIdx === 0}
                  className={`px-4 py-2 flex items-center text-sm font-bold rounded shadow-sm ${
                    currentIdx === 0
                      ? "bg-gray-200 text-gray-400 cursor-not-allowed"
                      : "bg-white border border-gray-300 text-gray-700 hover:bg-gray-100"
                  }`}
                >
                  <FaArrowLeft className="mr-2" /> Prev
                </button>
                <button
                  onClick={saveAndNext}
                  className="px-6 py-2 bg-[#2b579a] text-white text-sm font-bold rounded shadow hover:bg-blue-800 flex items-center transition-colors"
                >
                  Save &amp; Next <FaArrowRight className="ml-2" />
                </button>
              </div>
            </div>
          </main>

          {/* Backdrop (mobile) */}
          {showPalette && (
            <div
              className="fixed inset-0 bg-black/50 z-10 md:hidden"
              onClick={() => setShowPalette(false)}
            />
          )}

          {/* Sidebar Palette */}
          <aside
            className={`absolute right-0 top-0 bottom-0 w-72 bg-blue-50 border-l border-blue-100 flex flex-col z-20 transition-transform duration-300 ease-in-out md:relative md:translate-x-0 ${
              showPalette ? "translate-x-0 shadow-2xl" : "translate-x-full"
            }`}
          >
            <div className="p-4 bg-white border-b border-gray-200 flex items-center">
              <div className="w-14 h-14 bg-[#2b579a] rounded-xl flex items-center justify-center text-white font-black text-xl shrink-0">
                {currentIdx + 1}
              </div>
              <div className="ml-3">
                <p className="text-xs font-bold text-gray-500 uppercase">Current Question</p>
                <p className="text-sm font-bold text-gray-800 capitalize">{question.questionType || "MCQ"}</p>
              </div>
            </div>

            <div className="p-3 grid grid-cols-2 gap-2 text-xs font-medium bg-white mb-1 shadow-sm shrink-0">
              <div className="flex items-center"><div className="palette-btn not-visited w-6 h-6 mr-2 scale-75">{stats.notVisited}</div> Not Visited</div>
              <div className="flex items-center"><div className="palette-btn not-answered w-6 h-6 mr-2 scale-75">{actualNotAnswered}</div> Not Answered</div>
              <div className="flex items-center"><div className="palette-btn answered w-6 h-6 mr-2 scale-75">{stats.answered}</div> Answered</div>
              <div className="flex items-center"><div className="palette-btn marked-review w-6 h-6 mr-2 scale-75">{stats.marked}</div> For Review</div>
              <div className="flex items-center col-span-2"><div className="palette-btn answered-marked w-6 h-6 mr-2 scale-75">{stats.answeredMarked}</div> Answered + Review</div>
            </div>

            <div className="flex-1 overflow-y-auto p-3 bg-white">
              <p className="text-xs text-gray-500 mb-3 font-bold">Choose a question</p>
              <div className="grid grid-cols-5 gap-2">
                {questions.map((q, idx) => (
                  <button
                    key={q.id}
                    onClick={() => jumpToQuestion(idx)}
                    className={`palette-btn ${getStatusClass(idx)} ${currentIdx === idx ? "ring-2 ring-blue-500 ring-offset-1" : ""}`}
                  >
                    {idx + 1}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-4 bg-white border-t shrink-0">
              <button
                onClick={submitTest}
                className="w-full py-3 bg-[#28a745] hover:bg-green-700 text-white font-bold rounded-xl transition-colors shadow flex items-center justify-center gap-2"
              >
                <FaCheckCircle /> Submit Exam
              </button>
            </div>
          </aside>
        </div>
      </div>
      {showCalc && <Calculator onClose={() => setShowCalc(false)} />}
    </>
  );
}
