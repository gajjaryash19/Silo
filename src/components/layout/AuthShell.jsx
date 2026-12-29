import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowLeft, FileText, ShieldCheck, Truck } from 'lucide-react';
import { Padlock } from '@lucasmarkes/hairline/react';
import { SPRING_GLASS_BOUNCE, SPRING_GLASS_CARD } from '@/utils/animations';
import { useTransitionNavigate } from '@/contexts/RouteTransitionContext';
import { BrandMark } from '@/components/ui/BrandMark';

const TRUST_POINTS = [
  { icon: ShieldCheck, text: 'Factory-sealed hardware with official manufacturer warranty' },
  { icon: Truck, text: 'Free insured express shipping on orders ₹1,999 and above' },
  { icon: FileText, text: 'Itemized GST invoices and 7-day replacement protection' },
];

export function AuthShell({
  children,
  headline = 'Authorized hardware, built to last.',
  eyebrow = 'Silo account',
  headerSlot = null,
}) {
  const navigate = useTransitionNavigate();
  const reduceMotion = useReducedMotion();

  const handleBack = () => {
    const idx = typeof window !== 'undefined' ? window.history.state?.idx : 0;
    if (typeof idx === 'number' && idx > 0) navigate(-1);
    else navigate('/');
  };

  return (
    <div className="grid min-h-svh grid-cols-1 bg-canvas lg:grid-cols-[minmax(440px,46%)_1fr]">
      {/* Left — Pure Edge-to-Edge Solid Black Brand Column */}
      <aside
        data-header-dark
        className="relative hidden flex-col justify-between bg-black p-10 text-white lg:flex xl:p-14"
      >
        <div>
          <Link
            to="/"
            aria-label="Silo home"
            className="brand-mark-trigger btn-press inline-flex min-h-10 items-center gap-2.5 text-white"
          >
            <BrandMark className="h-6 w-6" />
            <span className="font-display text-[18px] font-semibold tracking-[-0.03em]">
              Silo
            </span>
          </Link>
        </div>

        <div className="my-auto py-8">
          <p className="text-[12px] font-medium tracking-[0.06em] text-white/48">
            {eyebrow}
          </p>
          <h2 className="mt-3 max-w-md font-display text-[clamp(2.2rem,3.3vw,3.15rem)] font-semibold leading-[1.04] tracking-[-0.035em] text-white">
            {headline}
          </h2>

          <ul className="mt-10 divide-y divide-white/10 border-y border-white/10">
            {TRUST_POINTS.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-3.5 py-4 text-[14px] text-white/75">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/14 bg-white/[0.04] text-white/85">
                  <Icon className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
                </span>
                <span>{text}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex items-end justify-between gap-6">
          <p className="max-w-[30ch] text-[12px] leading-relaxed text-white/45">
            Session cookies are protected with CSRF tokens and verified server-side.
          </p>
          <div className="w-24 shrink-0 xl:w-28">
            <Padlock
              theme="dark"
              className="hairline-on-black w-full"
              intensity={0.65}
              label="Interactive security padlock"
            />
          </div>
        </div>
      </aside>

      {/* Right — Calm Form Stage */}
      <section className="relative flex min-h-svh flex-col px-4 py-3 sm:px-6 sm:py-4 lg:px-10 lg:py-5">
        {/* Floating Top Controls */}
        <div className="flex items-center justify-between gap-4 lg:absolute lg:right-8 lg:top-6 lg:z-10">
          <Link
            to="/"
            aria-label="Silo home"
            className="brand-mark-trigger btn-press inline-flex min-h-9 items-center gap-2 text-ink lg:hidden"
          >
            <BrandMark className="h-5.5 w-5.5" />
            <span className="font-display text-[17px] font-semibold tracking-[-0.03em]">
              Silo
            </span>
          </Link>

          <motion.button
            type="button"
            onClick={handleBack}
            whileHover={reduceMotion ? undefined : { y: -1, scale: 1.02 }}
            whileTap={reduceMotion ? undefined : { scale: 0.94 }}
            transition={SPRING_GLASS_BOUNCE}
            className="liquid-pill inline-flex min-h-9 items-center gap-2 rounded-full px-3.5 text-[13px] font-medium text-ink transition-colors hover:bg-white/80"
          >
            <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.8} aria-hidden="true" />
            <span>Back</span>
          </motion.button>
        </div>

        {/* Centered Sculpted White Card */}
        <div className="flex flex-1 items-center justify-center py-3 sm:py-4">
          <motion.div
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 14, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={reduceMotion ? { duration: 0.16 } : SPRING_GLASS_CARD}
            className="w-full max-w-[464px] rounded-[26px] border border-black/[0.06] bg-surface p-5 shadow-[0_24px_60px_-34px_rgba(0,0,0,0.16)] sm:p-7"
          >
            {headerSlot}
            {children}
          </motion.div>
        </div>

        <p className="text-center text-[11.5px] text-ink-subtle lg:hidden">
          Protected with CSRF-secured session cookies.
        </p>
      </section>
    </div>
  );
}
