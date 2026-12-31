import { useEffect, useState } from 'react';
import { ArrowUp } from 'lucide-react';
import { useLenisContext } from '@/contexts/SmoothScrollContext';

export function BackToTop() {
  const [visible, setVisible] = useState(false);
  const { scrollTo } = useLenisContext();

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 480);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <button
      type="button"
      onClick={() => scrollTo(0, { duration: 0.85 })}
      aria-label="Back to top"
      aria-hidden={!visible}
      tabIndex={visible ? 0 : -1}
      className={`back-to-top no-print btn-press fixed bottom-6 right-5 z-40 hidden h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-ink-hover text-white shadow-(--shadow-float) transition-[opacity,transform] duration-200 ease-out sm:right-6 sm:flex ${
        visible ? 'pointer-events-auto translate-y-0 scale-100 opacity-100' : 'pointer-events-none translate-y-2 scale-90 opacity-0'
      }`}
    >
      <ArrowUp className="h-4.5 w-4.5" />
    </button>
  );
}
