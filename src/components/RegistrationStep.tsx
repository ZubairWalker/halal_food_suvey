import React, { useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight } from 'lucide-react';
import { sounds } from '../utils/audio.ts';

interface RegistrationStepProps {
  onStart: (name: string) => void;
  initialName?: string;
}

export const RegistrationStep: React.FC<RegistrationStepProps> = ({
  onStart,
  initialName = '',
}) => {
  const [name, setName] = useState(initialName);
  const [touched, setTouched] = useState(false);

  const trimmed = name.trim();
  const isValid = trimmed.length >= 2 && trimmed.length <= 100;

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (isValid) {
      sounds.playNext();
      onStart(trimmed);
    } else {
      setTouched(true);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: -16 }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
      className="w-full"
    >
      <div className="bg-white dark:bg-slate-900 border border-[#EAEAEA] dark:border-slate-800 rounded-2xl p-8 sm:p-10 shadow-[0_8px_30px_rgba(0,0,0,0.04)] dark:shadow-none transition-colors">
        <div className="flex items-center justify-between text-xs text-[#6B7280] dark:text-slate-400 mb-6 font-medium">
          <span>Live Audience Survey</span>
          <span>5 Questions · ~30s</span>
        </div>

        <div className="mb-8">
          <h1 className="text-2xl font-semibold tracking-tight text-[#111827] dark:text-slate-50 mb-2">
            Halal Food &amp; Pricing Survey
          </h1>
          <p className="text-sm text-[#6B7280] dark:text-slate-400 leading-relaxed">
            Please share your quick perspective on tourist dining pricing and halal verified availability.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label
              htmlFor="participant-name"
              className="block text-xs font-medium text-[#111827] dark:text-slate-200 mb-2"
            >
              Your Name or Nickname
            </label>
            <input
              id="participant-name"
              type="text"
              autoFocus
              required
              maxLength={100}
              placeholder="Enter your name..."
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (!touched) setTouched(true);
              }}
              className={`w-full h-12 px-4 rounded-xl border text-sm font-medium transition-all outline-none bg-white dark:bg-slate-800 text-[#111827] dark:text-white placeholder:text-gray-400 ${
                touched && !isValid
                  ? 'border-rose-400 focus:ring-1 focus:ring-rose-400'
                  : 'border-gray-200 dark:border-slate-700 focus:border-[#059669] focus:ring-2 focus:ring-[#059669]/10'
              }`}
            />

            {touched && !isValid && (
              <p className="mt-2 text-xs text-rose-500 font-medium">
                Please enter between 2 and 100 characters to begin.
              </p>
            )}
          </div>

          <motion.button
            type="submit"
            disabled={!isValid}
            whileTap={isValid ? { scale: 0.99 } : {}}
            className={`h-12 w-full rounded-xl text-sm font-medium flex items-center justify-center gap-2 transition-all ${
              isValid
                ? 'bg-[#059669] text-white hover:bg-[#047857] shadow-sm cursor-pointer'
                : 'bg-gray-100 dark:bg-slate-800 text-gray-400 dark:text-slate-500 opacity-40 cursor-not-allowed'
            }`}
          >
            <span>Start Survey</span>
            <ArrowRight className="w-4 h-4" />
          </motion.button>
        </form>

        <div className="mt-6 text-center text-xs text-gray-400 dark:text-slate-500">
          Press <kbd className="px-1.5 py-0.5 rounded border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 font-mono text-[11px] text-gray-600 dark:text-slate-400">Enter ↵</kbd> to proceed
        </div>
      </div>
    </motion.div>
  );
};
