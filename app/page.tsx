"use client";
import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  fetchSyllabus,
  Question,
  ExamCard,
  SyllabusEntry,
} from "@/lib/questionLoader";
import {
  FaFilter,
  FaBook,
  FaChevronDown,
  FaTimes,
  FaGraduationCap,
  FaBolt,
  FaChartBar,
} from "react-icons/fa";
import Link from "next/link";
import ExamStartModal from "@/components/ExamStartModal";
import SyllabusModal from "@/components/SyllabusModal";
import AuthHeader from "@/components/AuthHeader";

/* ── Shuffle utilities ── */
function shuffleArray<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function shuffleQuestionsAndOptions(questions: Question[]): Question[] {
  const OPTION_IDS = ["A", "B", "C", "D"];
  const shuffled = shuffleArray(questions);

  return shuffled.map((q, idx) => {
    const newQ = { ...q, id: idx + 1 };

    if (
      (q.questionType === "MCQ" || q.questionType === "MSQ") &&
      q.options?.length
    ) {
      const shuffledOpts = shuffleArray(q.options);

      // Build old→new ID mapping
      const oldToNew: Record<string, string> = {};
      shuffledOpts.forEach((opt, i) => {
        oldToNew[opt.id] = OPTION_IDS[i];
      });

      // Assign new sequential IDs
      newQ.options = shuffledOpts.map((opt, i) => ({
        ...opt,
        id: OPTION_IDS[i],
      }));

      // Remap correctAnswer using the mapping
      if (Array.isArray(q.correctAnswer)) {
        newQ.correctAnswer = (q.correctAnswer as string[]).map(
          (ca) => oldToNew[ca] || ca
        );
      } else if (
        typeof q.correctAnswer === "string" &&
        oldToNew[q.correctAnswer]
      ) {
        newQ.correctAnswer = oldToNew[q.correctAnswer];
      }
    }

    return newQ;
  });
}

const SUBJECT_COLORS: Record<string, string> = {
  "Engineering Mathematics": "from-blue-500 to-blue-700",
  "Digital Logic": "from-purple-500 to-purple-700",
  "Computer Organization and Architecture": "from-red-500 to-red-700",
  "Programming and Data Structures": "from-green-500 to-green-700",
  Algorithms: "from-yellow-500 to-yellow-700",
  "Theory  of  Computation": "from-pink-500 to-pink-700",
  "Compiler Design": "from-indigo-500 to-indigo-700",
  "Operating System": "from-teal-500 to-teal-700",
  Databases: "from-orange-500 to-orange-700",
  "Computer Networks": "from-cyan-500 to-cyan-700",
  "C programming": "from-emerald-500 to-emerald-700",
};

const SUBJECT_ICONS = ["🧮", "⚡", "🖥️", "💻", "🔍", "🤖", "⚙️", "🗂️", "🗄️", "🌐", "📝", "🔧", "📐"];

// Types for DB stats response
interface TopicStat {
  question_count: number;
}

interface SubjectStat {
  question_count: number;
  topics: Record<string, TopicStat>;
}

interface StatsData {
  totalQuestions: number;
  subjects: string[];
  years: number[];
  shifts: string[];
  types: string[];
  gaCount: number;
  csCount: number;
  subjectsData: Record<string, SubjectStat>;
}

export default function HomePage() {
  const router = useRouter();
  const [stats, setStats] = useState<StatsData | null>(null);
  const [syllabusData, setSyllabusData] = useState<SyllabusEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const [selSubject, setSelSubject] = useState("");
  const [selTopic, setSelTopic] = useState("");
  const [selYear, setSelYear] = useState("");
  const [selShift, setSelShift] = useState("");
  const [includeGA, setIncludeGA] = useState(true);
  const [filterOpen, setFilterOpen] = useState(false);

  const [startModal, setStartModal] = useState<{ card: ExamCard; questions: Question[] } | null>(null);
  const [sylModal, setSylModal] = useState<{ card: ExamCard; syllabusData: SyllabusEntry[] } | null>(null);
  const [examLoading, setExamLoading] = useState(false);

  // Real-time filtered counts from DB
  const [filteredCount, setFilteredCount] = useState(0);
  const [filteredCsCount, setFilteredCsCount] = useState(0);
  const [filteredGaCount, setFilteredGaCount] = useState(0);
  const [countLoading, setCountLoading] = useState(false);

  // Fetch stats from DB and syllabus
  useEffect(() => {
    Promise.all([
      fetch("/api/questions/stats").then((res) => res.json()),
      fetchSyllabus(),
    ])
      .then(([statsRes, sd]) => {
        setStats(statsRes);
        setSyllabusData(sd);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  // Fetch real-time filtered count from DB whenever filters change
  useEffect(() => {
    if (!stats) return;

    const params = new URLSearchParams();
    if (selSubject) params.set('subject', selSubject);
    if (selTopic) params.set('topic', selTopic);
    if (selYear) params.set('year', selYear);
    if (selShift) params.set('shift', selShift);
    params.set('includeGA', String(includeGA));

    setCountLoading(true);
    fetch(`/api/questions/count?${params.toString()}`)
      .then((res) => res.json())
      .then((data) => {
        setFilteredCount(data.count ?? 0);
        setFilteredCsCount(data.csCount ?? 0);
        setFilteredGaCount(data.gaCount ?? 0);
      })
      .catch(console.error)
      .finally(() => setCountLoading(false));
  }, [stats, selSubject, selTopic, selYear, selShift, includeGA]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f4f6f9] flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-[#2b579a] border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-[#2b579a] font-semibold text-lg">Loading exam data…</p>
        </div>
      </div>
    );
  }

  if (!stats) return null;

  const subjects = stats.subjects.filter((s) => s !== "General Aptitude");
  const topics = selSubject ? Object.keys(stats.subjectsData[selSubject]?.topics || {}) : [];
  const subjectsData = stats.subjectsData;

  // Build dynamic exam cards from DB data
  const examCards: ExamCard[] = stats.years.map((year, idx) => {
    const yearShifts = stats.shifts.length > 0 ? stats.shifts : [""];
    const shift = yearShifts[idx % yearShifts.length] || "";
    return {
      id: `${year}-${shift.toLowerCase().replace(/\s+/g, "")}`,
      year: String(year),
      shift: shift || "All Shifts",
      title: `GATE ${year}${selShift ? ` ${selShift.replace("Shift ", "S")}` : ""}`,
      subtitle: `Computer Science & IT${selShift ? ` · ${selShift}` : ""}`,
      totalQ: stats.totalQuestions,
      csQ: stats.csCount,
      gaQ: stats.gaCount,
      duration: "3 hours",
      syllabus: `GATE ${year}`,
      subjects: subjects,
    };
  });

  // If no year-specific cards, show a general "All Questions" card
  if (examCards.length === 0) {
    examCards.push({
      id: "all-questions",
      year: "All",
      shift: "All",
      title: "Practice Questions",
      subtitle: "All questions from database",
      totalQ: stats.totalQuestions,
      csQ: stats.csCount,
      gaQ: stats.gaCount,
      duration: "Unlimited",
      syllabus: "GATE",
      subjects: subjects,
    });
  }

  const handleReset = () => {
    setSelSubject("");
    setSelTopic("");
    setSelYear("");
    setSelShift("");
    setIncludeGA(true);
  };

  const handleStartExam = (card: ExamCard) => {
    setStartModal({ card, questions: [] });
  };


  const handleBeginExam = async () => {
    try {
      // Build test generation parameters based on current filter state
      const params = new URLSearchParams();

      if (selSubject && selTopic) {
        params.set("mode", "topic");
        params.set("subjects", selSubject);
        params.set("topics", selTopic);
      } else if (selSubject) {
        params.set("mode", "subject");
        params.set("subjects", selSubject);
      } else {
        params.set("mode", "full_length");
      }

      // Don't filter by type — include all question types (PYQ + Practice)
      if (selYear) params.set("year", selYear);

      const url = `/api/tests/generate?${params.toString()}`;

      setExamLoading(true);
      setStartModal(null); // Close modal

      const res = await fetch(url);
      const data = await res.json();

      if (!res.ok) throw new Error(data.error || "Failed to generate test");

      const generatedQuestions = (data.questions || []).map((q: any, idx: number) => ({
        id: idx + 1,
        text: q.text || "",
        extraText: q.extraText || null,
        options: (q.options || []).map((opt: any) => ({
          id: opt.id,
          text: opt.text,
        })),
        subject: q.subject || "",
        topic: q.topic || "General",
        page: q.page || null,
        questionType: q.questionType || "MCQ",
        correctAnswer: q.correctAnswer ?? null,
        marks: String(q.marks || 1),
        confidence: 0,
      }));
      // if (!generatedQuestions.length) {
      //   alert("Warning: No questions returned from the database. Please ensure the database has questions.");
      //   setExamLoading(false);
      //   return;
      // }

      // Shuffle questions and options before starting the exam
      const finalQuestions = shuffleQuestionsAndOptions(generatedQuestions);
      sessionStorage.setItem("gate_exam_questions", JSON.stringify(finalQuestions));
      router.push("/exam");
    } catch (err) {
      console.error(err);
      alert("Error generating test. Make sure the DB has questions.");
      setExamLoading(false);
    }
  };

  // Show loading overlay while fetching exam questions from DB
  if (examLoading) {
    return (
      <div className="min-h-screen bg-[#f4f6f9] flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-[#2b579a] border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-[#2b579a] font-semibold text-lg">Generating your exam…</p>
          <p className="text-gray-400 text-sm mt-1">Fetching questions from database</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f4f6f9] flex flex-col">

      {/* ── Hero Header ── */}
      <header className="bg-gradient-to-br from-[#1a3a6b] via-[#2b579a] to-[#2563eb] text-white shadow-2xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center backdrop-blur-sm">
                  <FaGraduationCap size={22} className="text-white" />
                </div>
                <h1 className="text-3xl sm:text-4xl font-black tracking-tight">GATE Simulator</h1>
              </div>
              <p className="text-blue-200 text-sm sm:text-base ml-14">
                Practice with real PYQs · Instant scoring · AI-classified by topic
              </p>
            </div>
            <div className="flex gap-6 text-center ml-14 sm:ml-0">
              <div>
                <p className="text-3xl font-black">{stats.totalQuestions}</p>
                <p className="text-blue-200 text-xs uppercase tracking-wider">Questions</p>
              </div>
              <div className="w-px bg-white/20" />
              <div>
                <p className="text-3xl font-black">{subjects.length}</p>
                <p className="text-blue-200 text-xs uppercase tracking-wider">Subjects</p>
              </div>
              <div className="w-px bg-white/20" />
              <div>
                <p className="text-3xl font-black">
                  {stats.years.length > 0 ? stats.years.join(", ") : "—"}
                </p>
                <p className="text-blue-200 text-xs uppercase tracking-wider">
                  {stats.years.length > 1 ? "Years" : "PYQ Year"}
                </p>
              </div>
            </div>
          </div>

          <div className="absolute top-6 right-6 flex items-center gap-4">
            <Link href="/analysis" className="bg-white/20 hover:bg-white/30 text-white px-4 py-2 rounded-xl text-sm font-bold backdrop-blur-sm transition-colors flex items-center gap-2">
              <FaChartBar /> My Analytics
            </Link>
            <AuthHeader />
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 space-y-8">

        {/* ── Filter Panel ── */}
        <section className="bg-white rounded-2xl shadow-md border border-[#dee2e6] overflow-hidden">
          <button
            onClick={() => setFilterOpen((o) => !o)}
            className="w-full flex items-center justify-between px-6 py-4 hover:bg-gray-50 transition-colors"
          >
            <div className="flex items-center gap-2 font-semibold text-gray-800">
              <FaFilter className="text-[#2b579a]" />
              <span>Filter Questions</span>
              {(selSubject || selTopic || selYear || selShift || !includeGA) && (
                <span className="ml-2 px-2 py-0.5 bg-[#2b579a] text-white text-xs rounded-full">Active</span>
              )}
            </div>
            <FaChevronDown className={`text-gray-400 transition-transform ${filterOpen ? "rotate-180" : ""}`} />
          </button>

          {filterOpen && (
            <div className="px-6 pb-6 border-t border-[#dee2e6]">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-4">
                {/* Year */}
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Year</label>
                  <select
                    value={selYear}
                    onChange={(e) => setSelYear(e.target.value)}
                    className="w-full border border-[#dee2e6] rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#2b579a]"
                  >
                    <option value="">All Years</option>
                    {stats.years.map((y) => (
                      <option key={y} value={y}>{y}</option>
                    ))}
                  </select>
                </div>

                {/* Shift */}
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Shift</label>
                  <select
                    value={selShift}
                    onChange={(e) => setSelShift(e.target.value)}
                    className="w-full border border-[#dee2e6] rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#2b579a]"
                  >
                    <option value="">All Shifts</option>
                    {stats.shifts.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>

                {/* Subject */}
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Subject</label>
                  <select
                    value={selSubject}
                    onChange={(e) => { setSelSubject(e.target.value); setSelTopic(""); }}
                    className="w-full border border-[#dee2e6] rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#2b579a]"
                  >
                    <option value="">All Subjects</option>
                    {subjects.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>

                {/* Topic */}
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Topic</label>
                  <select
                    value={selTopic}
                    onChange={(e) => setSelTopic(e.target.value)}
                    disabled={!selSubject}
                    className="w-full border border-[#dee2e6] rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#2b579a] disabled:opacity-40"
                  >
                    <option value="">All Topics</option>
                    {topics.map((t) => <option key={t} value={t}>{t.length > 55 ? t.slice(0, 55) + "…" : t}</option>)}
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-between mt-5">
                <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={includeGA}
                    onChange={(e) => setIncludeGA(e.target.checked)}
                    className="w-4 h-4 accent-[#2b579a]"
                  />
                  Include General Aptitude questions
                </label>

                <div className="flex gap-2">
                  <span className="text-sm text-gray-500 self-center">
                    <span className="font-bold text-[#2b579a]">{countLoading ? '…' : filteredCount}</span> questions match
                  </span>
                  <button
                    onClick={handleReset}
                    className="flex items-center gap-1 text-sm text-gray-500 hover:text-[#dc3545] transition-colors px-3 py-1.5 rounded-lg hover:bg-red-50"
                  >
                    <FaTimes size={12} /> Reset
                  </button>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* ── Subject Quick-Picks ── */}
        <section>
          <h2 className="text-lg font-bold text-gray-700 mb-3">Browse by Subject</h2>
          <div className="flex flex-wrap gap-2">
            {subjects.map((s, i) => {
              const count = subjectsData[s]?.question_count || 0;
              const isActive = selSubject === s;
              return (
                <button
                  key={s}
                  onClick={() => { setSelSubject(isActive ? "" : s); setSelTopic(""); }}
                  className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold border transition-all shadow-sm ${isActive
                    ? "bg-[#2b579a] text-white border-[#2b579a] shadow-md scale-105"
                    : "bg-white text-gray-700 border-[#dee2e6] hover:border-[#2b579a] hover:text-[#2b579a]"
                    }`}
                >
                  <span>{SUBJECT_ICONS[i % SUBJECT_ICONS.length]}</span>
                  <span>{s}</span>
                  <span className={`text-xs px-1.5 py-0.5 rounded-full ${isActive ? "bg-white/20" : "bg-gray-100 text-gray-500"}`}>{count}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* ── Exam Cards ── */}
        <section>
          <h2 className="text-lg font-bold text-gray-700 mb-4">Available Papers</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {examCards.map((card) => (
              <ExamCardComponent
                key={card.id}
                card={card}
                filteredCount={filteredCount}
                filteredCsCount={filteredCsCount}
                filteredGaCount={filteredGaCount}
                hasFilter={!!(selSubject || selTopic || selYear || selShift || !includeGA)}
                countLoading={countLoading}
                selShift={selShift}
                onStart={() => handleStartExam(card)}
                onSyllabus={() => setSylModal({ card, syllabusData })}
              />
            ))}
          </div>
        </section>

        {/* ── Topic Breakdown ── */}
        <section>
          <h2 className="text-lg font-bold text-gray-700 mb-4">Topic Breakdown</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {subjects.map((s, i) => {
              const sData = subjectsData[s] || { question_count: 0, topics: {} };
              const topicList = Object.entries(sData.topics || {}) as [string, { question_count: number }][];
              const gradient = SUBJECT_COLORS[s] || "from-gray-500 to-gray-700";
              return (
                <div
                  key={s}
                  className="bg-white rounded-xl border border-[#dee2e6] shadow-sm overflow-hidden hover:shadow-md transition-shadow cursor-pointer"
                  onClick={() => { setSelSubject(s); setSelTopic(""); setFilterOpen(true); }}
                >
                  <div className={`bg-gradient-to-r ${gradient} p-4`}>
                    <div className="flex items-center justify-between">
                      <span className="text-2xl">{SUBJECT_ICONS[i % SUBJECT_ICONS.length]}</span>
                      <span className="text-white font-bold text-xl">{sData.question_count}</span>
                    </div>
                    <p className="text-white font-semibold text-sm mt-1 leading-tight">{s}</p>
                  </div>
                  <div className="p-3 space-y-1.5">
                    {topicList.slice(0, 3).map(([t, td]) => (
                      <div key={t} className="flex justify-between text-xs text-gray-600">
                        <span className="truncate flex-1 mr-2">{t.length > 40 ? t.slice(0, 40) + "…" : t}</span>
                        <span className="font-semibold text-[#2b579a] shrink-0">{td.question_count}Q</span>
                      </div>
                    ))}
                    {topicList.length > 3 && (
                      <p className="text-xs text-gray-400">+{topicList.length - 3} more topics</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </main>

      {/* ── Modals ── */}
      {startModal && (
        <ExamStartModal
          card={startModal.card}
          questions={startModal.questions}
          selSubject={selSubject}
          selTopic={selTopic}
          filteredCount={filteredCount}
          filteredCsCount={filteredCsCount}
          filteredGaCount={filteredGaCount}
          onClose={() => setStartModal(null)}
          onBegin={handleBeginExam}
        />
      )}
      {sylModal && (
        <SyllabusModal
          card={sylModal.card}
          syllabusData={sylModal.syllabusData}
          selSubject={selSubject}
          onClose={() => setSylModal(null)}
        />
      )}
    </div>
  );
}

/* ─── Exam Card Component ─── */
function ExamCardComponent({
  card,
  filteredCount,
  filteredCsCount,
  filteredGaCount,
  hasFilter,
  countLoading,
  selShift,
  onStart,
  onSyllabus,
}: {
  card: ExamCard;
  filteredCount: number;
  filteredCsCount: number;
  filteredGaCount: number;
  hasFilter: boolean;
  countLoading: boolean;
  selShift: string;

  onStart: () => void;
  onSyllabus: () => void;
}) {
  const displayTotal = hasFilter ? filteredCount : card.totalQ;
  const displayCs = hasFilter ? filteredCsCount : card.csQ;
  const displayGa = hasFilter ? filteredGaCount : card.gaQ;

  return (
    <div className="bg-white rounded-2xl border border-[#dee2e6] shadow-sm hover:shadow-xl transition-all duration-300 group overflow-hidden flex flex-col">
      {/* Card Header */}
      <div className="bg-gradient-to-br from-[#1a3a6b] to-[#2b579a] p-6 relative overflow-hidden">
        <div className="absolute -top-6 -right-6 w-24 h-24 bg-white/5 rounded-full" />
        <div className="absolute -bottom-4 -left-4 w-16 h-16 bg-white/5 rounded-full" />
        <div className="relative">
          <div className="flex items-start justify-between mb-3">
            <span className="bg-white/20 text-white text-xs font-bold px-3 py-1 rounded-full backdrop-blur-sm">
              {selShift}
            </span>
            <span className="text-white/80 text-xs font-medium">{card.duration}</span>
          </div>
          <h3 className="text-white text-2xl font-black">{card.title}</h3>
          <p className="text-blue-200 text-xs mt-1">{card.subtitle}</p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 divide-x divide-[#dee2e6] border-b border-[#dee2e6]">
        <div className="p-3 text-center">
          <p className={`text-xl font-black text-[#2b579a] transition-opacity ${countLoading ? 'opacity-40' : ''}`}>
            {displayTotal}
          </p>
          <p className="text-xs text-gray-400">Questions</p>
        </div>
        <div className="p-3 text-center">
          <p className={`text-xl font-black text-green-600 transition-opacity ${countLoading ? 'opacity-40' : ''}`}>
            {displayCs}
          </p>
          <p className="text-xs text-gray-400">CS / Tech</p>
        </div>
        <div className="p-3 text-center">
          <p className={`text-xl font-black text-purple-600 transition-opacity ${countLoading ? 'opacity-40' : ''}`}>
            {displayGa}
          </p>
          <p className="text-xs text-gray-400">Aptitude</p>
        </div>
      </div>

      {hasFilter && (
        <div className="px-4 py-2 bg-blue-50 border-b border-[#dee2e6]">
          <p className="text-xs text-[#2b579a] font-semibold">
            🎯 Filtered: {countLoading ? '…' : filteredCount} questions ready
          </p>
        </div>
      )}

      {/* Actions */}
      <div className="p-4 mt-auto space-y-2">
        <button
          id={`start-exam-${card.id}`}
          onClick={onStart}
          className="w-full flex items-center justify-center gap-2 py-3 bg-[#2b579a] hover:bg-blue-800 text-white font-bold rounded-xl transition-all shadow-md hover:shadow-lg group-hover:scale-[1.02] active:scale-100"
        >
          <FaBolt size={14} />
          Start Exam
        </button>
        <button
          id={`view-syllabus-${card.id}`}
          onClick={onSyllabus}
          className="w-full flex items-center justify-center gap-2 py-2.5 border border-[#dee2e6] text-gray-600 hover:text-[#2b579a] hover:border-[#2b579a] font-semibold rounded-xl text-sm transition-all"
        >
          <FaBook size={12} />
          {hasFilter ? "View Topic List" : "Full Syllabus"}
        </button>
      </div>
    </div>
  );
}
