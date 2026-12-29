import { motion } from 'motion/react';
import { Search, X } from 'lucide-react';
import { SPRING_ICON_MORPH } from '@/utils/animations';

export function MorphingMenuBars({ open, reduceMotion }) {
  const spring = reduceMotion ? { duration: 0.12 } : SPRING_ICON_MORPH;
  return (
    <span className="relative block h-4 w-4" aria-hidden="true">
      <motion.span
        animate={open ? { y: 0, rotate: 45, scaleX: 0.9375 } : { y: -2.75, rotate: 0, scaleX: 1 }}
        transition={spring}
        style={{ top: '50%', left: '50%', x: '-50%', marginTop: '-0.75px' }}
        className="absolute block h-[1.5px] w-4 rounded-full bg-current"
      />
      <motion.span
        animate={open ? { y: 0, rotate: -45, scaleX: 0.9375 } : { y: 2.75, rotate: 0, scaleX: 1 }}
        transition={spring}
        style={{ top: '50%', left: '50%', x: '-50%', marginTop: '-0.75px' }}
        className="absolute block h-[1.5px] w-4 rounded-full bg-current"
      />
    </span>
  );
}

export function MorphingSearchIcon({ open, reduceMotion }) {
  const spring = reduceMotion ? { duration: 0.12 } : SPRING_ICON_MORPH;
  return (
    <span className="relative flex h-4.5 w-4.5 items-center justify-center" aria-hidden="true">
      <motion.span
        animate={open ? { opacity: 0, scale: 0.45, rotate: -75 } : { opacity: 1, scale: 1, rotate: 0 }}
        transition={spring}
        className="absolute inset-0 flex items-center justify-center"
      >
        <Search className="h-4.5 w-4.5" strokeWidth={1.85} />
      </motion.span>
      <motion.span
        animate={open ? { opacity: 1, scale: 1, rotate: 0 } : { opacity: 0, scale: 0.45, rotate: 75 }}
        transition={spring}
        className="absolute inset-0 flex items-center justify-center"
      >
        <X className="h-4.5 w-4.5" strokeWidth={2} />
      </motion.span>
    </span>
  );
}
