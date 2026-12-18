import { useEffect, useState } from 'react';

export function ReadingProgressBar() {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let rafId: number | null = null;

    const updateProgress = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        const scrollTop = window.scrollY;
        const docHeight = document.documentElement.scrollHeight - window.innerHeight;
        if (docHeight <= 0) {
          setProgress(0);
          return;
        }
        setProgress(Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)));
      });
    };

    updateProgress();
    window.addEventListener('scroll', updateProgress, { passive: true });
    window.addEventListener('resize', updateProgress, { passive: true });
    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', updateProgress);
      window.removeEventListener('resize', updateProgress);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed top-0 right-0 left-0 z-40 h-[2px] bg-[#0B090A]/25"
    >
      <div
        className="h-full bg-gradient-to-r from-[#D9B668]/80 via-[#E6CB8E] to-[#D9B668] shadow-[0_0_8px_rgba(217,182,104,0.6)] transition-transform duration-150 ease-out"
        style={{
          transform: `scaleX(${progress / 100})`,
          transformOrigin: 'left center',
        }}
      />
    </div>
  );
}
