import React, { useState } from 'react';
import {
  getStudentById,
  loginStudent,
  validateStudentRollNumber,
  type AuthSession,
} from '../lib/auth';
import { ArrowRightIcon, EyeIcon, EyeOffIcon } from './Icons';

interface StudentLoginFormProps {
  onSuccess: (session: AuthSession) => void;
  onErrorShake: () => void;
  onSuccessSweep: () => void;
}

const ACCENT = '#0F172A';

export const StudentLoginForm: React.FC<StudentLoginFormProps> = ({
  onSuccess,
  onErrorShake,
  onSuccessSweep,
}) => {
  const [rollNumber, setRollNumber] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);

  const [rollError, setRollError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [forgotNotice, setForgotNotice] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [focusedField, setFocusedField] = useState<'roll' | 'password' | null>(null);

  const validateRollOnBlur = () => {
    setRollError(validateStudentRollNumber(rollNumber));
  };

  const validatePasswordOnBlur = () => {
    if (!password) {
      setPasswordError('Password is required.');
    } else if (password.length < 8) {
      setPasswordError('Password must be at least 8 characters.');
    } else {
      setPasswordError(null);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      setAuthError(null);
      setRollError(null);
      setPasswordError(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);

    const trimmedRoll = rollNumber.trim().toUpperCase();
    const existingStudent = trimmedRoll ? getStudentById(trimmedRoll) : null;
    const nextRollErr = !trimmedRoll
      ? 'Roll number is required.'
      : !existingStudent
        ? `Account not found for Student ID "${trimmedRoll}". Valid IDs: HTECSE001–045 or HTEECE001–040.`
        : null;

    const nextPassErr = !password
      ? 'Password is required.'
      : password.length < 8
        ? 'Password must be at least 8 characters.'
        : null;

    setRollError(nextRollErr);
    setPasswordError(nextPassErr);

    if (nextRollErr || nextPassErr) {
      onErrorShake();
      return;
    }

    setSubmitting(true);
    try {
      const result = await loginStudent(trimmedRoll, password, rememberMe);

      if (!result.ok || !result.session) {
        setAuthError(result.error || 'Roll number or password is incorrect.');
        onErrorShake();
        return;
      }

      onSuccessSweep();
      onSuccess(result.session);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} onKeyDown={handleKeyDown} noValidate className="space-y-5">
      <div>
        <div className="flex items-center justify-between">
          <label htmlFor="student-roll" className="block text-xs font-semibold text-slate-700">
            Roll Number
          </label>
          <span className="font-tech-mono text-[11px] text-slate-400">
            HTECSE001–045 / HTEECE001–040
          </span>
        </div>
        <div className="relative mt-2">
          <input
            id="student-roll"
            type="text"
            autoComplete="username"
            value={rollNumber}
            onChange={(e) => {
              setRollNumber(e.target.value.toUpperCase());
              if (rollError) setRollError(null);
              if (authError) setAuthError(null);
            }}
            onFocus={() => setFocusedField('roll')}
            onBlur={() => {
              setFocusedField(null);
              validateRollOnBlur();
            }}
            placeholder="HTECSE001"
            aria-invalid={Boolean(rollError)}
            aria-describedby={rollError ? 'student-roll-error' : undefined}
            className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 font-tech-mono text-base uppercase tracking-[0.05em] text-slate-900 placeholder-slate-400 transition-colors hover:bg-slate-50 focus:border-slate-900 focus:bg-white focus:outline-none focus:ring-4 focus:ring-slate-900/5 sm:text-sm"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-3 bottom-0 left-3 h-[2px] origin-center transition-transform duration-300"
            style={{
              backgroundColor: ACCENT,
              transform: focusedField === 'roll' ? 'scaleX(1)' : 'scaleX(0)',
            }}
          />
        </div>
        {rollError ? (
          <p
            id="student-roll-error"
            role="status"
            aria-live="polite"
            className="mt-1.5 text-xs font-medium text-sky-600"
          >
            {rollError}
          </p>
        ) : null}
      </div>

      <div>
        <label htmlFor="student-password" className="block text-xs font-semibold text-slate-700">
          Password
        </label>
        <div className="relative mt-2">
          <input
            id="student-password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (passwordError) setPasswordError(null);
              if (authError) setAuthError(null);
            }}
            onFocus={() => setFocusedField('password')}
            onBlur={() => {
              setFocusedField(null);
              validatePasswordOnBlur();
            }}
            placeholder="Enter password (min. 8 characters)"
            aria-invalid={Boolean(passwordError)}
            aria-describedby={passwordError ? 'student-password-error' : undefined}
            className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-3 pl-4 pr-12 text-base text-slate-900 placeholder-slate-400 transition-colors hover:bg-slate-50 focus:border-slate-900 focus:bg-white focus:outline-none focus:ring-4 focus:ring-slate-900/5 sm:text-sm"
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? 'Hide student password' : 'Show student password'}
            className="absolute top-1/2 right-1.5 inline-flex min-h-[44px] min-w-[44px] -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 transition-colors hover:text-slate-900"
          >
            {showPassword ? <EyeOffIcon /> : <EyeIcon />}
          </button>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-3 bottom-0 left-3 h-[2px] origin-center transition-transform duration-300"
            style={{
              backgroundColor: ACCENT,
              transform: focusedField === 'password' ? 'scaleX(1)' : 'scaleX(0)',
            }}
          />
        </div>
        {passwordError ? (
          <p
            id="student-password-error"
            role="status"
            aria-live="polite"
            className="mt-1.5 text-xs font-medium text-sky-600"
          >
            {passwordError}
          </p>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <label htmlFor="student-remember" className="inline-flex cursor-pointer items-center gap-2 text-slate-600">
          <input
            id="student-remember"
            type="checkbox"
            checked={rememberMe}
            onChange={(e) => setRememberMe(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 accent-slate-900"
          />
          <span>Remember me</span>
        </label>

        <button
          type="button"
          onClick={() => setForgotNotice((prev) => !prev)}
          className="font-medium text-slate-600 underline-offset-4 hover:text-slate-900 hover:underline"
        >
          Forgot password?
        </button>
      </div>

      {forgotNotice ? (
        <p
          role="status"
          aria-live="polite"
          className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-700"
        >
          Password reset is handled by the college administration.
        </p>
      ) : null}

      {authError ? (
        <p
          role="alert"
          aria-live="polite"
          className="rounded-xl border border-sky-200 bg-sky-50 px-3.5 py-2.5 text-xs font-medium text-sky-700"
        >
          {authError}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={submitting}
        className="group inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-sky-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition-all hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-60"
      >
        <span>{submitting ? 'Signing in...' : 'Sign in to Student Portal'}</span>
        {!submitting ? (
          <ArrowRightIcon className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
        ) : null}
      </button>
    </form>
  );
};
