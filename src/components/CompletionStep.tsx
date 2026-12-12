import React, { useEffect } from 'react';
import { motion } from 'motion/react';
import { Check, BarChart2 } from 'lucide-react';
import { SurveyAnswers, SURVEY_QUESTIONS } from '../types/survey.ts';
import { fireCelebrationConfetti } from '../utils/confetti.ts';
import { sounds } from '../utils/audio.ts';

interface CompletionStepProps {
  participantName: string;
  answers: SurveyAnswers;
  onViewPresenter: () => void;
  isAdmin: boolean;
}

export const CompletionStep: React.FC<CompletionStepProps> = ({
  participantName,
  answers,
  onViewPresenter,
  isAdmin,
}) => {
  useEffect(() => {
    sounds.playCelebration();
    fireCelebrationConfetti();
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: -16 }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
      className="w-full"
    >
      <div className="bg-white dark:bg-slate-900 border border-[#EAEAEA] dark:border-slate-800 rounded-2xl p-8 sm:p-10 shadow-[0_8px_30px_rgba(0,0,0,0.04)] dark:shadow-none transition-colors">
        {/* Minimal Checkmark */}
        <div className="text-center max-w-md mx-auto mb-8">
          <div className="w-12 h-12 rounded-full bg-[#F0FDF4] dark:bg-emerald-950/60 text-[#059669] dark:text-emerald-400 mx-auto flex items-center justify-center mb-4">
            <Check className="w-6 h-6 stroke-[2.5]" />
          </div>

          <h1 className="text-2xl font-semibold tracking-tight text-[#111827] dark:text-slate-50 mb-2">
            Thank you, {participantName}
          </h1>
          <p className="text-sm text-[#6B7280] dark:text-slate-400 leading-relaxed">
            Your responses have been recorded and aggregated into the live audience dataset.
          </p>
        </div>

        {/* Quiet Summary Review */}
        <div className="bg-[#FAFAFA] dark:bg-slate-800/50 border border-[#EAEAEA] dark:border-slate-700/60 rounded-xl p-4 sm:p-5 mb-8 text-left space-y-3">
          <div className="text-xs font-medium text-gray-500 dark:text-slate-400">
            Submission Summary
          </div>
          {SURVEY_QUESTIONS.map((q) => (
            <div key={q.id} className="text-xs space-y-0.5 pb-2 border-b border-gray-100 dark:border-slate-700/50 last:border-0 last:pb-0">
              <div className="text-gray-400 dark:text-slate-500 font-medium line-clamp-1">
                {q.title}
              </div>
              <div className="font-medium text-[#111827] dark:text-slate-200">
                {answers[q.key] || '—'}
              </div>
            </div>
          ))}
        </div>

        {/* Exit note & optional admin CTA */}
        <div className="space-y-4">
          {isAdmin ? (
            <motion.button
              type="button"
              onClick={() => {
                sounds.playSelect();
                onViewPresenter();
              }}
              whileTap={{ scale: 0.99 }}
              className="h-11 w-full rounded-xl bg-[#F0FDF4] hover:bg-[#DCFCE7] dark:bg-emerald-950/40 dark:hover:bg-emerald-900/40 text-[#059669] dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800 text-sm font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <BarChart2 className="w-4 h-4" />
              <span>View Live Results (Admin)</span>
            </motion.button>
          ) : null}

          <p className="text-center text-xs text-gray-400 dark:text-slate-500">
            You may now safely close this window. Thank you for your time.
          </p>
        </div>
      </div>
    </motion.div>
  );
};
