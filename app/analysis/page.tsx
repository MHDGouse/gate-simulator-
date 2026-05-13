"use client";
import React, { useEffect, useState } from "react";
import { FaChartBar, FaClock, FaCheckCircle, FaTimesCircle, FaArrowLeft, FaHistory, FaExclamationTriangle } from "react-icons/fa";
import Link from "next/link";

interface QuestionAttempt {
  questionId: string;
  subject: string;
  topic?: string;
  timeTaken: number;
  isCorrect: boolean;
  isAttempted: boolean;
  userAnswer: any;
  marks: number;
  questionType?: string;
}

interface TestAttempt {
  _id: string;
  testType: string;
  score: number;
  totalMarks: number;
  totalTimeTaken: number;
  details: QuestionAttempt[];
  createdAt: string;
}

export default function AnalysisPage() {
  const [attempts, setAttempts] = useState<TestAttempt[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedAttempt, setSelectedAttempt] = useState<TestAttempt | null>(null);

  useEffect(() => {
    fetch("/api/tests/history")
      .then((res) => {
        if (!res.ok) throw new Error(`Server error: ${res.status}`);
        return res.json();
      })
      .then((data) => {
        if (data.attempts) setAttempts(data.attempts);
        else if (data.error) setError(data.error);
        setLoading(false);
      })
      .catch((err) => {
        console.error(err);
        setError(err.message || "Failed to load test history");
        setLoading(false);
      });
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f4f6f9] flex items-center justify-center">
        <div className="w-16 h-16 border-4 border-[#2b579a] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-[#f4f6f9] flex items-center justify-center">
        <div className="bg-white rounded-2xl shadow-sm p-12 text-center border border-gray-100 max-w-md">
          <div className="w-20 h-20 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-4 text-red-400">
            <FaExclamationTriangle size={32} />
          </div>
          <h2 className="text-2xl font-bold text-gray-800 mb-2">Something went wrong</h2>
          <p className="text-gray-500 mb-6">{error}</p>
          <button
            onClick={() => { setError(null); setLoading(true); window.location.reload(); }}
            className="inline-block bg-[#2b579a] text-white px-6 py-3 rounded-xl font-bold shadow-md hover:bg-blue-800 transition-colors"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  const formatTime = (seconds: number) => {
    if (seconds == null || isNaN(seconds)) return "0m 0s";
    const m = Math.floor(seconds / 60);
    const s = Math.round(seconds % 60);
    return `${m}m ${s}s`;
  };

  if (selectedAttempt) {
    const details = selectedAttempt.details || [];
    
    // Calculate subject-wise analysis
    const subjectStats: Record<string, { total: number, correct: number, wrong: number, unattempted: number, time: number }> = {};
    details.forEach(d => {
      if (!subjectStats[d.subject]) {
        subjectStats[d.subject] = { total: 0, correct: 0, wrong: 0, unattempted: 0, time: 0 };
      }
      subjectStats[d.subject].total++;
      if (d.isAttempted) {
        if (d.isCorrect) subjectStats[d.subject].correct++;
        else subjectStats[d.subject].wrong++;
      } else {
        subjectStats[d.subject].unattempted++;
      }
      subjectStats[d.subject].time += (d.timeTaken || 0);
    });

    // Compute overall stats safely
    const totalAttempted = details.filter(d => d.isAttempted).length;
    const totalCorrect = details.filter(d => d.isCorrect).length;
    const accuracy = totalAttempted > 0 ? Math.round((totalCorrect / totalAttempted) * 100) : 0;
    const avgTime = details.length > 0
      ? formatTime(Math.round((selectedAttempt.totalTimeTaken || 0) / details.length))
      : "0s";

    return (
      <div className="min-h-screen bg-[#f4f6f9] py-8">
        <div className="max-w-6xl mx-auto px-4">
          <button 
            onClick={() => setSelectedAttempt(null)}
            className="flex items-center gap-2 text-[#2b579a] font-bold hover:underline mb-6"
          >
            <FaArrowLeft /> Back to History
          </button>

          <div className="bg-white rounded-2xl shadow-sm p-6 sm:p-8 mb-8 border border-gray-100">
            <h1 className="text-3xl font-black text-gray-800 mb-2">Test Analysis</h1>
            <p className="text-gray-500 font-medium mb-6">
              Taken on {new Date(selectedAttempt.createdAt).toLocaleString()}
            </p>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
              <div className="bg-blue-50 p-4 rounded-xl border border-blue-100">
                <p className="text-sm text-blue-600 font-bold">Score</p>
                <p className="text-2xl font-black text-blue-900">{selectedAttempt.score} / {selectedAttempt.totalMarks}</p>
              </div>
              <div className="bg-purple-50 p-4 rounded-xl border border-purple-100">
                <p className="text-sm text-purple-600 font-bold">Total Time</p>
                <p className="text-2xl font-black text-purple-900">{formatTime(selectedAttempt.totalTimeTaken)}</p>
              </div>
              <div className="bg-green-50 p-4 rounded-xl border border-green-100">
                <p className="text-sm text-green-600 font-bold">Accuracy</p>
                <p className="text-2xl font-black text-green-900">{accuracy}%</p>
              </div>
              <div className="bg-orange-50 p-4 rounded-xl border border-orange-100">
                <p className="text-sm text-orange-600 font-bold">Avg Time / Q</p>
                <p className="text-2xl font-black text-orange-900">{avgTime}</p>
              </div>
            </div>

            <h2 className="text-xl font-bold text-gray-800 mb-4 border-b pb-2">Subject-wise Performance</h2>
            {Object.keys(subjectStats).length === 0 ? (
              <p className="text-gray-400 italic mb-8">No subject data available for this attempt.</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
                {Object.entries(subjectStats).map(([subject, stats]) => {
                  const subAccuracy = (stats.correct + stats.wrong) > 0
                    ? Math.round((stats.correct / (stats.correct + stats.wrong)) * 100)
                    : 0;
                  return (
                    <div key={subject} className="p-4 border rounded-xl bg-gray-50">
                      <h3 className="font-bold text-gray-800 mb-3 truncate" title={subject}>{subject}</h3>
                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between">
                          <span className="text-gray-500">Correct:</span>
                          <span className="font-bold text-green-600">{stats.correct}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-500">Wrong:</span>
                          <span className="font-bold text-red-500">{stats.wrong}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-500">Unattempted:</span>
                          <span className="font-bold text-gray-600">{stats.unattempted}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-500">Accuracy:</span>
                          <span className="font-bold text-[#2b579a]">{subAccuracy}%</span>
                        </div>
                        <div className="flex justify-between pt-2 border-t mt-2">
                          <span className="text-gray-500">Time Spent:</span>
                          <span className="font-bold text-blue-600">{formatTime(stats.time)}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <h2 className="text-xl font-bold text-gray-800 mb-4 border-b pb-2">Question Breakdown</h2>
            {details.length === 0 ? (
              <p className="text-gray-400 italic">No question details recorded for this attempt.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-gray-100 text-gray-700 text-sm">
                      <th className="p-3 font-bold rounded-tl-lg">Q. No</th>
                      <th className="p-3 font-bold">Subject</th>
                      <th className="p-3 font-bold">Status</th>
                      <th className="p-3 font-bold">Time Taken</th>
                      <th className="p-3 font-bold rounded-tr-lg">Marks</th>
                    </tr>
                  </thead>
                  <tbody className="text-sm">
                    {details.map((q, idx) => {
                      // Compute marks display: MCQ has negative marking (marks/3),
                      // MSQ and NAT have no negative marking in GATE
                      let marksDisplay = "0";
                      if (q.isAttempted) {
                        if (q.isCorrect) {
                          marksDisplay = `+${q.marks}`;
                        } else {
                          const qType = q.questionType || "";
                          if (qType === "MCQ") {
                            marksDisplay = `-${(q.marks / 3).toFixed(2)}`;
                          } else {
                            // MSQ and NAT: no negative marking
                            marksDisplay = "0";
                          }
                        }
                      }

                      return (
                        <tr key={idx} className="border-b last:border-0 hover:bg-gray-50">
                          <td className="p-3 font-bold text-gray-700">{idx + 1}</td>
                          <td className="p-3 text-gray-600">
                            <div className="font-medium truncate max-w-[200px]" title={q.subject}>{q.subject}</div>
                            <div className="text-xs text-gray-400 truncate max-w-[200px]" title={q.topic}>{q.topic}</div>
                          </td>
                          <td className="p-3">
                            {q.isAttempted ? (
                              q.isCorrect ? (
                                <span className="inline-flex items-center gap-1 text-green-600 font-bold bg-green-50 px-2 py-1 rounded">
                                  <FaCheckCircle /> Correct
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-red-500 font-bold bg-red-50 px-2 py-1 rounded">
                                  <FaTimesCircle /> Wrong
                                </span>
                              )
                            ) : (
                              <span className="inline-flex items-center gap-1 text-gray-500 font-bold bg-gray-100 px-2 py-1 rounded">
                                Skipped
                              </span>
                            )}
                          </td>
                          <td className="p-3 text-blue-600 font-medium">
                            <FaClock className="inline mr-1" /> {formatTime(q.timeTaken)}
                          </td>
                          <td className={`p-3 font-bold ${
                            marksDisplay.startsWith("+") ? "text-green-600" :
                            marksDisplay.startsWith("-") ? "text-red-500" :
                            "text-gray-500"
                          }`}>
                            {marksDisplay}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f4f6f9] py-8">
      <div className="max-w-6xl mx-auto px-4">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-black text-gray-800 flex items-center gap-3">
            <FaChartBar className="text-[#2b579a]" /> My Performance Analytics
          </h1>
          <Link href="/" className="px-4 py-2 bg-white border rounded-lg text-gray-700 font-bold hover:bg-gray-50 shadow-sm">
            Back to Home
          </Link>
        </div>

        {attempts.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-sm p-12 text-center border border-gray-100">
            <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4 text-gray-400">
              <FaHistory size={32} />
            </div>
            <h2 className="text-2xl font-bold text-gray-800 mb-2">No tests taken yet</h2>
            <p className="text-gray-500 mb-6 max-w-md mx-auto">
              Take a practice test or a full-length mock to start tracking your performance and detailed analytics here.
            </p>
            <Link href="/" className="inline-block bg-[#2b579a] text-white px-6 py-3 rounded-xl font-bold shadow-md hover:bg-blue-800 transition-colors">
              Start a Test
            </Link>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {attempts.map((attempt) => {
              const details = attempt.details || [];
              return (
                <div 
                  key={attempt._id} 
                  className="bg-white p-6 rounded-2xl shadow-sm border border-gray-200 hover:border-[#2b579a] hover:shadow-md transition-all cursor-pointer group"
                  onClick={() => setSelectedAttempt(attempt)}
                >
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <span className="inline-block px-3 py-1 bg-blue-50 text-blue-700 text-xs font-black rounded-full mb-2 uppercase tracking-wide">
                        {attempt.testType}
                      </span>
                      <h3 className="font-bold text-gray-800 group-hover:text-[#2b579a] transition-colors">
                        {new Date(attempt.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                      </h3>
                    </div>
                    <div className="text-right">
                      <p className="text-2xl font-black text-[#2b579a]">{attempt.score}</p>
                      <p className="text-xs text-gray-400 font-medium">/ {attempt.totalMarks} Marks</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-4 text-sm text-gray-500 border-t pt-4">
                    <div className="flex items-center gap-1">
                      <FaClock className="text-gray-400" />
                      {formatTime(attempt.totalTimeTaken)}
                    </div>
                    <div className="flex items-center gap-1">
                      <FaCheckCircle className="text-green-500" />
                      {details.filter(d => d.isCorrect).length} Correct
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
