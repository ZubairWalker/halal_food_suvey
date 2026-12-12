import confetti from 'canvas-confetti';

export function fireCelebrationConfetti() {
  if (typeof window === 'undefined') return;

  // Emerald & gold themed celebration palette
  const colors = ['#059669', '#10B981', '#34D399', '#FBBF24', '#F59E0B', '#3B82F6'];

  // Left burst
  confetti({
    particleCount: 45,
    angle: 60,
    spread: 55,
    origin: { x: 0.1, y: 0.7 },
    colors,
  });

  // Right burst
  confetti({
    particleCount: 45,
    angle: 120,
    spread: 55,
    origin: { x: 0.9, y: 0.7 },
    colors,
  });

  // Center star shower
  setTimeout(() => {
    confetti({
      particleCount: 60,
      spread: 90,
      origin: { y: 0.55 },
      colors,
      scalar: 1.1,
    });
  }, 250);
}
