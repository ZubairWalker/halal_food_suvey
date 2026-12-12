import React, { useEffect } from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, ArrowRight, Check, Loader2 } from 'lucide-react';
import { SurveyQuestion } from '../types/survey.ts';
import { sounds } from '../utils/audio.ts';

interface QuestionCardProps {
  question: SurveyQuestion;
  currentStep: number;
  totalSteps: number;
  selectedOption?: string;
  onSelectOption: (option: string) => void;
  onNext: () => void;
  onBack: () => void;
  isSubmitting?: boolean;
  submitError?: string | null;
}

const SHORTCUT_KEYS = ['A', 'B', 'C', 'D'];
const NUMBER_KEYS = ['1', '2', '3', '4'];

export const QuestionCard: React.FC<QuestionCardProps> = ({
  question,
  currentStep,
  totalSteps,
  selectedOption,
  onSelectOption,
  onNext,
  onBack,
  isSubmitting = false,
  submitError = null,
}) => {
  const isLastQuestion = currentStep === totalSteps;
  const hasSelection = Boolean(selectedOption);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement).tagName)) {
        return;
      }

      const key = e.key.toUpperCase();
      const letterIndex = SHORTCUT_KEYS.indexOf(key);
      if (letterIndex !== -1 && question.options[letterIndex]) {
        e.preventDefault();
        sounds.playSelect();
        onSelectOption(question.options[letterIndex]);
        return;
      }

      const numberIndex = NUMBER_KEYS.indexOf(e.key);
      if (numberIndex !== -1 && question.options[numberIndex]) {
        e.preventDefault();
        sounds.playSelect();
        onSelectOption(question.options[numberIndex]);
        return;
      }

      if (e.key === 'Enter' && hasSelection && !isSubmitting) {
        e.preventDefault();
        sounds.playNext();
        onNext();
        return;
      }

      if (e.key === 'ArrowLeft' && currentStep > 1 && !isSubmitting) {
        e.preventDefault();
        sounds.playBack();
        onBack();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [question, hasSelection, isSubmitting, currentStep, onSelectOption, onNext, onBack]);

  const progressPercent = Math.round((currentStep / totalSteps) * 100);

  return (
    <div className="w-full">
      {/* Elevated White Card */}
      <div className="bg-white dark:bg-slate-900 border border-[#EAEAEA] dark:border-slate-800 rounded-2xl p-8 sm:p-10 shadow-[0_8px_30px_rgba(0,0,0,0.04)] dark:shadow-none transition-colors">
        {/* Razor-thin 3px progress bar & Minimal Step Counter */}
        <div className="mb-8">
          <div className="flex items-center justify-between text-xs text-[#6B7280] dark:text-slate-400 font-medium mb-3">
            {currentStep > 1 ? (
              <button
                type="button"
                onClick={() => {
                  sounds.playBack();
                  onBack();
                }}
                disabled={isSubmitting}
                className="inline-flex items-center gap-1 hover:text-[#111827] dark:hover:text-white transition-colors cursor-pointer -ml-1 py-0.5 px-1 rounded"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back</span>
              </button>
            ) : (
              <span>Question</span>
            )}

            <span className="font-mono text-xs tabular-nums text-[#6B7280] dark:text-slate-400">
              {currentStep} / {totalSteps}
            </span>
          </div>

          {/* Razor-thin 3px progress bar */}
          <div className="w-full h-[3px] bg-gray-100 dark:bg-slate-800 rounded-full overflow-hidden">
            <motion.div
              className="h-full bg-[#059669] rounded-full"
              initial={{ width: `${((currentStep - 1) / totalSteps) * 100}%` }}
              animate={{ width: `${progressPercent}%` }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            />
          </div>
        </div>

        {/* Clear, left-aligned question title in deep charcoal */}
        <div className="mb-6">
          <h2 className="text-xl font-semibold tracking-tight text-[#111827] dark:text-slate-50 leading-snug">
            {question.title}
          </h2>
        </div>

        {/* 4 Clean Full-Width Option Rows */}
        <div className="space-y-3 mb-8">
          {question.options.map((option, idx) => {
            const isSelected = selectedOption === option;
            const shortcutLetter = SHORTCUT_KEYS[idx] || `${idx + 1}`;

            return (
              <motion.button
                key={option}
                type="button"
                onClick={() => {
                  sounds.playSelect();
                  onSelectOption(option);
                }}
                disabled={isSubmitting}
                whileTap={{ scale: 0.99 }}
                className={`w-full text-left py-3.5 px-4 rounded-xl border flex items-center justify-between gap-3.5 transition-all duration-150 cursor-pointer ${
                  isSelected
                    ? 'border-[#059669] bg-[#F0FDF4] dark:bg-emerald-950/30 ring-1 ring-[#059669]'
                    : 'border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 hover:border-gray-300 dark:hover:border-slate-600'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  {/* Left Keycap Hint (24x24px subtle gray square) */}
                  <span
                    className={`w-6 h-6 shrink-0 rounded text-xs font-mono font-medium flex items-center justify-center transition-colors ${
                      isSelected
                        ? 'bg-[#059669] text-white'
                        : 'bg-gray-100 dark:bg-slate-700 text-gray-500 dark:text-slate-400'
                    }`}
                  >
                    {shortcutLetter}
                  </span>

                  {/* Crisp Option Label */}
                  <span
                    className={`text-[15px] leading-relaxed ${
                      isSelected
                        ? 'text-gray-900 dark:text-white font-medium'
                        : 'text-gray-800 dark:text-slate-200'
                    }`}
                  >
                    {option}
                  </span>
                </div>

                {/* Right Circular Radio Ring */}
                <div
                  className={`w-5 h-5 shrink-0 rounded-full border flex items-center justify-center transition-colors ${
                    isSelected
                      ? 'border-[#059669] bg-[#059669] text-white'
                      : 'border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-800'
                  }`}
                >
                  {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                </div>
              </motion.button>
            );
          })}
        </div>

        {/* Bottom Full-Width Primary Action Button */}
        <div>
          {submitError && (
            <div
              role="alert"
              className="mb-3 px-3.5 py-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 font-medium"
            >
              {submitError}
            </div>
          )}

          <motion.button
            type="button"
            onClick={() => {
              sounds.playNext();
              onNext();
            }}
            disabled={!hasSelection || isSubmitting}
            whileTap={hasSelection && !isSubmitting ? { scale: 0.99 } : {}}
            className={`h-12 w-full rounded-xl text-sm font-medium flex items-center justify-center gap-2 transition-all ${
              hasSelection && !isSubmitting
                ? 'bg-[#059669] text-white hover:bg-[#047857] shadow-sm cursor-pointer'
                : 'bg-gray-100 dark:bg-slate-800 text-gray-400 dark:text-slate-500 opacity-40 cursor-not-allowed'
            }`}
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-white" />
                <span>Recording Response...</span>
              </>
            ) : isLastQuestion ? (
              <>
                <span>Submit Survey</span>
                <Check className="w-4 h-4" />
              </>
            ) : (
              <>
                <span>Next Question</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </motion.button>

          <div className="mt-4 text-center text-xs text-gray-400 dark:text-slate-500">
            Press <kbd className="px-1.5 py-0.5 rounded border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 font-mono text-[11px] text-gray-600 dark:text-slate-400">A-D</kbd> or <kbd className="px-1.5 py-0.5 rounded border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 font-mono text-[11px] text-gray-600 dark:text-slate-400">Enter ↵</kbd>
          </div>
        </div>
      </div>
    </div>
  );
};
