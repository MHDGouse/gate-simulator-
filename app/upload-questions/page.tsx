'use client';

import { useState, useRef, useCallback } from 'react';

type UploadStatus = 'idle' | 'parsing' | 'uploading' | 'success' | 'error';

interface UploadResult {
  message?: string;
  count?: number;
  error?: string;
}

export default function UploadQuestionsPage() {
  const [status, setStatus] = useState<UploadStatus>('idle');
  const [result, setResult] = useState<UploadResult | null>(null);
  const [fileName, setFileName] = useState<string>('');
  const [jsonPreview, setJsonPreview] = useState<string>('');
  const [questionCount, setQuestionCount] = useState<number>(0);
  const [year, setYear] = useState<string>('');
  const [shift, setShift] = useState<string>('');
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [parsedData, setParsedData] = useState<any>(null);

  // Detect if an item looks like a direct question object (DB format)
  const isQuestionObject = (item: any): boolean => {
    return typeof item === 'object' && item !== null && ('text' in item || 'questionType' in item) && !('source_paper' in item) && !('general_aptitude' in item) && !('subjects' in item);
  };

  // Normalize any input to an array of questions for flat format, or null if nested
  const normalizeToQuestions = (data: any): any[] | null => {
    // Single question object
    if (!Array.isArray(data) && isQuestionObject(data)) {
      return [data];
    }
    // Array of question objects
    if (Array.isArray(data) && data.length > 0 && isQuestionObject(data[0])) {
      return data;
    }
    // Nested format - return null to signal nested processing
    return null;
  };

  const countQuestions = (data: any): number => {
    const flat = normalizeToQuestions(data);
    if (flat) {
      return flat.filter((q: any) => q.text).length;
    }

    // Nested format: source_paper with general_aptitude / subjects
    let count = 0;
    const paper = Array.isArray(data) ? data[0] : data;
    if (paper?.general_aptitude?.questions) {
      count += paper.general_aptitude.questions.filter(
        (q: any) => q.question_text
      ).length;
    }
    if (paper?.subjects) {
      Object.values(paper.subjects).forEach((sub: any) => {
        if (sub.topics) {
          Object.values(sub.topics).forEach((topic: any) => {
            if (topic.questions) {
              count += topic.questions.filter(
                (q: any) => q.question_text
              ).length;
            }
          });
        }
      });
    }
    return count;
  };

  const processFile = useCallback((file: File) => {
    if (!file.name.endsWith('.json')) {
      setStatus('error');
      setResult({ error: 'Please upload a .json file' });
      return;
    }

    setFileName(file.name);
    setStatus('parsing');
    setResult(null);

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const text = e.target?.result as string;
        const parsed = JSON.parse(text);
        setParsedData(parsed);

        const count = countQuestions(parsed);
        setQuestionCount(count);

        const flat = normalizeToQuestions(parsed);
        // Build a short preview based on format
        if (flat) {
          // Flat / single question format
          const subjects = [...new Set(flat.map((q: any) => q.subject).filter(Boolean))] as string[];
          const types = [...new Set(flat.map((q: any) => q.questionType).filter(Boolean))] as string[];
          const preview = {
            format: flat.length === 1 ? 'Single question' : 'Question array',
            total_questions: count,
            subjects: subjects,
            question_types: types,
          };
          setJsonPreview(JSON.stringify(preview, null, 2));
        } else {
          // Nested format
          const paper = Array.isArray(parsed) ? parsed[0] : parsed;
          const subjects = paper?.subjects
            ? Object.keys(paper.subjects)
            : [];
          const preview = {
            source_paper: paper?.source_paper || 'N/A',
            general_aptitude_count:
              paper?.general_aptitude?.questions?.length || 0,
            subjects: subjects,
            total_questions: count,
          };
          setJsonPreview(JSON.stringify(preview, null, 2));
        }
        setStatus('idle');
      } catch {
        setStatus('error');
        setResult({ error: 'Invalid JSON file. Please check the format.' });
      }
    };
    reader.readAsText(file);
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
  };

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setDragActive(false);
      const file = e.dataTransfer.files?.[0];
      if (file) processFile(file);
    },
    [processFile]
  );

  const handleUpload = async () => {
    if (!parsedData) return;

    setStatus('uploading');
    setResult(null);

    try {
      const res = await fetch('/api/upload-questions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          data: parsedData,
          year: year ? parseInt(year) : undefined,
          shift: shift || undefined,
        }),
      });

      const json = await res.json();

      if (res.ok) {
        setStatus('success');
        setResult(json);
      } else {
        setStatus('error');
        setResult(json);
      }
    } catch (err: any) {
      setStatus('error');
      setResult({ error: err.message || 'Network error' });
    }
  };

  const handleReset = () => {
    setStatus('idle');
    setResult(null);
    setFileName('');
    setJsonPreview('');
    setQuestionCount(0);
    setParsedData(null);
    setYear('');
    setShift('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 50%, #0f172a 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '2rem',
        fontFamily: "'Inter', 'Segoe UI', system-ui, sans-serif",
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '640px',
          background: 'rgba(30, 41, 59, 0.7)',
          backdropFilter: 'blur(20px)',
          border: '1px solid rgba(148, 163, 184, 0.15)',
          borderRadius: '1.25rem',
          padding: '2.5rem',
          boxShadow: '0 25px 60px rgba(0,0,0,0.4)',
        }}
      >
        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <div
            style={{
              width: '56px',
              height: '56px',
              margin: '0 auto 1rem',
              borderRadius: '1rem',
              background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '1.5rem',
              boxShadow: '0 8px 24px rgba(99,102,241,0.35)',
            }}
          >
            📄
          </div>
          <h1
            style={{
              fontSize: '1.75rem',
              fontWeight: 700,
              color: '#f1f5f9',
              margin: 0,
              letterSpacing: '-0.02em',
            }}
          >
            Upload Questions
          </h1>
          <p
            style={{
              color: '#94a3b8',
              fontSize: '0.9rem',
              marginTop: '0.5rem',
            }}
          >
            Upload a classified questions JSON file to seed the database
          </p>
        </div>

        {/* Drop zone */}
        <div
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          style={{
            border: `2px dashed ${
              dragActive
                ? '#6366f1'
                : fileName
                ? '#22c55e'
                : 'rgba(148,163,184,0.3)'
            }`,
            borderRadius: '1rem',
            padding: '2.5rem 1.5rem',
            textAlign: 'center',
            cursor: 'pointer',
            transition: 'all 0.25s ease',
            background: dragActive
              ? 'rgba(99,102,241,0.08)'
              : fileName
              ? 'rgba(34,197,94,0.06)'
              : 'rgba(15,23,42,0.4)',
            marginBottom: '1.5rem',
          }}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".json"
            onChange={handleFileChange}
            style={{ display: 'none' }}
          />
          {fileName ? (
            <>
              <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>✅</div>
              <p
                style={{
                  color: '#22c55e',
                  fontWeight: 600,
                  fontSize: '1rem',
                  margin: 0,
                }}
              >
                {fileName}
              </p>
              <p
                style={{
                  color: '#94a3b8',
                  fontSize: '0.8rem',
                  marginTop: '0.35rem',
                }}
              >
                Click or drag to replace
              </p>
            </>
          ) : (
            <>
              <div style={{ fontSize: '2.5rem', marginBottom: '0.75rem', opacity: 0.7 }}>
                ☁️
              </div>
              <p
                style={{
                  color: '#cbd5e1',
                  fontWeight: 500,
                  fontSize: '1rem',
                  margin: 0,
                }}
              >
                Drop your JSON file here
              </p>
              <p
                style={{
                  color: '#64748b',
                  fontSize: '0.8rem',
                  marginTop: '0.35rem',
                }}
              >
                or click to browse
              </p>
            </>
          )}
        </div>

        {/* Preview */}
        {jsonPreview && (
          <div
            style={{
              background: 'rgba(15, 23, 42, 0.6)',
              borderRadius: '0.75rem',
              padding: '1.25rem',
              marginBottom: '1.5rem',
              border: '1px solid rgba(148,163,184,0.1)',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '0.75rem',
              }}
            >
              <span
                style={{
                  color: '#94a3b8',
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                }}
              >
                Preview
              </span>
              <span
                style={{
                  background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                  color: '#fff',
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  padding: '0.2rem 0.65rem',
                  borderRadius: '999px',
                }}
              >
                {questionCount} questions
              </span>
            </div>
            <pre
              style={{
                color: '#a5b4fc',
                fontSize: '0.78rem',
                lineHeight: 1.6,
                margin: 0,
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word',
                fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
              }}
            >
              {jsonPreview}
            </pre>
          </div>
        )}

        {/* Year & Shift inputs */}
        {parsedData && (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '1rem',
              marginBottom: '1.5rem',
            }}
          >
            <div>
              <label
                style={{
                  display: 'block',
                  color: '#94a3b8',
                  fontSize: '0.78rem',
                  fontWeight: 600,
                  marginBottom: '0.4rem',
                  textTransform: 'uppercase',
                  letterSpacing: '0.04em',
                }}
              >
                Year
              </label>
              <input
                type="number"
                placeholder="e.g. 2025"
                value={year}
                onChange={(e) => setYear(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.6rem 0.85rem',
                  borderRadius: '0.5rem',
                  border: '1px solid rgba(148,163,184,0.2)',
                  background: 'rgba(15,23,42,0.6)',
                  color: '#f1f5f9',
                  fontSize: '0.9rem',
                  outline: 'none',
                  boxSizing: 'border-box',
                  transition: 'border-color 0.2s',
                }}
                onFocus={(e) =>
                  (e.target.style.borderColor = '#6366f1')
                }
                onBlur={(e) =>
                  (e.target.style.borderColor = 'rgba(148,163,184,0.2)')
                }
              />
            </div>
            <div>
              <label
                style={{
                  display: 'block',
                  color: '#94a3b8',
                  fontSize: '0.78rem',
                  fontWeight: 600,
                  marginBottom: '0.4rem',
                  textTransform: 'uppercase',
                  letterSpacing: '0.04em',
                }}
              >
                Shift
              </label>
              <input
                type="text"
                placeholder="e.g. Shift 1"
                value={shift}
                onChange={(e) => setShift(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.6rem 0.85rem',
                  borderRadius: '0.5rem',
                  border: '1px solid rgba(148,163,184,0.2)',
                  background: 'rgba(15,23,42,0.6)',
                  color: '#f1f5f9',
                  fontSize: '0.9rem',
                  outline: 'none',
                  boxSizing: 'border-box',
                  transition: 'border-color 0.2s',
                }}
                onFocus={(e) =>
                  (e.target.style.borderColor = '#6366f1')
                }
                onBlur={(e) =>
                  (e.target.style.borderColor = 'rgba(148,163,184,0.2)')
                }
              />
            </div>
          </div>
        )}

        {/* Upload button */}
        {parsedData && status !== 'success' && (
          <button
            onClick={handleUpload}
            disabled={status === 'uploading'}
            style={{
              width: '100%',
              padding: '0.85rem',
              borderRadius: '0.75rem',
              border: 'none',
              background:
                status === 'uploading'
                  ? 'rgba(99,102,241,0.4)'
                  : 'linear-gradient(135deg, #6366f1, #8b5cf6)',
              color: '#fff',
              fontSize: '1rem',
              fontWeight: 600,
              cursor: status === 'uploading' ? 'not-allowed' : 'pointer',
              transition: 'all 0.25s ease',
              boxShadow:
                status !== 'uploading'
                  ? '0 6px 20px rgba(99,102,241,0.3)'
                  : 'none',
              letterSpacing: '0.01em',
              marginBottom: '1rem',
            }}
          >
            {status === 'uploading' ? (
              <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
                <span
                  style={{
                    display: 'inline-block',
                    width: '18px',
                    height: '18px',
                    border: '2px solid rgba(255,255,255,0.3)',
                    borderTopColor: '#fff',
                    borderRadius: '50%',
                    animation: 'spin 0.7s linear infinite',
                  }}
                />
                Uploading…
              </span>
            ) : (
              `Upload ${questionCount} Questions to DB`
            )}
          </button>
        )}

        {/* Result messages */}
        {status === 'success' && result && (
          <div
            style={{
              background: 'rgba(34,197,94,0.1)',
              border: '1px solid rgba(34,197,94,0.3)',
              borderRadius: '0.75rem',
              padding: '1.25rem',
              marginBottom: '1rem',
              textAlign: 'center',
            }}
          >
            <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>🎉</div>
            <p style={{ color: '#22c55e', fontWeight: 600, margin: 0, fontSize: '1.05rem' }}>
              {result.message}
            </p>
            <p style={{ color: '#86efac', fontSize: '0.85rem', marginTop: '0.35rem' }}>
              {result.count} questions inserted into the database
            </p>
          </div>
        )}

        {status === 'error' && result && (
          <div
            style={{
              background: 'rgba(239,68,68,0.1)',
              border: '1px solid rgba(239,68,68,0.3)',
              borderRadius: '0.75rem',
              padding: '1.25rem',
              marginBottom: '1rem',
              textAlign: 'center',
            }}
          >
            <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>❌</div>
            <p style={{ color: '#ef4444', fontWeight: 600, margin: 0, fontSize: '0.95rem' }}>
              {result.error}
            </p>
          </div>
        )}

        {/* Reset */}
        {(status === 'success' || status === 'error') && (
          <button
            onClick={handleReset}
            style={{
              width: '100%',
              padding: '0.75rem',
              borderRadius: '0.75rem',
              border: '1px solid rgba(148,163,184,0.2)',
              background: 'transparent',
              color: '#94a3b8',
              fontSize: '0.9rem',
              fontWeight: 500,
              cursor: 'pointer',
              transition: 'all 0.2s ease',
            }}
          >
            Upload Another File
          </button>
        )}
      </div>

      {/* Spinner animation */}
      <style>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
