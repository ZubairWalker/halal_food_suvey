/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Navbar } from './components/Navbar.tsx';
import { RegistrationStep } from './components/RegistrationStep.tsx';
import { QuestionCard } from './components/QuestionCard.tsx';
import { CompletionStep } from './components/CompletionStep.tsx';
import { PresenterDashboard } from './components/PresenterDashboard.tsx';
import { AdminLoginModal } from './components/AdminLoginModal.tsx';
import { SURVEY_QUESTIONS, SurveyAnswers } from './types/survey.ts';
import { sounds } from './utils/audio.ts';

const ADMIN_KEY_STORAGE = 'survey_admin_key';

export default function App() {
  const [viewMode, setViewMode] = useState<'survey' | 'presenter'>('survey');
  const [theme, setTheme] = useState<'light' | 'dark' | 'projector'>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('survey_theme');
      if (saved === 'light' || saved === 'dark' || saved === 'projector') {
        return saved;
      }
    }
    return 'dark';
  });
  const [isMuted, setIsMuted] = useState<boolean>(false);

  const [adminKey, setAdminKey] = useState<string>('');
  const [showAdminModal, setShowAdminModal] = useState<boolean>(false);
  const isAdmin = Boolean(adminKey);

  // Survey Flow State
  const [step, setStep] = useState<number>(0); // 0: registration, 1-5: questions, 6: completion
  const [direction, setDirection] = useState<number>(1); // 1 = forward, -1 = back
  const [participantName, setParticipantName] = useState<string>('');
  const [answers, setAnswers] = useState<SurveyAnswers>({
    q1_touristPricePerception: '',
    q2_priceCheckMethod: '',
    q3_halalAvailability: '',
    q4_lastUncheckedMoment: '',
    q5_menuPhotoWillingness: '',
  });
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [totalSubmissions, setTotalSubmissions] = useState<number>(0);

  // Re-verify any saved presenter session key on mount
  useEffect(() => {
    const savedKey = sessionStorage.getItem(ADMIN_KEY_STORAGE);
    if (!savedKey) return;

    fetch('/api/admin/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ adminKey: savedKey }),
    })
      .then((res) => {
        if (res.ok) {
          setAdminKey(savedKey);
        } else {
          sessionStorage.removeItem(ADMIN_KEY_STORAGE);
        }
      })
      .catch(() => {
        sessionStorage.removeItem(ADMIN_KEY_STORAGE);
      });
  }, []);

  // Synchronize theme with html classes and persist
  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove('dark', 'projector-mode');

    if (theme === 'dark') {
      root.classList.add('dark');
    } else if (theme === 'projector') {
      root.classList.add('dark', 'projector-mode');
    }
    localStorage.setItem('survey_theme', theme);
  }, [theme]);

  // Periodic polling for total responses count
  useEffect(() => {
    const fetchCount = async () => {
      try {
        const res = await fetch('/api/survey/stats');
        if (res.ok) {
          const data = await res.json();
          setTotalSubmissions(data.totalResponses || 0);
        }
      } catch {
        // Quiet fail for background badge polling
      }
    };

    fetchCount();
    const interval = setInterval(fetchCount, 5000);
    return () => clearInterval(interval);
  }, []);

  const handleAdminVerified = (verifiedKey: string) => {
    sessionStorage.setItem(ADMIN_KEY_STORAGE, verifiedKey);
    setAdminKey(verifiedKey);
    setViewMode('presenter');
  };

  const handleLogoutAdmin = () => {
    sessionStorage.removeItem(ADMIN_KEY_STORAGE);
    setAdminKey('');
    setViewMode('survey');
  };

  const handleCycleTheme = () => {
    sounds.playSelect();
    if (theme === 'light') setTheme('dark');
    else if (theme === 'dark') setTheme('projector');
    else setTheme('light');
  };

  const handleToggleMute = () => {
    const newMuted = sounds.toggleMute();
    setIsMuted(newMuted);
  };

  const handleStartSurvey = (name: string) => {
    setParticipantName(name);
    setSubmitError(null);
    setDirection(1);
    setStep(1);
  };

  const currentQuestion = SURVEY_QUESTIONS[step - 1];

  const handleSelectOption = (option: string) => {
    if (!currentQuestion) return;
    if (submitError) setSubmitError(null);
    setAnswers((prev) => ({
      ...prev,
      [currentQuestion.key]: option,
    }));
  };

  const handleNextStep = async () => {
    if (step < 5) {
      setSubmitError(null);
      setDirection(1);
      setStep((prev) => prev + 1);
    } else if (step === 5) {
      setIsSubmitting(true);
      setSubmitError(null);
      try {
        const res = await fetch('/api/survey/submit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            participantName,
            answers,
          }),
        });

        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          setSubmitError(errData.error || 'Failed to save your response. Please try again.');
          return;
        }

        setTotalSubmissions((prev) => prev + 1);
        setDirection(1);
        setStep(6);
      } catch (err) {
        console.error('Failed to submit survey:', err);
        setSubmitError('Network error while saving your response. Please check your connection and try again.');
      } finally {
        setIsSubmitting(false);
      }
    }
  };

  const handleBackStep = () => {
    if (step > 1) {
      setSubmitError(null);
      setDirection(-1);
      setStep((prev) => prev - 1);
    }
  };

  const cardVariants = {
    enter: (dir: number) => ({
      x: dir > 0 ? 16 : -16,
      opacity: 0,
    }),
    center: {
      x: 0,
      opacity: 1,
      transition: {
        duration: 0.22,
        ease: [0.22, 1, 0.36, 1] as const,
      },
    },
    exit: (dir: number) => ({
      x: dir > 0 ? -16 : 16,
      opacity: 0,
      transition: {
        duration: 0.18,
        ease: [0.22, 1, 0.36, 1] as const,
      },
    }),
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAFA] dark:bg-[#0B0F19] text-[#111827] dark:text-slate-100 transition-colors duration-150 relative selection:bg-[#059669]/10 selection:text-[#059669]">
      <div
        className="pointer-events-none fixed inset-0 z-0 bg-[radial-gradient(circle_at_50%_0%,rgba(5,150,105,0.035),transparent_70%)] dark:bg-[radial-gradient(circle_at_50%_0%,rgba(5,150,105,0.08),transparent_70%)]"
        aria-hidden="true"
      />

      <Navbar
        viewMode={viewMode}
        onToggleView={(mode) => {
          if (mode === 'presenter' && !isAdmin) return;
          sounds.playSelect();
          setViewMode(mode);
        }}
        theme={theme}
        onCycleTheme={handleCycleTheme}
        isMuted={isMuted}
        onToggleMute={handleToggleMute}
        isAdmin={isAdmin}
        onOpenAdminLogin={() => setShowAdminModal(true)}
        onLogoutAdmin={handleLogoutAdmin}
        totalSubmissions={totalSubmissions}
      />

      <main className="flex-1 flex items-center justify-center p-4 sm:p-6 z-10">
        {viewMode === 'presenter' && isAdmin ? (
          <PresenterDashboard
            onBackToSurvey={() => setViewMode('survey')}
            isAdmin={isAdmin}
            adminKey={adminKey}
          />
        ) : (
          <div className="w-full max-w-[540px]">
            <AnimatePresence mode="wait" custom={direction}>
              {step === 0 && (
                <motion.div
                  key="step-0"
                  custom={direction}
                  variants={cardVariants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  className="w-full"
                >
                  <RegistrationStep
                    onStart={handleStartSurvey}
                    initialName={participantName}
                  />
                </motion.div>
              )}

              {step >= 1 && step <= 5 && currentQuestion && (
                <motion.div
                  key={`question-${step}`}
                  custom={direction}
                  variants={cardVariants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  className="w-full"
                >
                  <QuestionCard
                    question={currentQuestion}
                    currentStep={step}
                    totalSteps={5}
                    selectedOption={answers[currentQuestion.key]}
                    onSelectOption={handleSelectOption}
                    onNext={handleNextStep}
                    onBack={handleBackStep}
                    isSubmitting={isSubmitting}
                    submitError={submitError}
                  />
                </motion.div>
              )}

              {step === 6 && (
                <motion.div
                  key="step-6"
                  custom={direction}
                  variants={cardVariants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  className="w-full"
                >
                  <CompletionStep
                    participantName={participantName}
                    answers={answers}
                    onViewPresenter={() => setViewMode('presenter')}
                    isAdmin={isAdmin}
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
      </main>

      <footer className="py-4 text-center text-xs text-gray-400 dark:text-slate-600 border-t border-[#EAEAEA]/80 dark:border-slate-800/80 z-10">
        <div className="max-w-4xl mx-auto px-4 flex items-center justify-between text-[11px]">
          <span>Halal Food &amp; Tourist Pricing Survey</span>
          <span className="font-mono text-gray-400">
            {isAdmin ? 'Presenter Mode' : 'Audience View'}
          </span>
        </div>
      </footer>

      <AdminLoginModal
        isOpen={showAdminModal}
        onClose={() => setShowAdminModal(false)}
        onVerified={handleAdminVerified}
      />
    </div>
  );
}
