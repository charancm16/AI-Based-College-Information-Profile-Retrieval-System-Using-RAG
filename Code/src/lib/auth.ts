// Local frontend authentication & session management using verified local JSON datasets.
// Replace with a secure backend (hashed passwords, server-side sessions, HTTPS, rate limiting) before production use.

import studentsRaw from '../data/students.json';
import facultyRaw from '../data/faculty.json';
import type { FacultyMember, Student } from '../types/college';

export type PortalRole = 'student' | 'faculty';
export type DepartmentOption = 'CSE' | 'ECE';

export interface StudentCredentials {
  rollNumber: string;
  password: string;
  rememberMe?: boolean;
}

export interface FacultyCredentials {
  facultyId: string;
  department: DepartmentOption;
  password: string;
  rememberMe?: boolean;
}

export interface AuthSession {
  role: PortalRole;
  identifier: string;
  department?: DepartmentOption;
  rememberMe: boolean;
  authenticatedAt: string;
}

export interface AuthResult {
  ok: boolean;
  session?: AuthSession;
  student?: Student;
  faculty?: FacultyMember;
  error?: string;
}

const SESSION_STORAGE_KEY = 'htet_portal_session';
let memorySession: AuthSession | null = null;

// O(1) lookup index keyed by uppercase Student ID across all 85 records (45 CSE + 40 ECE).
const STUDENTS_BY_ID = new Map<string, Student>(
  (studentsRaw as Student[]).map((s) => [s.userId.trim().toUpperCase(), s])
);

// O(1) lookup index keyed by uppercase Faculty ID across all 22 records (12 CSE + 10 ECE).
const FACULTY_BY_ID = new Map<string, FacultyMember>(
  (facultyRaw as FacultyMember[]).map((f) => [f.facultyId.trim().toUpperCase(), f])
);

export function getAllStudentsCount(): number {
  return STUDENTS_BY_ID.size;
}

export function getStudentById(studentId: string): Student | null {
  const normalized = studentId.trim().toUpperCase();
  if (!normalized) return null;
  return STUDENTS_BY_ID.get(normalized) ?? null;
}

export function getAllFacultyCount(): number {
  return FACULTY_BY_ID.size;
}

export function getFacultyById(facultyId: string): FacultyMember | null {
  const normalized = facultyId.trim().toUpperCase();
  if (!normalized) return null;
  return FACULTY_BY_ID.get(normalized) ?? null;
}

/**
 * Validates HTET student roll numbers:
 * - CSE: HTECSE001 to HTECSE045
 * - ECE: HTEECE001 to HTEECE040
 */
export function validateStudentRollNumber(raw: string): string | null {
  const value = raw.trim().toUpperCase();
  if (!value) return 'Roll number is required.';

  if (value.startsWith('HTECSE')) {
    if (!/^HTECSE0(0[1-9]|[1-3]\d|4[0-5])$/.test(value)) {
      return 'CSE roll number must be between HTECSE001 and HTECSE045.';
    }
    return null;
  }

  if (value.startsWith('HTEECE')) {
    if (!/^HTEECE0(0[1-9]|[1-3]\d|40)$/.test(value)) {
      return 'ECE roll number must be between HTEECE001 and HTEECE040.';
    }
    return null;
  }

  return 'Roll number must begin with HTECSE (001–045) or HTEECE (001–040).';
}

/**
 * Validates HTET faculty IDs from the local dataset:
 * - CSE: CSEF01 to CSEF12
 * - ECE: ECEF01 to ECEF10
 */
export function validateFacultyId(raw: string): string | null {
  const value = raw.trim().toUpperCase();
  if (!value) return 'Faculty ID is required.';

  if (value.startsWith('CSEF')) {
    if (!/^CSEF(0[1-9]|1[0-2])$/.test(value)) {
      return 'CSE Faculty ID must be between CSEF01 and CSEF12.';
    }
    return null;
  }

  if (value.startsWith('ECEF')) {
    if (!/^ECEF(0[1-9]|10)$/.test(value)) {
      return 'ECE Faculty ID must be between ECEF01 and ECEF10.';
    }
    return null;
  }

  return 'Faculty ID must be CSEF01–CSEF12 or ECEF01–ECEF10.';
}

function persistSession(session: AuthSession | null): void {
  memorySession = session;
  if (typeof window === 'undefined') return;
  try {
    if (session) {
      // Store only non-sensitive session identifier metadata; never store passwords or profile records.
      window.sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
    } else {
      window.sessionStorage.removeItem(SESSION_STORAGE_KEY);
    }
  } catch {
    // Fallback to in-memory session if sessionStorage is restricted.
  }
}

function isValidSession(session: AuthSession | null): session is AuthSession {
  if (!session || !session.role || !session.identifier) return false;
  if (session.role === 'student') {
    return Boolean(getStudentById(session.identifier));
  }
  if (session.role === 'faculty') {
    return Boolean(getFacultyById(session.identifier));
  }
  return false;
}

export function getSession(): AuthSession | null {
  if (memorySession) {
    if (!isValidSession(memorySession)) {
      persistSession(null);
      return null;
    }
    return memorySession;
  }

  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthSession;
    if (!isValidSession(parsed)) {
      persistSession(null);
      return null;
    }
    memorySession = parsed;
    return parsed;
  } catch {
    persistSession(null);
    return null;
  }
}

export function getCurrentStudent(): Student | null {
  const session = getSession();
  if (!session || session.role !== 'student') return null;
  return getStudentById(session.identifier);
}

export function getCurrentFaculty(): FacultyMember | null {
  const session = getSession();
  if (!session || session.role !== 'faculty') return null;
  return getFacultyById(session.identifier);
}

export function logout(): void {
  persistSession(null);
}

export function logoutStudent(): void {
  logout();
}

export function logoutFaculty(): void {
  logout();
}

export function validateStudentCredentials(
  studentId: string,
  password: string
): { ok: boolean; student?: Student; error?: string } {
  const normalizedId = studentId.trim().toUpperCase();
  if (!normalizedId) {
    return { ok: false, error: 'Student ID is required.' };
  }

  const student = getStudentById(normalizedId);
  if (!student) {
    return {
      ok: false,
      error: `Account not found for Student ID "${normalizedId}".`,
    };
  }

  if (password !== student.password) {
    return {
      ok: false,
      error: 'Roll number or password is incorrect.',
    };
  }

  return { ok: true, student };
}

export function validateFacultyCredentials(
  facultyId: string,
  department: DepartmentOption,
  password: string
): { ok: boolean; faculty?: FacultyMember; error?: string } {
  const normalizedId = facultyId.trim().toUpperCase();
  if (!normalizedId) {
    return { ok: false, error: 'Faculty ID is required.' };
  }

  const faculty = getFacultyById(normalizedId);
  if (!faculty) {
    return {
      ok: false,
      error: `Account not found for Faculty ID "${normalizedId}".`,
    };
  }

  if (faculty.department !== department) {
    return {
      ok: false,
      error: `Faculty ID "${normalizedId}" belongs to ${faculty.department}, not ${department}.`,
    };
  }

  if (password !== faculty.password) {
    return {
      ok: false,
      error: 'Faculty ID, department, or password is incorrect.',
    };
  }

  return { ok: true, faculty };
}

export async function loginStudent(
  studentId: string,
  password: string,
  rememberMe = false
): Promise<AuthResult> {
  await new Promise((resolve) => setTimeout(resolve, 350));

  const check = validateStudentCredentials(studentId, password);
  if (!check.ok || !check.student) {
    return { ok: false, error: check.error };
  }

  const session: AuthSession = {
    role: 'student',
    identifier: check.student.userId,
    department: check.student.userId.startsWith('HTEECE') ? 'ECE' : 'CSE',
    rememberMe,
    authenticatedAt: new Date().toISOString(),
  };

  persistSession(session);
  return { ok: true, session, student: check.student };
}

export async function loginFaculty(
  facultyId: string,
  department: DepartmentOption,
  password: string,
  rememberMe = false
): Promise<AuthResult> {
  await new Promise((resolve) => setTimeout(resolve, 350));

  const check = validateFacultyCredentials(facultyId, department, password);
  if (!check.ok || !check.faculty) {
    return { ok: false, error: check.error };
  }

  const session: AuthSession = {
    role: 'faculty',
    identifier: check.faculty.facultyId,
    department: check.faculty.department,
    rememberMe,
    authenticatedAt: new Date().toISOString(),
  };

  persistSession(session);
  return { ok: true, session, faculty: check.faculty };
}

export async function login(
  role: 'student',
  credentials: StudentCredentials
): Promise<AuthResult>;
export async function login(
  role: 'faculty',
  credentials: FacultyCredentials
): Promise<AuthResult>;
export async function login(
  role: PortalRole,
  credentials: StudentCredentials | FacultyCredentials
): Promise<AuthResult> {
  if (role === 'student') {
    const creds = credentials as StudentCredentials;
    return loginStudent(creds.rollNumber, creds.password, Boolean(creds.rememberMe));
  }

  const creds = credentials as FacultyCredentials;
  return loginFaculty(
    creds.facultyId,
    creds.department,
    creds.password,
    Boolean(creds.rememberMe)
  );
}
