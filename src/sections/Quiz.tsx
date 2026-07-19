import { useState } from 'react';
import { CheckCircle2, XCircle, RefreshCw, RotateCcw, HelpCircle } from 'lucide-react';
import SectionHeader from '@/components/SectionHeader';
import { toast } from 'sonner';

interface Question {
  id: number;
  question: string;
  options: string[];
  correctIndex: number;
}

const sampleQuestions: Question[] = [
  {
    id: 1,
    question: 'What accuracy did the proposed neural architecture achieve on standard benchmark datasets?',
    options: ['87.5%', '94.3%', '91.2%', '96.8%'],
    correctIndex: 1,
  },
  {
    id: 2,
    question: 'By what percentage was training computational time reduced using the novel optimization technique?',
    options: ['25%', '30%', '40%', '50%'],
    correctIndex: 2,
  },
  {
    id: 3,
    question: 'Which sets of application domains did the model demonstrate strong generalization across?',
    options: ['Healthcare only', 'Finance only', 'Healthcare, Finance, and NLP', 'Computer Vision and Robotics'],
    correctIndex: 2,
  },
  {
    id: 4,
    question: 'According to the policy document, what is the maximum number of remote work days allowed per week?',
    options: ['2 days', '3 days', '4 days', 'Unlimited with supervisor approval'],
    correctIndex: 1,
  },
  {
    id: 5,
    question: 'According to the AI usage guidelines, which restriction applies to productivity tools?',
    options: ['No usage restrictions apply', 'Cannot use any AI utilities', 'Permitted for general productivity but not for confidential data inputs', 'Only managers can employ AI utilities'],
    correctIndex: 2,
  },
];

export default function Quiz() {
  const [currentQIndex, setCurrentQIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [score, setScore] = useState(0);
  const [completed, setCompleted] = useState(false);
  const [, setAnswers] = useState<{ qId: number; correct: boolean }[]>([]);
  const [numQuestions, setNumQuestions] = useState(5);

  const questions = sampleQuestions.slice(0, numQuestions);
  const currentQ = questions[currentQIndex];
  const progress = ((currentQIndex + (submitted ? 1 : 0)) / questions.length) * 100;

  const handleSubmit = () => {
    if (selectedOption === null) return;
    const isCorrect = selectedOption === currentQ.correctIndex;
    if (isCorrect) {
      setScore((s) => s + 1);
      toast.success('Correct answer! Good recall.');
    } else {
      toast.error('Incorrect. Review textbook references.');
    }
    setAnswers((prev) => [...prev, { qId: currentQ.id, correct: isCorrect }]);
    setSubmitted(true);
  };

  const handleNext = () => {
    if (currentQIndex < questions.length - 1) {
      setCurrentQIndex((i) => i + 1);
      setSelectedOption(null);
      setSubmitted(false);
    } else {
      setCompleted(true);
      toast.info('Revision session completed! Score updated in Progress.');
    }
  };

  const handleRestart = () => {
    setCurrentQIndex(0);
    setSelectedOption(null);
    setSubmitted(false);
    setScore(0);
    setCompleted(false);
    setAnswers([]);
    toast('New revision quiz sheet compiled.');
  };

  if (completed) {
    const percentage = Math.round((score / questions.length) * 100);
    return (
      <section id="smart-revision" className="bg-[#1A1D21] py-20 px-6 scroll-mt-14">
        <div className="max-w-[600px] mx-auto">
          <SectionHeader label="Smart Revision" title="Evaluate Your Concept Recall" />

          <div className="bg-[#2C3035] border border-white/[0.06] rounded-2xl p-10 text-center shadow-2xl">
            <div className="text-[48px] font-bold text-[#E8E4E0] mb-2 font-mono">
              {score} / {questions.length}
            </div>
            <div className="text-2xl font-semibold text-[#5C7E6C] mb-4">
              {percentage}% Mastery Score
            </div>
            <p className="text-sm text-[#8A8580] mb-8 leading-relaxed">
              {percentage >= 80
                ? 'Excellent understanding! You have a solid grasp of this textbook content.'
                : percentage >= 60
                ? 'Good effort! Review the citations in your Library list and test again.'
                : 'Further study recommended. Query the AI Assistant to understand weak concepts.'}
            </p>

            <div className="flex flex-wrap justify-center gap-3">
              <button
                onClick={handleRestart}
                className="flex items-center gap-2 bg-[#5C7E6C] hover:bg-[#6B8F7B] text-white font-medium text-sm px-6 py-2.5 rounded-full transition-all duration-300 shadow-md shadow-[#5C7E6C]/10 outline-none focus-visible:ring-2 focus-visible:ring-[#5C7E6C]"
              >
                <RotateCcw size={16} />
                Generate New Revision Test
              </button>
              <button
                onClick={() => {
                  setCompleted(false);
                  setCurrentQIndex(0);
                  setSelectedOption(null);
                  setSubmitted(false);
                }}
                className="flex items-center gap-2 border border-white/[0.12] text-[#8A8580] hover:text-[#E8E4E0] hover:bg-white/[0.04] font-medium text-sm px-6 py-2.5 rounded-full transition-all duration-300 outline-none focus-visible:ring-2 focus-visible:ring-[#5C7E6C]"
              >
                <RefreshCw size={16} />
                Review Exam Answers
              </button>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section id="smart-revision" className="bg-[#1A1D21] py-20 px-6 scroll-mt-14">
      <div className="max-w-[600px] mx-auto">
        <SectionHeader label="Smart Revision" title="Evaluate Your Concept Recall" />

        <div className="bg-[#2C3035] border border-white/[0.06] rounded-2xl p-8 shadow-xl">
          {/* Controls */}
          <div className="flex flex-wrap items-center gap-4 mb-8 pb-4 border-b border-white/[0.04]">
            <div className="flex items-center gap-2">
              <span className="text-xs text-[#8A8580] font-mono uppercase tracking-wider">Number of Questions:</span>
              <select
                value={numQuestions}
                onChange={(e) => {
                  setNumQuestions(Number(e.target.value));
                  handleRestart();
                }}
                className="bg-[#1A1D21] border border-white/[0.08] rounded-lg px-3 py-1.5 text-sm text-[#E8E4E0] outline-none focus:border-[#5C7E6C]/60"
              >
                {[3, 5, 10].map((n) => (
                  <option key={n} value={n} className="bg-[#2C3035]">
                    {n}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Progress */}
          <div className="mb-6">
            <div className="flex justify-between text-xs text-[#8A8580] mb-2 font-mono">
              <span>
                Question {currentQIndex + 1} of {questions.length}
              </span>
              <span>{Math.round(progress)}% complete</span>
            </div>
            <div className="h-1.5 bg-white/[0.06] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#5C7E6C] rounded-full transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>

          {/* Question */}
          <div className="mb-6">
            <div className="flex items-center gap-2 mb-2">
              <HelpCircle size={16} className="text-[#5C7E6C]" />
              <span className="text-sm font-bold text-[#5C7E6C] font-mono">
                Q{currentQ.id}
              </span>
            </div>
            <h3 className="text-base font-semibold text-[#E8E4E0] leading-relaxed">
              {currentQ.question}
            </h3>
          </div>

          {/* Options */}
          <div className="space-y-2.5 mb-8">
            {currentQ.options.map((option, idx) => {
              let borderClass = 'border-white/[0.06] bg-white/[0.02] text-[#8A8580]';
              if (submitted) {
                if (idx === currentQ.correctIndex) {
                  borderClass = 'border-[#5C7E6C] bg-[rgba(92,126,108,0.12)] text-[#E8E4E0] font-medium';
                } else if (idx === selectedOption) {
                  borderClass = 'border-[#B85C5C] bg-[rgba(184,92,92,0.12)] text-[#E8E4E0]';
                }
              } else if (idx === selectedOption) {
                borderClass = 'border-[#5C7E6C] bg-[rgba(92,126,108,0.08)] text-[#E8E4E0]';
              }

              return (
                <button
                  key={idx}
                  onClick={() => !submitted && setSelectedOption(idx)}
                  disabled={submitted}
                  className={`w-full text-left border rounded-xl px-4 py-3.5 flex items-center justify-between transition-all duration-200 outline-none focus-visible:ring-2 focus-visible:ring-[#5C7E6C]/50 ${borderClass} ${
                    !submitted ? 'hover:border-[rgba(92,126,108,0.35)] hover:text-[#E8E4E0]' : ''
                  }`}
                >
                  <span className="text-sm">{option}</span>
                  {submitted && idx === currentQ.correctIndex && (
                    <CheckCircle2 size={18} className="text-[#5C7E6C] flex-shrink-0 ml-2" />
                  )}
                  {submitted && idx === selectedOption && idx !== currentQ.correctIndex && (
                    <XCircle size={18} className="text-[#B85C5C] flex-shrink-0 ml-2" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Actions */}
          <div className="flex justify-end pt-2">
            {!submitted ? (
              <button
                onClick={handleSubmit}
                disabled={selectedOption === null}
                className="bg-[#5C7E6C] hover:bg-[#6B8F7B] disabled:opacity-30 text-white font-medium text-sm px-7 py-2.5 rounded-full transition-all duration-300 shadow-md outline-none focus-visible:ring-2 focus-visible:ring-[#5C7E6C]"
              >
                Submit Answer
              </button>
            ) : (
              <button
                onClick={handleNext}
                className="bg-[#5C7E6C] hover:bg-[#6B8F7B] text-white font-medium text-sm px-7 py-2.5 rounded-full transition-all duration-300 shadow-md outline-none focus-visible:ring-2 focus-visible:ring-[#5C7E6C]"
              >
                {currentQIndex < questions.length - 1 ? 'Next Question' : 'See Results'}
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}