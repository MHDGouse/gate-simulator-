"use client";
import React, { useState } from "react";
import { FaTimes, FaBook, FaChevronDown, FaChevronRight } from "react-icons/fa";
import { ExamCard, SyllabusEntry } from "@/lib/questionLoader";

interface SyllabusModalProps {
  card: ExamCard;
  syllabusData: SyllabusEntry[];
  selSubject: string;
  onClose: () => void;
}

export default function SyllabusModal({ card, syllabusData, selSubject, onClose }: SyllabusModalProps) {
  const [expanded, setExpanded] = useState<string | null>(selSubject || null);

  const subjects = selSubject
    ? (syllabusData || []).filter((s) => s.subject.trim() === selSubject.trim())
    : syllabusData || [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-[#1a3a6b] to-[#2b579a] p-6 text-white flex justify-between items-start shrink-0">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <FaBook />
              <h2 className="text-xl font-black">
                {selSubject ? selSubject : "Full GATE 2026 Syllabus"}
              </h2>
            </div>
            <p className="text-blue-200 text-sm">
              {card.title} · {subjects.length} subject{subjects.length !== 1 ? "s" : ""}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-white/20 transition-colors"
          >
            <FaTimes />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {subjects.length === 0 && (
            <p className="text-center text-gray-400 py-8">No syllabus data available.</p>
          )}
          {subjects.map((s, i) => (
            <SubjectAccordion
              key={s.subject}
              index={i + 1}
              subject={s.subject}
              topics={s.topics}
              isOpen={expanded === s.subject}
              onToggle={() => setExpanded(expanded === s.subject ? null : s.subject)}
            />
          ))}
        </div>

        <div className="p-4 border-t border-[#dee2e6] shrink-0">
          <button
            onClick={onClose}
            className="w-full py-2.5 border border-[#dee2e6] text-gray-600 font-semibold rounded-xl hover:bg-gray-50 transition-colors text-sm"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

function SubjectAccordion({
  index,
  subject,
  topics,
  isOpen,
  onToggle,
}: {
  index: number;
  subject: string;
  topics: string[];
  isOpen: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="border border-[#dee2e6] rounded-xl overflow-hidden">
      <button
        onClick={onToggle}
        className="w-full flex items-center justify-between p-4 hover:bg-gray-50 text-left transition-colors"
      >
        <div className="flex items-center gap-3">
          <span className="w-7 h-7 rounded-full bg-[#2b579a] text-white text-xs font-bold flex items-center justify-center shrink-0">
            {index}
          </span>
          <span className="font-semibold text-gray-800">{subject}</span>
          <span className="text-xs text-gray-400">{topics.length} topics</span>
        </div>
        {isOpen ? (
          <FaChevronDown className="text-[#2b579a] shrink-0" />
        ) : (
          <FaChevronRight className="text-gray-400 shrink-0" />
        )}
      </button>

      {isOpen && (
        <div className="px-4 pb-4 space-y-2 border-t border-[#dee2e6] bg-gray-50">
          {topics.map((t, i) => {
            const colonIdx = t.indexOf(":");
            const name = colonIdx > -1 ? t.slice(0, colonIdx) : null;
            const detail = colonIdx > -1 ? t.slice(colonIdx + 1).trim() : t;
            return (
              <div key={i} className="flex gap-2 text-sm text-gray-700 pt-2">
                <span className="text-[#2b579a] mt-0.5 shrink-0">•</span>
                <p>
                  {name && <span className="font-semibold text-gray-800">{name}: </span>}
                  {detail}
                </p>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
