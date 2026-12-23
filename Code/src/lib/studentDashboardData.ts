import curriculumRaw from '../data/curriculum.json';
import facultyRaw from '../data/faculty.json';
import extrasRaw from '../data/student-dashboard-extras.json';
import type {
  BranchCode,
  CurriculumData,
  FacultyMember,
  Student,
  SubjectCategory,
} from '../types/college';

export type SubjectStatus = 'Completed' | 'In Progress' | 'Pending' | 'Live';

export interface StudentSubjectRow {
  code: string;
  name: string;
  category: SubjectCategory;
  creditsOrLessons: string;
  duration: string;
  facultyName: string;
  facultyDesignation: string;
  facultyEmail: string;
  status: SubjectStatus;
  classesHeld: number;
}

export interface WeeklyActivityData {
  targetHours: number;
  completedHours: number;
  dailyProgressPercent: number;
  days: { day: string; hours: number }[];
}

export interface UpcomingClassItem {
  id: string;
  time: string;
  title: string;
  mode: 'Online' | 'Offline';
}

export interface AssignmentItem {
  id: string;
  title: string;
  dueDate: string;
  dueTime: string;
  status: SubjectStatus;
}

export function clampPercent(value: number | null | undefined): number {
  if (typeof value !== 'number' || Number.isNaN(value)) return 0;
  return Math.min(100, Math.max(0, value));
}

export function formatPercent(value: number | null | undefined): string {
  if (typeof value !== 'number' || Number.isNaN(value)) return '0.00%';
  return `${Math.max(0, value).toFixed(2)}%`;
}

export function formatCgpa(value: number | null | undefined): string {
  if (typeof value !== 'number' || Number.isNaN(value)) return '0.00';
  return Math.max(0, value).toFixed(2);
}

export function getFirstName(fullName: string | null | undefined): string {
  if (!fullName) return 'Student';
  const cleaned = fullName.trim();
  if (!cleaned) return 'Student';
  return cleaned.split(/\s+/)[0] || 'Student';
}

export function getInitials(fullName: string | null | undefined): string {
  if (!fullName) return 'ST';
  const cleaned = fullName.trim().replace(/^(Dr|Mr|Ms|Mrs|Prof)\.?\s+/i, '');
  const parts = (cleaned || fullName).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'ST';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function resolveBranchCode(student: Student): BranchCode {
  if (student.userId.toUpperCase().startsWith('HTEECE') || student.branch.toUpperCase().includes('ECE')) {
    return 'ECE';
  }
  return 'CSE';
}

// Build O(1) lookup from subject code -> assigned faculty member
const FACULTY_BY_SUBJECT_CODE = new Map<string, { faculty: FacultyMember; classesHeld: number }>();
for (const member of facultyRaw as FacultyMember[]) {
  for (const subj of member.subjects) {
    FACULTY_BY_SUBJECT_CODE.set(subj.code.toUpperCase(), {
      faculty: member,
      classesHeld: subj.classesHeld,
    });
  }
}

export function getStudentSubjects(student: Student): StudentSubjectRow[] {
  const branch = resolveBranchCode(student);
  const curriculum = curriculumRaw as CurriculumData;
  const semNumber = Math.min(8, Math.max(1, Number(student.semester) || 8));

  const semesterRecord = curriculum.semesters.find(
    (s) => s.branch === branch && s.semester === semNumber
  );

  if (!semesterRecord) return [];

  return semesterRecord.subjects.map((subj, idx) => {
    const match = FACULTY_BY_SUBJECT_CODE.get(subj.code.toUpperCase());
    const isPracticalOrLab =
      subj.category === 'Lab' || subj.category === 'Practical' || subj.category === 'Project';

    const status: SubjectStatus =
      student.finalResult === 'PASS'
        ? idx < 4
          ? 'Completed'
          : idx === 4
            ? 'In Progress'
            : 'Completed'
        : idx % 3 === 0
          ? 'Pending'
          : idx % 3 === 1
            ? 'In Progress'
            : 'Live';

    return {
      code: subj.code,
      name: subj.name,
      category: subj.category,
      creditsOrLessons: isPracticalOrLab ? '2 Credits · 12–16 Labs' : '4 Credits · 40 Lessons',
      duration: match ? `${match.classesHeld} hrs` : isPracticalOrLab ? '16 hrs' : '40 hrs',
      facultyName: match?.faculty.fullName ?? `${branch} Faculty`,
      facultyDesignation: match?.faculty.designation ?? 'Department Faculty',
      facultyEmail: match?.faculty.email ?? 'info@htet.example',
      status,
      classesHeld: match?.classesHeld ?? (isPracticalOrLab ? 16 : 40),
    };
  });
}

export function getStudentDashboardExtras(): {
  weeklyActivity: WeeklyActivityData;
  upcomingClasses: UpcomingClassItem[];
  assignments: AssignmentItem[];
} {
  return extrasRaw as {
    weeklyActivity: WeeklyActivityData;
    upcomingClasses: UpcomingClassItem[];
    assignments: AssignmentItem[];
  };
}
