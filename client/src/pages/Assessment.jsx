import { useEffect, useState } from 'react';
import {
  Sparkles,
  CheckCircle2,
  ArrowLeft,
  ArrowRight,
  RotateCcw,
  Trophy,
  Clock,
  Layers3,
  History,
  AlertCircle,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import api from '../services/api';

const CAPABILITY_LABELS = [
  'Communication',
  'Leadership',
  'Problem Solving',
  'Teamwork',
  'Decision Making',
  'Adaptability',
  'Analytical Thinking',
  'Accountability',
];

export default function Assessment() {
  const [phase, setPhase] = useState('intro'); // 'intro' | 'generating' | 'active' | 'submitting' | 'result'
  const [assessment, setAssessment] = useState(null);
  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const [history, setHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [historyError, setHistoryError] = useState('');
  const [showHistory, setShowHistory] = useState(false);
  const [showBreakdown, setShowBreakdown] = useState(false);

  async function loadHistory() {
    setHistoryLoading(true);
    setHistoryError('');
    try {
      const { data } = await api.get('/assessment/history');
      setHistory(data.history || []);
    } catch (err) {
      setHistoryError(
        err.response?.data?.message || 'Unable to load assessment history from MongoDB.'
      );
    } finally {
      setHistoryLoading(false);
    }
  }

  useEffect(() => {
    loadHistory();
  }, []);

  async function startAssessment() {
    setError('');
    setResult(null);
    setAnswers({});
    setCurrent(0);
    setShowBreakdown(false);
    setPhase('generating');

    try {
      const { data } = await api.post('/assessment/generate');
      setAssessment(data.assessment);
      setPhase('active');
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Unable to generate AI assessment questions. Please check Groq API configuration and try again.'
      );
      setPhase('intro');
    }
  }

  function selectAnswer(questionId, optionIndex) {
    setAnswers((prev) => ({
      ...prev,
      [questionId]: optionIndex,
    }));
  }

  async function submitAssessment() {
    if (!assessment) return;
    const questions = assessment.questions || [];
    const answeredCount = questions.filter((q) => answers[q._id] !== undefined).length;
    if (answeredCount !== questions.length) {
      setError('Please answer all questions before submitting.');
      return;
    }

    setError('');
    setPhase('submitting');
    try {
      const { data } = await api.post('/assessment/submit', {
        assessmentId: assessment._id,
        answers,
      });
      setResult(data.result);
      setPhase('result');
      await loadHistory();
    } catch (err) {
      setError(
        err.response?.data?.message || 'Unable to submit assessment. Please try again.'
      );
      setPhase('active');
    }
  }

  if (phase === 'generating' || phase === 'submitting') {
    return (
      <div className="min-h-full bg-slate-50 flex items-center justify-center p-6">
        <div className="bg-white max-w-md w-full rounded-3xl border border-slate-200 shadow-sm p-9 text-center">
          <div className="w-14 h-14 bg-violet-100 text-violet-600 rounded-2xl flex items-center justify-center mx-auto mb-5">
            <Sparkles size={26} className="animate-pulse" />
          </div>
          <div className="loader" />
          <h2 className="text-xl font-bold text-slate-900 mt-4">
            {phase === 'generating'
              ? 'AI is preparing your assessment...'
              : 'Evaluating your responses...'}
          </h2>
          <p className="text-sm text-slate-500 mt-2 leading-relaxed">
            {phase === 'generating'
              ? 'Generating 20 original workplace scenario questions tailored to your profile across all 8 core capabilities.'
              : 'Scoring your responses securely on the server and updating your capability record.'}
          </p>
        </div>
      </div>
    );
  }

  if (phase === 'active' && assessment?.questions?.length) {
    const questions = assessment.questions;
    const q = questions[current];
    const answeredCount = questions.filter((item) => answers[item._id] !== undefined).length;
    const progressPct = Math.round(((current + 1) / questions.length) * 100);

    return (
      <div className="min-h-full bg-slate-50 p-5 md:p-10">
        <div className="max-w-3xl mx-auto">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="text-violet-600 text-xs font-bold tracking-wider">
                AI WORKPLACE SCENARIO ASSESSMENT
              </span>
              <h1 className="text-2xl md:text-3xl font-bold text-slate-900 mt-1">
                Universal Capability Assessment
              </h1>
            </div>
            <span className="text-xs font-semibold px-3 py-1.5 rounded-full bg-white border border-slate-200 text-slate-600">
              {answeredCount} of {questions.length} answered
            </span>
          </div>

          {/* Progress */}
          <div className="mb-7">
            <div className="flex justify-between text-sm mb-2">
              <span className="font-medium text-slate-700">
                Question {current + 1} of {questions.length}
              </span>
              <span className="text-violet-600 font-semibold">{progressPct}%</span>
            </div>
            <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-violet-600 rounded-full transition-all"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          {/* Question Card */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 md:p-9">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-block px-3.5 py-1.5 bg-violet-50 text-violet-700 rounded-full text-xs font-semibold">
                {q.category}
              </span>
              <span className="inline-block px-3 py-1.5 bg-slate-100 text-slate-600 rounded-full text-xs font-medium capitalize">
                {q.difficulty}
              </span>
            </div>

            <h2 className="text-lg md:text-xl font-bold text-slate-900 mt-5 leading-relaxed">
              {q.question}
            </h2>

            <div className="space-y-3 mt-7">
              {q.options.map((option, index) => {
                const selected = answers[q._id] === index;
                return (
                  <button
                    key={index}
                    type="button"
                    onClick={() => selectAnswer(q._id, index)}
                    className={`w-full flex items-center gap-4 text-left p-4 rounded-xl border transition-all ${
                      selected
                        ? 'border-violet-500 bg-violet-50 text-violet-900'
                        : 'border-slate-200 hover:border-violet-300 hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <span
                      className={`w-8 h-8 shrink-0 rounded-full flex items-center justify-center text-sm font-semibold ${
                        selected
                          ? 'bg-violet-600 text-white'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {String.fromCharCode(65 + index)}
                    </span>
                    <span className="text-sm md:text-base">{option}</span>
                    {selected && (
                      <CheckCircle2 className="ml-auto text-violet-600 shrink-0" size={20} />
                    )}
                  </button>
                );
              })}
            </div>

            {error && (
              <p className="mt-4 text-sm text-red-600 bg-red-50 rounded-xl p-3">{error}</p>
            )}

            {/* Navigation */}
            <div className="flex justify-between items-center mt-8 pt-6 border-t border-slate-100">
              <button
                type="button"
                disabled={current === 0}
                onClick={() => setCurrent((prev) => prev - 1)}
                className="flex items-center gap-2 px-5 py-3 rounded-xl text-slate-600 hover:bg-slate-100 disabled:opacity-30"
              >
                <ArrowLeft size={17} />
                Previous
              </button>

              {current === questions.length - 1 ? (
                <button
                  type="button"
                  onClick={submitAssessment}
                  disabled={answeredCount !== questions.length}
                  className="flex items-center gap-2 px-6 py-3 rounded-xl bg-violet-600 hover:bg-violet-700 text-white font-semibold disabled:opacity-40"
                >
                  Submit Assessment
                  <CheckCircle2 size={17} />
                </button>
              ) : (
                <button
                  type="button"
                  disabled={answers[q._id] === undefined}
                  onClick={() => setCurrent((prev) => prev + 1)}
                  className="flex items-center gap-2 px-6 py-3 rounded-xl bg-violet-600 hover:bg-violet-700 text-white font-semibold disabled:opacity-40"
                >
                  Next
                  <ArrowRight size={17} />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (phase === 'result' && result) {
    const categoryList = CAPABILITY_LABELS.map((cat) => ({
      name: cat,
      ...(result.categoryScores?.[cat] || { correct: 0, total: 0, percentage: 0 }),
    }));

    return (
      <div className="min-h-full bg-slate-50 p-5 md:p-10">
        <div className="max-w-3xl mx-auto space-y-6">
          <div className="bg-white rounded-3xl border border-slate-200 p-7 md:p-9 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 bg-violet-100 text-violet-600 rounded-2xl flex items-center justify-center shrink-0">
                  <Trophy size={28} />
                </div>
                <div>
                  <span className="text-xs font-bold tracking-wider text-violet-600">
                    ASSESSMENT RESULT
                  </span>
                  <h1 className="text-2xl md:text-3xl font-bold text-slate-900">
                    Universal Capability Assessment
                  </h1>
                  <p className="text-xs text-slate-500 mt-1">
                    Completed on {new Date(result.completedAt).toLocaleString()}
                  </p>
                </div>
              </div>
              <div className="text-left md:text-right">
                <p className="text-5xl font-extrabold text-violet-600">
                  {result.percentage}%
                </p>
                <p className="text-sm text-slate-500 mt-1">
                  {result.correctAnswers} of {result.totalQuestions} best responses
                </p>
              </div>
            </div>

            {result.summary && (
              <div className="mt-6 p-4 rounded-2xl bg-violet-50/70 border border-violet-100 text-sm text-slate-700 leading-relaxed">
                {result.summary}
              </div>
            )}

            <div className="mt-7">
              <h2 className="text-base font-bold text-slate-900 mb-4">
                Category-wise performance
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {categoryList.map((c) => (
                  <div
                    key={c.name}
                    className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50"
                  >
                    <div className="flex justify-between items-center text-sm mb-2">
                      <span className="font-semibold text-slate-700">{c.name}</span>
                      <span className="font-bold text-violet-700">
                        {c.total > 0 ? `${c.percentage}% (${c.correct}/${c.total})` : '—'}
                      </span>
                    </div>
                    <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-violet-600 rounded-full"
                        style={{ width: `${c.total > 0 ? c.percentage : 0}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-7 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={startAssessment}
                className="flex items-center gap-2 px-5 py-3 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-sm font-semibold"
              >
                <RotateCcw size={16} />
                Take New Assessment
              </button>
              <button
                type="button"
                onClick={() => {
                  setPhase('intro');
                  setShowHistory(true);
                }}
                className="flex items-center gap-2 px-5 py-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-semibold"
              >
                <History size={16} />
                View Assessment History
              </button>
              {result.breakdown?.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowBreakdown((v) => !v)}
                  className="ml-auto flex items-center gap-1.5 px-4 py-3 rounded-xl text-violet-700 hover:bg-violet-50 text-sm font-semibold"
                >
                  {showBreakdown ? 'Hide question review' : 'Review answers'}
                  {showBreakdown ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                </button>
              )}
            </div>
          </div>

          {showBreakdown && result.breakdown?.length > 0 && (
            <div className="bg-white rounded-3xl border border-slate-200 p-6 md:p-8 shadow-sm space-y-4">
              <h3 className="text-base font-bold text-slate-900">Scenario review</h3>
              {result.breakdown.map((item, idx) => (
                <div
                  key={item.questionId || idx}
                  className="p-4 rounded-2xl border border-slate-200 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-violet-700 bg-violet-50 px-2.5 py-1 rounded-full">
                      Q{idx + 1} · {item.category}
                    </span>
                    <span
                      className={`text-xs font-bold ${
                        item.isCorrect ? 'text-emerald-600' : 'text-rose-600'
                      }`}
                    >
                      {item.isCorrect ? 'Best choice selected' : 'Alternative selected'}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-slate-800">{item.question}</p>
                  <p className="text-xs text-slate-600">
                    <strong>Your answer:</strong>{' '}
                    {item.options?.[item.selectedOption] || '—'}
                  </p>
                  {!item.isCorrect && (
                    <p className="text-xs text-emerald-700">
                      <strong>Recommended response:</strong>{' '}
                      {item.options?.[item.correctAnswer] || '—'}
                    </p>
                  )}
                  {item.explanation && (
                    <p className="text-xs text-slate-500">{item.explanation}</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  // STEP 1: Intro + Assessment History
  return (
    <div className="min-h-full bg-slate-50 p-5 md:p-10">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="text-violet-600 text-xs font-bold tracking-wider">
              AI-POWERED CAPABILITY EVALUATION
            </span>
            <h1 className="text-3xl font-bold text-slate-900 mt-1">
              Universal Capability Assessment
            </h1>
          </div>
          <div className="inline-flex rounded-xl bg-white border border-slate-200 p-1">
            <button
              type="button"
              onClick={() => setShowHistory(false)}
              className={`px-4 py-2 rounded-lg text-xs font-semibold transition ${
                !showHistory
                  ? 'bg-violet-600 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Start Assessment
            </button>
            <button
              type="button"
              onClick={() => setShowHistory(true)}
              className={`px-4 py-2 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 ${
                showHistory
                  ? 'bg-violet-600 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <History size={14} />
              History ({history.length})
            </button>
          </div>
        </div>

        {!showHistory ? (
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-7 md:p-9">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-2xl bg-violet-100 text-violet-600 flex items-center justify-center shrink-0">
                <Sparkles size={24} />
              </div>
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  Dynamic workplace scenario evaluation
                </h2>
                <p className="text-sm text-slate-500 mt-2 leading-relaxed">
                  Each assessment is dynamically generated using Groq AI and tailored to
                  your designation, department, experience, and skills. This measures your
                  practical decision-making on simulated workplace scenarios (it is not a
                  scientifically validated personality test).
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-7">
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                  <Layers3 size={15} className="text-violet-600" />
                  Questions
                </div>
                <p className="text-lg font-bold text-slate-900 mt-1">20 fresh scenarios</p>
              </div>
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                  <Clock size={15} className="text-violet-600" />
                  Estimated time
                </div>
                <p className="text-lg font-bold text-slate-900 mt-1">15–20 minutes</p>
              </div>
            </div>

            <div className="mt-7">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
                8 Core Capabilities Evaluated
              </p>
              <div className="flex flex-wrap gap-2">
                {CAPABILITY_LABELS.map((cap) => (
                  <span
                    key={cap}
                    className="px-3.5 py-1.5 rounded-full bg-violet-50 text-violet-700 text-xs font-semibold"
                  >
                    {cap}
                  </span>
                ))}
              </div>
            </div>

            {error && (
              <div className="mt-6 flex items-start gap-2.5 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
                <AlertCircle size={18} className="shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">Unable to start assessment</p>
                  <p className="text-xs mt-1">{error}</p>
                </div>
              </div>
            )}

            <div className="mt-8 pt-6 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4">
              <p className="text-xs text-slate-400">
                Results and category scores are saved securely in MongoDB.
              </p>
              <button
                type="button"
                onClick={startAssessment}
                className="flex items-center gap-2 px-6 py-3.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-sm font-semibold shadow-md shadow-violet-200"
              >
                Start Assessment
                <ArrowRight size={17} />
              </button>
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 md:p-8">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Assessment history</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Previous AI capability assessment attempts stored in MongoDB
                </p>
              </div>
            </div>

            {historyError && (
              <p className="text-sm text-rose-600 bg-rose-50 p-3 rounded-xl mb-4">
                {historyError}
              </p>
            )}

            {historyLoading ? (
              <div className="py-10 text-center text-sm text-slate-500">
                <div className="loader" />
                <p>Loading assessment history...</p>
              </div>
            ) : history.length === 0 ? (
              <div className="py-10 text-center border border-dashed border-slate-200 rounded-2xl">
                <p className="text-sm font-semibold text-slate-700">
                  No assessment attempts yet
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Start an AI assessment to record your first capability breakdown.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {history.map((item) => (
                  <article
                    key={item._id}
                    className="p-5 rounded-2xl border border-slate-200 bg-slate-50/50 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-bold text-slate-900">
                          {new Date(item.completedAt).toLocaleString()}
                        </p>
                        <p className="text-xs text-slate-500">
                          {item.correctAnswers} of {item.totalQuestions} questions ·{' '}
                          {item.totalQuestions} attempted
                        </p>
                      </div>
                      <span className="px-3.5 py-1.5 rounded-full bg-violet-100 text-violet-700 text-sm font-extrabold">
                        {item.percentage}%
                      </span>
                    </div>

                    {item.summary && (
                      <p className="text-xs text-slate-600 leading-relaxed">{item.summary}</p>
                    )}

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                      {CAPABILITY_LABELS.map((cat) => {
                        const stats = item.categoryScores?.[cat];
                        return (
                          <div
                            key={cat}
                            className="px-3 py-2 rounded-xl bg-white border border-slate-200 flex items-center justify-between text-xs"
                          >
                            <span className="text-slate-600 truncate mr-2">{cat}</span>
                            <strong className="text-violet-700">
                              {stats && stats.total > 0 ? `${stats.percentage}%` : '—'}
                            </strong>
                          </div>
                        );
                      })}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
