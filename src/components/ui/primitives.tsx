import React from 'react';
import {cn} from '@/lib/utils';

export function Card({
  className,
  interactive = false,
  glow = false,
  onMouseMove,
  ...props
}: React.HTMLAttributes<HTMLDivElement> & {interactive?: boolean; glow?: boolean}) {
  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (interactive) {
      const rect = e.currentTarget.getBoundingClientRect();
      e.currentTarget.style.setProperty('--mx', `${e.clientX - rect.left}px`);
      e.currentTarget.style.setProperty('--my', `${e.clientY - rect.top}px`);
    }
    onMouseMove?.(e);
  };

  return (
    <div
      onMouseMove={handleMouseMove}
      className={cn(
        'surface-card rounded-2xl p-5 text-slate-900 dark:text-slate-100',
        interactive && 'surface-card-interactive',
        glow && 'holo-glass surface-card-glow',
        className,
      )}
      {...props}
    />
  );
}

export function Button({
  variant = 'primary',
  size = 'md',
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
}) {
  const variants = {
    primary:
      'btn-sheen bg-gradient-to-r from-[#2563EB] via-[#1D6FE8] to-[#0EA5E9] text-white shadow-sm shadow-blue-600/25 hover:brightness-110 active:scale-[0.98]',
    secondary:
      'bg-slate-100 text-slate-900 hover:bg-slate-200/90 active:scale-[0.98] dark:bg-[#14223D] dark:text-slate-100 dark:border dark:border-[#26344D]/80 dark:hover:bg-[#1b2c4e]',
    outline:
      'border border-slate-200/90 bg-white/75 text-slate-800 hover:border-electric-400/60 hover:bg-slate-50 active:scale-[0.98] dark:border-[#26344D] dark:bg-[#101A30]/70 dark:text-slate-100 dark:hover:border-[#0EA5E9]/55 dark:hover:bg-[#14223D]',
    ghost:
      'bg-transparent text-slate-700 hover:bg-slate-100/80 active:scale-[0.98] dark:text-slate-300 dark:hover:bg-[#14223D]/80 dark:hover:text-white',
    danger:
      'bg-rose-600 text-white shadow-xs shadow-rose-600/25 hover:bg-rose-500 active:scale-[0.98]',
  };
  const sizes = {
    sm: 'min-h-[40px] px-3.5 py-2 text-xs',
    md: 'min-h-[40px] px-4 py-2 text-sm',
    lg: 'min-h-[44px] px-6 py-2.5 text-sm',
  };
  return (
    <button
      className={cn(
        'inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-xl font-medium transition-all duration-150 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-electric-400 disabled:pointer-events-none disabled:opacity-50',
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    />
  );
}

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({className, ...props}, ref) => (
  <input
    ref={ref}
    className={cn(
      'min-h-[40px] w-full rounded-xl border border-slate-200/90 bg-white/90 px-3.5 py-2 text-sm text-slate-900 shadow-2xs transition-all duration-150 placeholder:text-slate-400 focus:border-electric-400 focus:outline-none focus:ring-2 focus:ring-electric-400/25 dark:border-[#26344D] dark:bg-[#0B1530]/80 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-[#0EA5E9] dark:focus:ring-[#0EA5E9]/20',
      className,
    )}
    {...props}
  />
));
Input.displayName = 'Input';

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({className, ...props}, ref) => (
  <textarea
    ref={ref}
    className={cn(
      'min-h-[96px] w-full rounded-xl border border-slate-200/90 bg-white/90 p-3.5 text-sm text-slate-900 shadow-2xs transition-all duration-150 placeholder:text-slate-400 focus:border-electric-400 focus:outline-none focus:ring-2 focus:ring-electric-400/25 dark:border-[#26344D] dark:bg-[#0B1530]/80 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-[#0EA5E9] dark:focus:ring-[#0EA5E9]/20',
      className,
    )}
    {...props}
  />
));
Textarea.displayName = 'Textarea';

export const Select = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement>
>(({className, children, ...props}, ref) => (
  <select
    ref={ref}
    className={cn(
      'min-h-[40px] w-full cursor-pointer rounded-xl border border-slate-200/90 bg-white/90 px-3.5 py-2 text-sm text-slate-900 shadow-2xs transition-all duration-150 focus:border-electric-400 focus:outline-none focus:ring-2 focus:ring-electric-400/25 dark:border-[#26344D] dark:bg-[#0B1530]/80 dark:text-slate-100 dark:focus:border-[#0EA5E9] dark:focus:ring-[#0EA5E9]/20',
      className,
    )}
    {...props}
  >
    {children}
  </select>
));
Select.displayName = 'Select';

export function StatusLabel({
  tone = 'neutral',
  className,
  children,
}: {
  tone?: 'neutral' | 'success' | 'warning' | 'danger' | 'info';
  className?: string;
  children: React.ReactNode;
}) {
  const styles = {
    neutral: 'text-slate-600 dark:text-slate-400',
    success: 'text-emerald-700 dark:text-emerald-400',
    warning: 'text-amber-700 dark:text-amber-400',
    danger: 'text-rose-700 dark:text-rose-400',
    info: 'text-electric-500 dark:text-[#22D3EE]',
  };
  return (
    <span className={cn('inline-flex items-center gap-1.5 text-xs font-semibold', styles[tone], className)}>
      {children}
    </span>
  );
}

export function ProgressBar({value, className}: {value: number; className?: string}) {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div
      className={cn(
        'h-2 w-full overflow-hidden rounded-full bg-slate-200/85 dark:bg-[#14223D]',
        className,
      )}
    >
      <div
        className="h-full origin-left rounded-full bg-gradient-to-r from-[#2563EB] via-[#0EA5E9] to-[#22D3EE] transition-transform duration-500 ease-out"
        style={{transform: `scaleX(${clamped / 100})`}}
      />
    </div>
  );
}

export function Skeleton({className}: {className?: string}) {
  return <div className={cn('skeleton-shimmer rounded-xl', className)} />;
}
