import React, {Component, useRef} from 'react';
import {motion, useReducedMotion} from 'motion/react';
import {Flame, Lock, Sparkles, Zap} from 'lucide-react';
import {cn} from '@/lib/utils';
import {FLUID_EASE} from './motion';

/**
 * Error boundary wrapping lazy-loaded WebGL 3D scenes so browsers without WebGL fall back gracefully.
 */
export class SceneErrorBoundary extends Component<
  {fallback: React.ReactNode; children: React.ReactNode},
  {hasError: boolean}
> {
  state = {hasError: false};
  static getDerivedStateFromError() {
    return {hasError: true};
  }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

type GlowTone = 'cyan' | 'blue' | 'violet' | 'amber' | 'emerald';

const GLOW_RGBA: Record<GlowTone, string> = {
  cyan: 'rgba(34, 211, 238, 0.24)',
  blue: 'rgba(37, 99, 235, 0.26)',
  violet: 'rgba(139, 92, 246, 0.25)',
  amber: 'rgba(245, 158, 11, 0.22)',
  emerald: 'rgba(16, 185, 129, 0.22)',
};

/**
 * Interactive 3D Floating Card with damped cursor-tracked perspective tilt,
 * specular sheen sweep, holographic edge rim, and depth-elevated content layer.
 */
export function Tilt3DCard({
  children,
  className,
  contentClassName,
  tone = 'cyan',
  glowAlways = false,
  maxTilt = 5.5,
}: {
  children: React.ReactNode;
  className?: string;
  contentClassName?: string;
  tone?: GlowTone;
  glowAlways?: boolean;
  maxTilt?: number;
}) {
  const cardRef = useRef<HTMLDivElement>(null);
  const prefersReduced = useReducedMotion();

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (!el || prefersReduced || window.innerWidth < 768) return;
    const rect = el.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const px = x / Math.max(1, rect.width) - 0.5;
    const py = y / Math.max(1, rect.height) - 0.5;
    el.style.setProperty('--mx', `${x}px`);
    el.style.setProperty('--my', `${y}px`);
    el.style.setProperty('--rx', `${(-py * maxTilt * 2).toFixed(2)}deg`);
    el.style.setProperty('--ry', `${(px * maxTilt * 2).toFixed(2)}deg`);
    el.style.setProperty('--tz', '12px');
  };

  const handleMouseLeave = () => {
    const el = cardRef.current;
    if (!el) return;
    el.style.setProperty('--rx', '0deg');
    el.style.setProperty('--ry', '0deg');
    el.style.setProperty('--tz', '0px');
  };

  return (
    <div className={cn('card-3d-shell', className)}>
      <div
        ref={cardRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        style={{'--card-glow-color': GLOW_RGBA[tone]} as React.CSSProperties}
        className={cn(
          'card-3d holo-glass h-full rounded-2xl p-5 text-slate-900 dark:text-[#F8FAFC]',
          glowAlways && 'card-3d-glow-always',
        )}
      >
        <div className="card-3d-sheen" aria-hidden="true" />
        <div className={cn('card-3d-content h-full', contentClassName)}>{children}</div>
      </div>
    </div>
  );
}

/**
 * Multi-layered 3D Progress Ring with orbital neon ticks, inner bevel depth,
 * and smooth GPU stroke animation.
 */
export function ProgressRing3D({
  value,
  size = 116,
  strokeWidth = 9,
  gradientId = 'ring-3d-grad',
  className,
  children,
  showOrbit = true,
  startColor = '#22D3EE',
  midColor = '#0EA5E9',
  endColor = '#A855F7',
}: {
  value: number;
  size?: number;
  strokeWidth?: number;
  gradientId?: string;
  className?: string;
  children?: React.ReactNode;
  showOrbit?: boolean;
  startColor?: string;
  midColor?: string;
  endColor?: string;
}) {
  const prefersReduced = useReducedMotion();
  const clamped = Math.max(0, Math.min(100, value));
  const radius = (size - strokeWidth - 16) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - clamped / 100);
  const center = size / 2;

  return (
    <div
      className={cn('spatial-stage relative inline-flex items-center justify-center', className)}
      style={{width: size, height: size}}
    >
      {/* Back depth glow plate */}
      <div
        aria-hidden="true"
        className="absolute inset-2 rounded-full opacity-55 blur-lg"
        style={{
          background: `radial-gradient(circle, ${startColor}55 0%, ${endColor}28 55%, transparent 76%)`,
        }}
      />

      {/* Outer rotating holographic tick orbit */}
      {showOrbit && (
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className={cn('pointer-events-none absolute inset-0 opacity-70', !prefersReduced && 'ring-orbit-spin')}
          aria-hidden="true"
        >
          <circle
            cx={center}
            cy={center}
            r={center - 3}
            fill="none"
            stroke={startColor}
            strokeWidth="1.2"
            strokeDasharray="4 10"
            strokeLinecap="round"
            opacity="0.55"
          />
        </svg>
      )}

      {/* Main SVG ring with recessed track + neon gradient arc */}
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="relative z-10 -rotate-90 drop-shadow-[0_0_12px_rgba(34,211,238,0.35)]"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={startColor} />
            <stop offset="52%" stopColor={midColor} />
            <stop offset="100%" stopColor={endColor} />
          </linearGradient>
        </defs>
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          strokeWidth={strokeWidth}
          className="stroke-white/15"
        />
        <motion.circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          stroke={`url(#${gradientId})`}
          strokeDasharray={circumference}
          initial={prefersReduced ? false : {strokeDashoffset: circumference}}
          animate={{strokeDashoffset: offset}}
          transition={{duration: prefersReduced ? 0.01 : 0.9, ease: FLUID_EASE}}
        />
      </svg>

      {/* Elevated inner depth content */}
      <div className="depth-layer-2 absolute inset-0 z-20 flex flex-col items-center justify-center text-center">
        {children}
      </div>
    </div>
  );
}

/**
 * 3D Metallic Beveled Achievement Medal with rotating reveal on hover and real unlock state.
 */
export function Badge3D({
  unlocked,
  variant = 'cyan',
  icon: Icon,
  size = 'md',
}: {
  unlocked: boolean;
  variant?: 'gold' | 'cyan' | 'emerald' | 'violet';
  icon?: React.ElementType;
  size?: 'sm' | 'md' | 'lg';
}) {
  const dims =
    size === 'lg' ? 'h-16 w-16 rounded-2xl' : size === 'sm' ? 'h-10 w-10 rounded-xl' : 'h-12 w-12 rounded-2xl';
  const iconDims = size === 'lg' ? 'h-7 w-7' : size === 'sm' ? 'h-4.5 w-4.5' : 'h-5.5 w-5.5';
  const variantClass = !unlocked
    ? 'badge-3d-locked'
    : variant === 'gold'
      ? 'badge-3d-gold'
      : variant === 'emerald'
        ? 'badge-3d-emerald'
        : variant === 'violet'
          ? 'badge-3d-violet'
          : 'badge-3d-cyan';

  return (
    <div
      className={cn(
        'badge-3d-medal flex shrink-0 items-center justify-center border border-white/25',
        dims,
        variantClass,
        unlocked && 'badge-3d-unlocked',
      )}
    >
      {/* Inner recessed specular ring */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-1 rounded-[inherit] border border-white/30 opacity-60"
      />
      {unlocked ? (
        Icon ? (
          <Icon className={cn(iconDims, 'relative z-10 text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.45)]')} />
        ) : (
          <Sparkles className={cn(iconDims, 'relative z-10 text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.45)]')} />
        )
      ) : (
        <Lock className={cn(iconDims, 'relative z-10 text-slate-400/80')} />
      )}
    </div>
  );
}

/**
 * 3D Crystalline XP Badge Emblem.
 */
export function XpBadge3D({className}: {className?: string}) {
  return (
    <div
      className={cn(
        'xp-crystal-3d relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/30 text-white',
        className,
      )}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-1 rounded-lg border border-white/25"
      />
      <Zap className="relative z-10 h-5 w-5 drop-shadow-[0_1px_4px_rgba(0,0,0,0.4)]" />
    </div>
  );
}

/**
 * Animated 3D Streak Flame Emblem reflecting real streak state.
 */
export function Flame3D({active, className}: {active: boolean; className?: string}) {
  return (
    <div
      className={cn(
        'relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border transition-all',
        active
          ? 'border-amber-400/45 bg-gradient-to-br from-orange-500/25 via-amber-500/20 to-rose-500/20 text-amber-400 shadow-[0_8px_20px_-6px_rgba(249,115,22,0.55)]'
          : 'border-slate-300/60 bg-slate-200/40 text-slate-400 dark:border-[#26344D] dark:bg-[#14223D] dark:text-slate-500',
        className,
      )}
    >
      <Flame className={cn('h-5.5 w-5.5', active && 'flame-3d-active text-amber-400')} />
    </div>
  );
}
