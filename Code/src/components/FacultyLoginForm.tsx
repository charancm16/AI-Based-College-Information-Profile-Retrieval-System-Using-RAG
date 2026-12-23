import React, { useState } from 'react';
import {
  getFacultyById,
  loginFaculty,
  validateFacultyId,
  type AuthSession,
  type DepartmentOption,
} from '../lib/auth';
import { ArrowRightIcon, EyeIcon, EyeOffIcon } from './Icons';

interface FacultyLoginFormProps {
  onSuccess: (session: AuthSession) => void;
  onErrorShake: () => void;
  onSuccessSweep: () => void;
}

const ACCENT = '#0F766E';

export const FacultyLoginForm: React.FC<FacultyLoginFormProps> = ({
  onSuccess,
  onErrorShake,
  onSuccessSweep,
}) => {
  const [facultyId, setFacultyId] = useState('');
  const [department, setDepartment] = useState<DepartmentOption>('CSE');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);

  const [facultyIdError, setFacultyIdError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [forgotNotice, setForgotNotice] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [focusedField, setFocusedField] = useState<'id' | 'dept' | 'password' | null>(null);

  const validateIdOnBlur = () => {
    setFacultyIdError(validateFacultyId(facultyId));
  };

  const validatePasswordOnBlur = () => {
    if (!password) {
      setPasswordError('Password is required.');
    } else {
      setPasswordError(null);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      setAuthError(null);
      setFacultyIdError(null);
      setPasswordError(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);

    const trimmedId = facultyId.trim().toUpperCase();
    const existingFaculty = trimmedId ? getFacultyById(trimmedId) : null;
    const nextIdErr = !trimmedId
      ? 'Faculty ID is required.'
      : !existingFaculty
        ? `Account not found for Faculty ID "${trimmedId}". Valid IDs: CSEF01–12 or ECEF01–10.`
        : null;

    const nextPassErr = !password ? 'Password is required.' : null;

    setFacultyIdError(nextIdErr);
    setPasswordError(nextPassErr);

    if (nextIdErr || nextPassErr) {
      onErrorShake();
      return;
    }

    setSubmitting(true);
    try {
      const result = await loginFaculty(trimmedId, department, password, rememberMe);

      if (!result.ok || !result.session) {
        setAuthError(result.error || 'Faculty ID, department, or password is incorrect.');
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
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="faculty-id" className="block text-xs font-semibold text-slate-700">
            Faculty ID
          </label>
          <div className="relative mt-2">
            <input
              id="faculty-id"
              type="text"
              autoComplete="username"
              value={facultyId}
              onChange={(e) => {
                setFacultyId(e.target.value.toUpperCase());
                if (facultyIdError) setFacultyIdError(null);
                if (authError) setAuthError(null);
              }}
              onFocus={() => setFocusedField('id')}
              onBlur={() => {
                setFocusedField(null);
                validateIdOnBlur();
              }}
              placeholder="CSEF01 / ECEF01"
              aria-invalid={Boolean(facultyIdError)}
              aria-describedby={facultyIdError ? 'faculty-id-error' : undefined}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 font-tech-mono text-base uppercase tracking-[0.04em] text-slate-900 placeholder-slate-400 transition-colors hover:bg-slate-50 focus:border-sky-700 focus:bg-white focus:outline-none focus:ring-4 focus:ring-sky-700/10 sm:text-sm"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute right-3 bottom-0 left-3 h-[2px] origin-center transition-transform duration-300"
              style={{
                backgroundColor: ACCENT,
                transform: focusedField === 'id' ? 'scaleX(1)' : 'scaleX(0)',
              }}
            />
          </div>
          {facultyIdError ? (
            <p
              id="faculty-id-error"
              role="status"
              aria-live="polite"
              className="mt-1.5 text-xs font-medium text-sky-600"
            >
              {facultyIdError}
            </p>
          ) : null}
        </div>

        <div>
          <label
            htmlFor="faculty-department"
            className="block text-xs font-semibold text-slate-700"
          >
            Department
          </label>
          <div className="relative mt-2">
            <select
              id="faculty-department"
              value={department}
              onChange={(e) => {
                setDepartment(e.target.value as DepartmentOption);
                if (authError) setAuthError(null);
              }}
              onFocus={() => setFocusedField('dept')}
              onBlur={() => setFocusedField(null)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-3 text-base text-slate-900 transition-colors hover:bg-slate-50 focus:border-sky-700 focus:bg-white focus:outline-none focus:ring-4 focus:ring-sky-700/10 sm:text-sm"
            >
              <option value="CSE">Computer Science and Engineering (CSE)</option>
              <option value="ECE">Electronics and Communication Engineering (ECE)</option>
            </select>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute right-3 bottom-0 left-3 h-[2px] origin-center transition-transform duration-300"
              style={{
                backgroundColor: ACCENT,
                transform: focusedField === 'dept' ? 'scaleX(1)' : 'scaleX(0)',
              }}
            />
          </div>
        </div>
      </div>

      <div>
        <label htmlFor="faculty-password" className="block text-xs font-semibold text-slate-700">
          Password
        </label>
        <div className="relative mt-2">
          <input
            id="faculty-password"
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
            placeholder="Enter password"
            aria-invalid={Boolean(passwordError)}
            aria-describedby={passwordError ? 'faculty-password-error' : undefined}
            className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-3 pl-4 pr-12 text-base text-slate-900 placeholder-slate-400 transition-colors hover:bg-slate-50 focus:border-sky-700 focus:bg-white focus:outline-none focus:ring-4 focus:ring-sky-700/10 sm:text-sm"
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? 'Hide faculty password' : 'Show faculty password'}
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
            id="faculty-password-error"
            role="status"
            aria-live="polite"
            className="mt-1.5 text-xs font-medium text-sky-600"
          >
            {passwordError}
          </p>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <label htmlFor="faculty-remember" className="inline-flex cursor-pointer items-center gap-2 text-slate-600">
          <input
            id="faculty-remember"
            type="checkbox"
            checked={rememberMe}
            onChange={(e) => setRememberMe(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 accent-sky-700"
          />
          <span>Remember me</span>
        </label>

        <button
          type="button"
          onClick={() => setForgotNotice((prev) => !prev)}
          className="font-medium text-sky-700 underline-offset-4 hover:text-sky-900 hover:underline"
        >
          Forgot password?
        </button>
      </div>

      {forgotNotice ? (
        <p
          role="status"
          aria-live="polite"
          className="rounded-xl border border-sky-200 bg-sky-50 px-3.5 py-2.5 text-xs text-sky-800"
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
        className="group inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-sky-700 px-5 py-3 text-sm font-semibold text-white shadow-sm transition-all hover:bg-sky-800 disabled:cursor-not-allowed disabled:opacity-60"
      >
        <span>{submitting ? 'Signing in...' : 'Sign in to Faculty Portal'}</span>
        {!submitting ? (
          <ArrowRightIcon className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
        ) : null}
      </button>
    </form>
  );
};
