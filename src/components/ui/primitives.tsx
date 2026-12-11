import React from 'react';
import {cn} from '@/lib/utils';

export function Card({
  className,
  interactive = false,
  ...props
}: React.HTMLAttributes<HTMLDivElement> & {interactive?: boolean}) {
  return (
    <div
      className={cn(
        'surface-card rounded-2xl p-5 text-slate-900 dark:text-slate-100',
        interactive && 'surface-card-interactive',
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
      'bg-electric-500 text-white shadow-xs shadow-electric-500/20 hover:bg-electric-600 active:scale-[0.99]',
    secondary:
      'bg-slate-100 text-slate-900 hover:bg-slate-200 active:scale-[0.99] dark:bg-slate-800/90 dark:text-slate-100 dark:hover:bg-slate-700',
    outline:
      'border border-slate-200/90 bg-white/70 text-slate-800 hover:bg-slate-100 active:scale-[0.99] dark:border-slate-700/90 dark:bg-slate-900/60 dark:text-slate-100 dark:hover:bg-slate-800',
    ghost:
      'bg-transparent text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800',
    danger: 'bg-rose-600 text-white shadow-xs shadow-rose-600/20 hover:bg-rose-700 active:scale-[0.99]',
  };
  const sizes = {
    sm: 'min-h-[40px] px-3.5 py-2 text-xs',
    md: 'min-h-[40px] px-4 py-2 text-sm',
    lg: 'min-h-[44px] px-6 py-2.5 text-sm',
  };
  return (
    <button
      className={cn(
        'inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-xl font-medium transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-electric-500 disabled:pointer-events-none disabled:opacity-50',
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
      'min-h-[40px] w-full rounded-xl border border-slate-200/90 bg-white px-3.5 py-2 text-sm text-slate-900 shadow-2xs transition-colors placeholder:text-slate-400 focus:border-electric-500 focus:outline-none focus:ring-2 focus:ring-electric-500/20 dark:border-slate-700/80 dark:bg-slate-950/90 dark:text-slate-100 dark:placeholder:text-slate-500',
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
      'min-h-[96px] w-full rounded-xl border border-slate-200/90 bg-white p-3.5 text-sm text-slate-900 shadow-2xs transition-colors placeholder:text-slate-400 focus:border-electric-500 focus:outline-none focus:ring-2 focus:ring-electric-500/20 dark:border-slate-700/80 dark:bg-slate-950/90 dark:text-slate-100 dark:placeholder:text-slate-500',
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
      'min-h-[40px] w-full cursor-pointer rounded-xl border border-slate-200/90 bg-white px-3.5 py-2 text-sm text-slate-900 shadow-2xs transition-colors focus:border-electric-500 focus:outline-none focus:ring-2 focus:ring-electric-500/20 dark:border-slate-700/80 dark:bg-slate-950/90 dark:text-slate-100',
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
    info: 'text-electric-500 dark:text-sky-400',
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
    <div className={cn('h-2 w-full overflow-hidden rounded-full bg-slate-200/90 dark:bg-slate-800', className)}>
      <div
        className="h-full rounded-full bg-gradient-to-r from-electric-500 via-sky-500 to-cyan-400 transition-all duration-300"
        style={{width: `${clamped}%`}}
      />
    </div>
  );
}

export function Skeleton({className}: {className?: string}) {
  return (
    <div className={cn('animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800', className)} />
  );
}
