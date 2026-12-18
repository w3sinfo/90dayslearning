import React, {useState} from 'react';
import {AnimatePresence, motion} from 'motion/react';
import {useForm} from 'react-hook-form';
import {zodResolver} from '@hookform/resolvers/zod';
import {z} from 'zod';
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
} from 'firebase/auth';
import {CheckCircle2, Lock, Mail, RefreshCw, ShieldCheck} from 'lucide-react';
import {auth} from '@/lib/firebase/client';
import {useApp} from '@/context/AuthContext';
import {TRACKS} from '@/data/roadmaps';
import {setPendingLearningTrack} from '@/lib/firebase/firestore';
import {TrackId} from '@/types';
import {FLUID_EASE} from '@/components/ui/motion';
import {SceneErrorBoundary} from '@/components/ui/spatial3d';
import {Button, Card, Input, Select} from '@/components/ui/primitives';

const HeroCommandScene = React.lazy(() => import('@/components/three/HeroCommandScene'));

type AuthMode = 'login' | 'register' | 'forgot';

const loginSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

const registerSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(100),
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

const forgotSchema = z.object({
  email: z.string().email('Enter a valid email address'),
});

export function AuthPage() {
  const {firebaseUser, needsVerification, authError, refreshVerification, resendVerification, logout} =
    useApp();
  const [mode, setMode] = useState<AuthMode>('login');
  const [selectedCourse, setSelectedCourse] = useState<TrackId>('web-dev');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [googleLoading, setGoogleLoading] = useState(false);

  const loginForm = useForm<z.infer<typeof loginSchema>>({
    resolver: zodResolver(loginSchema),
  });
  const registerForm = useForm<z.infer<typeof registerSchema>>({
    resolver: zodResolver(registerSchema),
  });
  const forgotForm = useForm<z.infer<typeof forgotSchema>>({
    resolver: zodResolver(forgotSchema),
  });

  if (firebaseUser && needsVerification) {
    return (
      <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#080d1c] p-4 text-white">
        <div className="ambient-layer" aria-hidden="true">
          <div className="ambient-orb ambient-orb-primary" />
          <div className="ambient-orb ambient-orb-secondary" />
        </div>
        <motion.div
          initial={{opacity: 0, y: 16, scale: 0.98}}
          animate={{opacity: 1, y: 0, scale: 1}}
          transition={{duration: 0.32, ease: FLUID_EASE}}
          className="relative z-10 w-full max-w-md"
        >
          <Card glow className="space-y-5 border-[#26344D] bg-[#101A30]/85 p-7 text-slate-100">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-[#2563EB]/25 to-[#22D3EE]/25 text-[#22D3EE]">
                <Mail className="h-5 w-5" />
              </div>
              <div>
                <h1 className="font-display text-xl font-bold text-white">Verify Your Email</h1>
                <p className="text-xs text-slate-400">{firebaseUser.email}</p>
              </div>
            </div>

            <p className="text-sm leading-relaxed text-slate-300">
              We sent a verification link to your inbox. Confirm your email address to unlock your
              private 90-Day Learning Command Center.
            </p>

            {info && (
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs font-medium text-emerald-300">
                {info}
              </div>
            )}
            {error && (
              <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs font-medium text-rose-300">
                {error}
              </div>
            )}

            <div className="space-y-2.5">
              <Button
                className="w-full"
                onClick={async () => {
                  setError('');
                  await refreshVerification();
                  if (auth.currentUser && !auth.currentUser.emailVerified) {
                    setError('Email is not verified yet. Please check your inbox and click the link.');
                  }
                }}
              >
                <RefreshCw className="h-4 w-4" /> I Have Verified — Continue
              </Button>
              <Button
                variant="outline"
                className="w-full border-[#26344D] bg-[#0B1530]/60 text-slate-100 hover:bg-[#14223D]"
                onClick={async () => {
                  setError('');
                  try {
                    await resendVerification();
                    setInfo('Verification email resent. Check your inbox and spam folder.');
                  } catch (e) {
                    setError(e instanceof Error ? e.message : 'Unable to resend verification email.');
                  }
                }}
              >
                Resend Verification Email
              </Button>
              <Button
                variant="ghost"
                className="w-full text-slate-300 hover:bg-white/10 hover:text-white"
                onClick={logout}
              >
                Sign Out
              </Button>
            </div>
          </Card>
        </motion.div>
      </div>
    );
  }

  const handleGoogle = async () => {
    setError('');
    setInfo('');
    setGoogleLoading(true);
    setPendingLearningTrack(selectedCourse);
    try {
      await signInWithPopup(auth, new GoogleAuthProvider());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Google sign-in failed.');
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleLogin = async (vals: z.infer<typeof loginSchema>) => {
    setError('');
    setInfo('');
    try {
      await signInWithEmailAndPassword(auth, vals.email, vals.password);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Invalid email or password.');
    }
  };

  const handleRegister = async (vals: z.infer<typeof registerSchema>) => {
    setError('');
    setInfo('');
    setPendingLearningTrack(selectedCourse);
    try {
      const cred = await createUserWithEmailAndPassword(auth, vals.email, vals.password);
      await updateProfile(cred.user, {displayName: vals.name});
      await sendEmailVerification(cred.user);
      setInfo('Account created. Check your email to verify and access your dashboard.');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Registration failed.');
    }
  };

  const handleForgot = async (vals: z.infer<typeof forgotSchema>) => {
    setError('');
    setInfo('');
    try {
      await sendPasswordResetEmail(auth, vals.email);
      setInfo('Password reset link sent. Check your inbox and spam folder.');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not send reset email.');
    }
  };

  return (
    <div className="relative grid min-h-screen overflow-hidden bg-[#080d1c] text-[#f8fafc] lg:grid-cols-2">
      {/* Ambient lighting across full auth screen */}
      <div className="ambient-layer" aria-hidden="true">
        <div className="ambient-orb ambient-orb-primary" />
        <div className="ambient-orb ambient-orb-secondary" />
      </div>

      {/* Left Brand Showcase with Cinematic 3D Learning Scene */}
      <div className="hero-mesh-3d relative z-10 hidden flex-col justify-between p-12 text-white lg:flex">
        <div className="pointer-events-none absolute inset-x-0 top-12 h-[340px] opacity-90">
          <SceneErrorBoundary fallback={null}>
            <React.Suspense fallback={null}>
              <HeroCommandScene className="h-full w-full" />
            </React.Suspense>
          </SceneErrorBoundary>
        </div>

        <motion.div
          initial={{opacity: 0, y: -10}}
          animate={{opacity: 1, y: 0}}
          transition={{duration: 0.4, ease: FLUID_EASE}}
          className="relative z-10 flex items-center gap-3"
        >
          <div className="xp-crystal-3d flex h-10 w-10 items-center justify-center rounded-xl font-display text-lg font-extrabold text-white">
            90
          </div>
          <span className="font-display text-lg font-bold">90 Day Learning Command Center</span>
        </motion.div>

        <motion.div
          initial={{opacity: 0, y: 18}}
          animate={{opacity: 1, y: 0}}
          transition={{duration: 0.55, delay: 0.08, ease: FLUID_EASE}}
          className="relative z-10 mt-auto max-w-lg space-y-6 rounded-2xl border border-white/10 bg-[#060b18]/65 p-6"
        >
          <h1 className="font-display text-4xl font-extrabold leading-tight text-balance">
            Turn 90 focused days into{' '}
            <span className="bg-gradient-to-r from-[#22D3EE] via-[#38BDF8] to-[#C084FC] bg-clip-text text-transparent">
              measurable career leverage.
            </span>
          </h1>
          <p className="text-base leading-relaxed text-slate-300">
            Structured roadmaps across 9 engineering and design tracks, daily heatmap tracking,
            Pomodoro deep-work logging, SM-2 spaced repetition flashcards, and real-time analytics.
          </p>
          <div className="space-y-3 pt-2 text-sm text-slate-200">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#22D3EE]" />
              <span>9 complete 90-day tracks with weekly projects and capstones</span>
            </div>
            <div className="flex items-center gap-3">
              <ShieldCheck className="h-4 w-4 shrink-0 text-[#22D3EE]" />
              <span>Private Firestore sync with offline-first caching</span>
            </div>
            <div className="flex items-center gap-3">
              <Lock className="h-4 w-4 shrink-0 text-[#22D3EE]" />
              <span>Installable Progressive Web App for mobile and desktop</span>
            </div>
          </div>
        </motion.div>

        <p className="relative z-10 mt-6 text-xs text-slate-400">
          90 Day Learning Command Center · Built for focused execution
        </p>
      </div>

      {/* Right Auth Form */}
      <div className="relative z-10 flex items-center justify-center p-6 sm:p-10">
        <motion.div
          initial={{opacity: 0, y: 18, scale: 0.985}}
          animate={{opacity: 1, y: 0, scale: 1}}
          transition={{duration: 0.42, ease: FLUID_EASE}}
          className="w-full max-w-md"
        >
          <Card glow className="holo-glass space-y-6 border-[#22D3EE]/25 bg-[#101A30]/82 p-7 text-slate-100">
            <div>
              <div className="mb-4 flex items-center gap-2.5 lg:hidden">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#2563EB] via-[#0EA5E9] to-[#8B5CF6] font-display text-base font-extrabold text-white shadow-md shadow-blue-600/35">
                  90
                </div>
                <span className="font-display text-base font-bold text-white">90 Day Command Center</span>
              </div>
              <h2 className="font-display text-2xl font-bold text-white">
                {mode === 'login'
                  ? 'Sign in to your workspace'
                  : mode === 'register'
                    ? 'Create your 90-day account'
                    : 'Reset your password'}
              </h2>
              <p className="mt-1 text-sm text-[#94A3B8]">
                {mode === 'login'
                  ? 'Continue your streak and daily learning plan.'
                  : mode === 'register'
                    ? 'Pick a track and start tracking Day 1.'
                    : 'We will email you a secure password reset link.'}
              </p>
            </div>

            {(error || authError) && (
              <div className="rounded-xl border border-rose-500/35 bg-rose-500/10 p-3 text-xs font-medium text-rose-300">
                {error || authError}
              </div>
            )}

            {info && (
              <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-3 text-xs font-medium text-emerald-300">
                {info}
              </div>
            )}

            {mode !== 'forgot' && (
              <>
                <Button
                  type="button"
                  variant="outline"
                  className="w-full border-[#26344D] bg-[#0B1530]/75 text-white hover:border-[#0EA5E9]/60 hover:bg-[#14223D]"
                  onClick={handleGoogle}
                  disabled={googleLoading}
                >
                  <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M23.52 12.27c0-.85-.08-1.68-.22-2.47H12v4.67h6.46a5.52 5.52 0 0 1-2.39 3.62v3.01h3.87c2.26-2.08 3.58-5.15 3.58-8.83Z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.07 7.94-2.9l-3.87-3.01c-1.07.72-2.45 1.15-4.07 1.15-3.13 0-5.78-2.11-6.73-4.96H1.27v3.1A12 12 0 0 0 12 24Z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.27 14.28A7.2 7.2 0 0 1 4.89 12c0-.79.14-1.56.38-2.28v-3.1H1.27A12 12 0 0 0 0 12c0 1.93.46 3.76 1.27 5.38l4-3.1Z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.76c1.76 0 3.34.61 4.59 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.27 6.62l4 3.1C6.22 6.87 8.87 4.76 12 4.76Z"
                    />
                  </svg>
                  {googleLoading ? 'Connecting...' : 'Continue with Google'}
                </Button>

                <div className="relative flex items-center justify-center text-xs text-slate-400">
                  <span className="h-px flex-1 bg-[#26344D]" />
                  <span className="px-3">or with email</span>
                  <span className="h-px flex-1 bg-[#26344D]" />
                </div>
              </>
            )}

            <AnimatePresence mode="wait" initial={false}>
              {mode === 'login' && (
                <motion.form
                  key="login"
                  initial={{opacity: 0, x: -10}}
                  animate={{opacity: 1, x: 0}}
                  exit={{opacity: 0, x: 10}}
                  transition={{duration: 0.18, ease: FLUID_EASE}}
                  onSubmit={loginForm.handleSubmit(handleLogin)}
                  className="space-y-4"
                >
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                      Email Address
                    </label>
                    <Input
                      type="email"
                      placeholder="student@university.edu"
                      className="border-[#26344D] bg-[#0B1530]/85 text-white placeholder:text-slate-500"
                      {...loginForm.register('email')}
                    />
                    {loginForm.formState.errors.email && (
                      <p className="mt-1 text-xs text-rose-400">{loginForm.formState.errors.email.message}</p>
                    )}
                  </div>

                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <label className="text-xs font-semibold text-slate-300">Password</label>
                      <button
                        type="button"
                        onClick={() => {
                          setMode('forgot');
                          setError('');
                          setInfo('');
                        }}
                        className="text-xs font-medium text-[#22D3EE] hover:underline"
                      >
                        Forgot password?
                      </button>
                    </div>
                    <Input
                      type="password"
                      placeholder="••••••••"
                      className="border-[#26344D] bg-[#0B1530]/85 text-white placeholder:text-slate-500"
                      {...loginForm.register('password')}
                    />
                    {loginForm.formState.errors.password && (
                      <p className="mt-1 text-xs text-rose-400">
                        {loginForm.formState.errors.password.message}
                      </p>
                    )}
                  </div>

                  <Button type="submit" className="w-full" disabled={loginForm.formState.isSubmitting}>
                    {loginForm.formState.isSubmitting ? 'Signing in...' : 'Sign In'}
                  </Button>
                </motion.form>
              )}

              {mode === 'register' && (
                <motion.form
                  key="register"
                  initial={{opacity: 0, x: -10}}
                  animate={{opacity: 1, x: 0}}
                  exit={{opacity: 0, x: 10}}
                  transition={{duration: 0.18, ease: FLUID_EASE}}
                  onSubmit={registerForm.handleSubmit(handleRegister)}
                  className="space-y-4"
                >
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                      Full Name
                    </label>
                    <Input
                      placeholder="Aarav Sharma"
                      className="border-[#26344D] bg-[#0B1530]/85 text-white placeholder:text-slate-500"
                      {...registerForm.register('name')}
                    />
                    {registerForm.formState.errors.name && (
                      <p className="mt-1 text-xs text-rose-400">{registerForm.formState.errors.name.message}</p>
                    )}
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                      Email Address
                    </label>
                    <Input
                      type="email"
                      placeholder="aarav@example.com"
                      className="border-[#26344D] bg-[#0B1530]/85 text-white placeholder:text-slate-500"
                      {...registerForm.register('email')}
                    />
                    {registerForm.formState.errors.email && (
                      <p className="mt-1 text-xs text-rose-400">
                        {registerForm.formState.errors.email.message}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                      Password
                    </label>
                    <Input
                      type="password"
                      placeholder="Minimum 6 characters"
                      className="border-[#26344D] bg-[#0B1530]/85 text-white placeholder:text-slate-500"
                      {...registerForm.register('password')}
                    />
                    {registerForm.formState.errors.password && (
                      <p className="mt-1 text-xs text-rose-400">
                        {registerForm.formState.errors.password.message}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                      Select Course (90-Day Track)
                    </label>
                    <Select
                      value={selectedCourse}
                      className="border-[#26344D] bg-[#0B1530]/85 text-white"
                      onChange={(e) => {
                        const next = e.target.value as TrackId;
                        setSelectedCourse(next);
                        setPendingLearningTrack(next);
                      }}
                      aria-label="Select course"
                    >
                      {TRACKS.map((tr) => (
                        <option key={tr.id} value={tr.id} className="bg-[#0B1530] text-white">
                          {tr.name}
                        </option>
                      ))}
                    </Select>
                  </div>

                  <Button type="submit" className="w-full" disabled={registerForm.formState.isSubmitting}>
                    {registerForm.formState.isSubmitting ? 'Creating account...' : 'Create Account'}
                  </Button>
                </motion.form>
              )}

              {mode === 'forgot' && (
                <motion.form
                  key="forgot"
                  initial={{opacity: 0, x: -10}}
                  animate={{opacity: 1, x: 0}}
                  exit={{opacity: 0, x: 10}}
                  transition={{duration: 0.18, ease: FLUID_EASE}}
                  onSubmit={forgotForm.handleSubmit(handleForgot)}
                  className="space-y-4"
                >
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                      Account Email
                    </label>
                    <Input
                      type="email"
                      placeholder="you@example.com"
                      className="border-[#26344D] bg-[#0B1530]/85 text-white placeholder:text-slate-500"
                      {...forgotForm.register('email')}
                    />
                    {forgotForm.formState.errors.email && (
                      <p className="mt-1 text-xs text-rose-400">
                        {forgotForm.formState.errors.email.message}
                      </p>
                    )}
                  </div>
                  <Button type="submit" className="w-full" disabled={forgotForm.formState.isSubmitting}>
                    {forgotForm.formState.isSubmitting ? 'Sending...' : 'Send Reset Link'}
                  </Button>
                </motion.form>
              )}
            </AnimatePresence>

            <div className="text-center text-xs text-[#94A3B8]">
              {mode === 'login' && (
                <>
                  Don’t have an account?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setMode('register');
                      setError('');
                      setInfo('');
                    }}
                    className="font-semibold text-[#22D3EE] hover:underline"
                  >
                    Create one
                  </button>
                </>
              )}
              {mode === 'register' && (
                <>
                  Already registered?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setMode('login');
                      setError('');
                      setInfo('');
                    }}
                    className="font-semibold text-[#22D3EE] hover:underline"
                  >
                    Sign in
                  </button>
                </>
              )}
              {mode === 'forgot' && (
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setError('');
                    setInfo('');
                  }}
                  className="font-semibold text-[#22D3EE] hover:underline"
                >
                  Back to Sign In
                </button>
              )}
            </div>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}
