import React, {useEffect, useMemo, useRef, useState} from 'react';
import {AnimatePresence, motion, useReducedMotion} from 'motion/react';
import {cn} from '@/lib/utils';

export const FLUID_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

/**
 * Smooth page transition wrapper triggered on route changes.
 */
export function PageTransition({
  routeKey,
  children,
  className,
}: {
  routeKey: string;
  children: React.ReactNode;
  className?: string;
}) {
  const prefersReduced = useReducedMotion();
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={routeKey}
        initial={prefersReduced ? {opacity: 1} : {opacity: 0, y: 12}}
        animate={{opacity: 1, y: 0}}
        exit={prefersReduced ? {opacity: 1} : {opacity: 0, y: -8}}
        transition={{duration: prefersReduced ? 0.01 : 0.24, ease: FLUID_EASE}}
        className={className}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
}

/**
 * Staggered container for dashboard KPI cards and grids.
 */
export function StaggerGroup({
  children,
  className,
  stagger = 0.05,
}: {
  children: React.ReactNode;
  className?: string;
  stagger?: number;
}) {
  const prefersReduced = useReducedMotion();
  return (
    <motion.div
      initial={prefersReduced ? false : 'hidden'}
      animate="visible"
      variants={{
        hidden: {},
        visible: {
          transition: {
            staggerChildren: prefersReduced ? 0 : stagger,
          },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const prefersReduced = useReducedMotion();
  return (
    <motion.div
      variants={{
        hidden: prefersReduced ? {opacity: 1, y: 0} : {opacity: 0, y: 14, scale: 0.985},
        visible: {
          opacity: 1,
          y: 0,
          scale: 1,
          transition: {duration: prefersReduced ? 0.01 : 0.36, ease: FLUID_EASE},
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Scroll-triggered viewport reveal section using GPU transform + opacity.
 * Content remains mounted and accessible at all times.
 */
export function RevealSection({
  children,
  className,
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  const prefersReduced = useReducedMotion();
  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }
  return (
    <motion.div
      initial={{opacity: 0, y: 16}}
      whileInView={{opacity: 1, y: 0}}
      viewport={{once: true, amount: 0.08}}
      transition={{duration: 0.4, delay, ease: FLUID_EASE}}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Smoothly animates a real numeric metric value using requestAnimationFrame.
 */
export function AnimatedCounter({
  value,
  decimals = 0,
  duration = 650,
  suffix = '',
  prefix = '',
  className,
}: {
  value: number;
  decimals?: number;
  duration?: number;
  suffix?: string;
  prefix?: string;
  className?: string;
}) {
  const prefersReduced = useReducedMotion();
  const [display, setDisplay] = useState(prefersReduced ? value : value);
  const prevRef = useRef<number>(prefersReduced ? value : 0);

  useEffect(() => {
    if (prefersReduced) {
      setDisplay(value);
      prevRef.current = value;
      return;
    }

    const from = prevRef.current;
    const to = value;
    if (from === to) {
      setDisplay(to);
      return;
    }

    let rafId = 0;
    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      // Cubic ease-out
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = from + (to - from) * eased;
      setDisplay(current);
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setDisplay(to);
        prevRef.current = to;
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [value, duration, prefersReduced]);

  const formatted =
    decimals > 0
      ? display.toFixed(decimals)
      : Math.round(display).toLocaleString();

  return (
    <span className={cn('tabular-nums', className)}>
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
}

/**
 * Animated SVG Circular Progress Ring with gradient stroke.
 */
export function ProgressRing({
  value,
  size = 112,
  strokeWidth = 9,
  className,
  children,
  gradientId = 'cc-ring-grad',
  trackClassName = 'stroke-white/15',
  startColor = '#22D3EE',
  midColor = '#0EA5E9',
  endColor = '#8B5CF6',
}: {
  value: number;
  size?: number;
  strokeWidth?: number;
  className?: string;
  children?: React.ReactNode;
  gradientId?: string;
  trackClassName?: string;
  startColor?: string;
  midColor?: string;
  endColor?: string;
}) {
  const prefersReduced = useReducedMotion();
  const clamped = Math.max(0, Math.min(100, value));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const targetOffset = circumference * (1 - clamped / 100);

  return (
    <div
      className={cn('relative inline-flex items-center justify-center', className)}
      style={{width: size, height: size}}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={startColor} />
            <stop offset="55%" stopColor={midColor} />
            <stop offset="100%" stopColor={endColor} />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={strokeWidth}
          className={trackClassName}
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          stroke={`url(#${gradientId})`}
          strokeDasharray={circumference}
          initial={prefersReduced ? false : {strokeDashoffset: circumference}}
          animate={{strokeDashoffset: targetOffset}}
          transition={{duration: prefersReduced ? 0.01 : 0.85, ease: FLUID_EASE}}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        {children}
      </div>
    </div>
  );
}

/**
 * Lightweight GPU-only confetti burst for genuine user milestones (level-up, badge unlock, 100% quiz).
 */
export function CelebrationBurst({triggerKey}: {triggerKey: number}) {
  const prefersReduced = useReducedMotion();

  const pieces = useMemo(() => {
    if (!triggerKey || prefersReduced) return [];
    const palette = ['#2563EB', '#0EA5E9', '#22D3EE', '#8B5CF6', '#10B981', '#F59E0B'];
    return Array.from({length: 26}, (_, i) => {
      const spread = (i - 12.5) * 19;
      const jitter = ((i * 37) % 19) - 9;
      const rot = (i % 2 === 0 ? 1 : -1) * (240 + (i * 29) % 300);
      const dur = 1.35 + ((i * 13) % 7) * 0.1;
      const delay = (i % 5) * 0.035;
      return {
        id: `${triggerKey}-${i}`,
        color: palette[i % palette.length],
        cx: `${spread + jitter}px`,
        cr: `${rot}deg`,
        cd: `${dur.toFixed(2)}s`,
        delay: `${delay.toFixed(3)}s`,
        isCircle: i % 3 === 0,
      };
    });
  }, [triggerKey, prefersReduced]);

  if (!triggerKey || prefersReduced || pieces.length === 0) return null;

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[80] overflow-hidden">
      {pieces.map((p) => (
        <span
          key={p.id}
          className="confetti-piece"
          style={
            {
              backgroundColor: p.color,
              borderRadius: p.isCircle ? '9999px' : '2px',
              animationDelay: p.delay,
              '--cx': p.cx,
              '--cr': p.cr,
              '--cd': p.cd,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}
