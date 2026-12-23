import fs from 'node:fs';
import path from 'node:path';
import { buildPolicyContextSection, type CollegePoliciesBundle } from './src/lib/policySearch';

interface FacultySubjectItem {
  semester: number;
  code: string;
  subjectName: string;
  category: string;
  classesHeld: number;
}

interface FacultyItem {
  facultyId: string;
  fullName: string;
  department: string;
  designation: string;
  qualification: string;
  experienceLabel?: string;
  experience?: number;
  email: string;
  phone: string;
  subjects: FacultySubjectItem[];
}

interface StudentItem {
  userId: string;
  fullName: string;
  branch: string;
  department?: string;
  year: number;
  semester: number;
  email: string;
  phone: string;
  cgpa: number;
  marksObtained: number;
  totalMarks: number;
  overallPercentage: number;
  grade: string;
  backlogSubjects: number;
  finalResult: string;
  classesAttended: number;
  totalClasses: number;
  overallAttendance: number;
  subjectsBelow75: number;
  attendanceStatus: string;
}

interface SubjectMasterItem {
  branch: string;
  semester: number;
  code: string;
  name: string;
  category: string;
  maxMarks: number;
}

interface StudentMarksEntry {
  rollNumber: string;
  studentName: string;
  branch: string;
  semesters: Array<{
    semester: number;
    maxMarks: number;
    totalMarks?: number;
    percentage?: number;
    result?: string;
    subjects: Array<{ code: string; marks: number }>;
  }>;
}

interface MarksFile {
  students: StudentMarksEntry[];
}

interface TimetablePeriodCell {
  period: string;
  code: string | null;
  subject: string | null;
  faculty: string | null;
  type: string;
  span: number;
}

interface TimetableFile {
  branch: string;
  section: string;
  semesters: Record<
    string,
    {
      year: string;
      term: string;
      days: Record<string, TimetablePeriodCell[]>;
    }
  >;
}

interface CachedDatasets {
  college: Record<string, unknown>;
  faculty: FacultyItem[];
  students: StudentItem[];
  subjects: SubjectMasterItem[];
  marksByRoll: Map<string, StudentMarksEntry>;
  timetableCse: TimetableFile | null;
  timetableEce: TimetableFile | null;
  collegePolicies: CollegePoliciesBundle | null;
  compactFacultyTable: string;
  compactStudentTable: string;
  compactCollegeSummary: string;
}

let cached: CachedDatasets | null = null;

function readJsonSafe<T>(filePath: string, fallback: T): T {
  try {
    if (!fs.existsSync(filePath)) return fallback;
    return JSON.parse(fs.readFileSync(filePath, 'utf8')) as T;
  } catch {
    return fallback;
  }
}

function loadDatasets(rootDir: string): CachedDatasets {
  if (cached) return cached;

  const dataDir = path.resolve(rootDir, 'src', 'data');
  const college = readJsonSafe<Record<string, unknown>>(path.join(dataDir, 'college.json'), {});
  const faculty = readJsonSafe<FacultyItem[]>(path.join(dataDir, 'faculty.json'), []);
  const students = readJsonSafe<StudentItem[]>(path.join(dataDir, 'students.json'), []);
  const subjects = readJsonSafe<SubjectMasterItem[]>(path.join(dataDir, 'subjects.json'), []);
  const marksCse = readJsonSafe<MarksFile>(path.join(dataDir, 'marks-cse.json'), { students: [] });
  const marksEce = readJsonSafe<MarksFile>(path.join(dataDir, 'marks-ece.json'), { students: [] });
  const timetableCse = readJsonSafe<TimetableFile | null>(path.join(dataDir, 'timetable_cse.json'), null);
  const timetableEce = readJsonSafe<TimetableFile | null>(path.join(dataDir, 'timetable_ece.json'), null);
  const collegePolicies = readJsonSafe<CollegePoliciesBundle | null>(
    path.join(dataDir, 'collegePolicies.json'),
    null
  );

  const marksByRoll = new Map<string, StudentMarksEntry>();
  for (const s of [...(marksCse.students || []), ...(marksEce.students || [])]) {
    marksByRoll.set(s.rollNumber.toUpperCase(), s);
  }

  const compactFacultyTable = faculty
    .map((f) => {
      const codes = f.subjects.map((s) => `${s.code}(S${s.semester}:${s.classesHeld}h)`).join(', ');
      const exp = f.experienceLabel ?? `${f.experience ?? ''} yrs`;
      return `${f.facultyId} | ${f.fullName} | ${f.department} | ${f.designation} | ${f.qualification} | ${exp} | ${f.email} | ${f.phone} | Subjects[${f.subjects.length}]: ${codes}`;
    })
    .join('\n');

  const compactStudentTable = students
    .map(
      (s) =>
        `${s.userId} | ${s.fullName} | ${s.branch} | CGPA:${s.cgpa} | ${s.marksObtained}/${s.totalMarks} (${s.overallPercentage}%) | Grade:${s.grade} | Backlogs:${s.backlogSubjects} | ${s.finalResult} | Att:${s.overallAttendance}% (${s.attendanceStatus}) | Email:${s.email} | Ph:${s.phone}`
    )
    .join('\n');

  const leadership = Array.isArray(college.leadership)
    ? (college.leadership as Array<{ role?: string; name?: string; experience?: string }>)
        .map((l) => `${l.role}: ${l.name} (${l.experience})`)
        .join('; ')
    : '';
  const compactCollegeSummary =
    `Institution: High Tech Engineering and Technology (HTET, Code HTET2026, Vijayawada, AP). ` +
    `Branches: CSE (45 students HTECSE001-HTECSE045, HOD Dr. A. Kiran), ECE (40 students HTEECE001-HTEECE040, HOD Dr. V. Swathi). ` +
    (leadership ? `Leadership: ${leadership}` : '');

  cached = {
    college,
    faculty,
    students,
    subjects,
    marksByRoll,
    timetableCse,
    timetableEce,
    collegePolicies,
    compactFacultyTable,
    compactStudentTable,
    compactCollegeSummary,
  };
  return cached;
}

export function buildFullDatasetContext(
  rootDir: string,
  prompt: string,
  loggedInFacultyId?: string,
  fallbackContext?: string
): string {
  const ds = loadDatasets(rootDir);
  const q = prompt.toUpperCase();
  const qLower = prompt.toLowerCase();

  const sections: string[] = [
    `COLLEGE OVERVIEW:\n${ds.compactCollegeSummary}`,
  ];

  if (loggedInFacultyId) {
    const activeFac = ds.faculty.find(
      (f) => f.facultyId.toUpperCase() === loggedInFacultyId.toUpperCase()
    );
    if (activeFac) {
      const subjDetail = activeFac.subjects
        .map((s) => `  - Sem ${s.semester} | ${s.code} | ${s.subjectName} | ${s.category} | ${s.classesHeld} hrs`)
        .join('\n');
      sections.push(
        `LOGGED-IN FACULTY:\n${activeFac.facultyId} | ${activeFac.fullName} | ${activeFac.department} | ${activeFac.designation} | ${activeFac.qualification}\nAssigned Subjects:\n${subjDetail}`
      );
    }
  } else if (fallbackContext) {
    sections.push(`SESSION CONTEXT:\n${fallbackContext}`);
  }

  // Always provide complete 22-faculty & 85-student indexes (compact ~11KB total)
  sections.push(`ALL 22 FACULTY MEMBERS (CSEF01-CSEF12, ECEF01-ECEF10):\n${ds.compactFacultyTable}`);
  sections.push(`ALL 85 STUDENTS (HTECSE001-HTECSE045, HTEECE001-HTEECE040):\n${ds.compactStudentTable}`);

  // Deep Retrieval 1: Specific student roll numbers or name matches -> full semester-by-semester marks
  const rollMatches = Array.from(new Set(q.match(/HTE(?:CSE|ECE)\d{3}/g) || []));
  const nameMatches = ds.students
    .filter((s) => {
      const parts = s.fullName.toLowerCase().split(/\s+/);
      return parts.some((p) => p.length >= 4 && qLower.includes(p));
    })
    .slice(0, 5)
    .map((s) => s.userId);

  const targetRolls = Array.from(new Set([...rollMatches, ...nameMatches])).slice(0, 6);
  if (targetRolls.length > 0) {
    const marksBlocks: string[] = [];
    for (const roll of targetRolls) {
      const entry = ds.marksByRoll.get(roll.toUpperCase());
      if (!entry) continue;
      const semLines = entry.semesters
        .map((sem) => {
          const subs = sem.subjects.map((sub) => `${sub.code}:${sub.marks}`).join(', ');
          return `  Sem ${sem.semester} (${sem.totalMarks ?? ''}/${sem.maxMarks}, ${sem.percentage ?? ''}%, ${sem.result ?? ''}): ${subs}`;
        })
        .join('\n');
      marksBlocks.push(`${entry.rollNumber} (${entry.studentName}, ${entry.branch}):\n${semLines}`);
    }
    if (marksBlocks.length > 0) {
      sections.push(`DETAILED SUBJECT MARKS FOR MATCHED STUDENTS:\n${marksBlocks.join('\n')}`);
    }
  }

  // Deep Retrieval 2: Specific subject codes or semester curriculum
  const codeMatches = Array.from(new Set(q.match(/HT[CE]\d{2}\*?/g) || []));
  const semMatch = qLower.match(/sem(?:ester)?\s*(\d)/);
  if (codeMatches.length > 0 || semMatch || qLower.includes('curriculum') || qLower.includes('subject')) {
    const semNum = semMatch ? parseInt(semMatch[1], 10) : null;
    const matchedSubjects = ds.subjects
      .filter((sub) => {
        if (codeMatches.length > 0 && codeMatches.includes(sub.code.toUpperCase())) return true;
        if (semNum && sub.semester === semNum) return true;
        return false;
      })
      .slice(0, 30);
    if (matchedSubjects.length > 0) {
      const subLines = matchedSubjects
        .map((s) => `${s.branch} Sem ${s.semester} | ${s.code} | ${s.name} | ${s.category} (Max ${s.maxMarks})`)
        .join('\n');
      sections.push(`SUBJECT MASTER RECORDS:\n${subLines}`);
    }
  }

  // Deep Retrieval 3: Timetable queries
  if (
    qLower.includes('timetable') ||
    qLower.includes('schedule') ||
    qLower.includes('period') ||
    qLower.includes('monday') ||
    qLower.includes('tuesday') ||
    qLower.includes('wednesday') ||
    qLower.includes('thursday') ||
    qLower.includes('friday') ||
    qLower.includes('saturday')
  ) {
    const targetSem = semMatch ? semMatch[1] : '1';
    const includeCse = qLower.includes('cse') || !qLower.includes('ece');
    const includeEce = qLower.includes('ece') || !qLower.includes('cse');
    const ttBlocks: string[] = [];

    for (const [label, tt] of [
      ['CSE', includeCse ? ds.timetableCse : null],
      ['ECE', includeEce ? ds.timetableEce : null],
    ] as const) {
      const semObj = tt?.semesters?.[targetSem];
      if (!semObj) continue;
      const dayLines = Object.entries(semObj.days)
        .map(([day, cells]) => {
          const slots = cells
            .map((c) =>
              c.type === 'free'
                ? `${c.period}:Free`
                : `${c.period}${c.span > 1 ? `(${c.span}P)` : ''}:${c.code}-${c.subject}(${c.faculty})`
            )
            .join(' | ');
          return `  ${day}: ${slots}`;
        })
        .join('\n');
      ttBlocks.push(`${label} Sem ${targetSem} (${semObj.year}, ${semObj.term}):\n${dayLines}`);
    }
    if (ttBlocks.length > 0) {
      sections.push(`CLASS WORKING TIMETABLE:\n${ttBlocks.join('\n')}`);
    }
  }

  // Deep Retrieval 4: Official HTET College Policies (25 policy docs + 7 JSON rulebooks)
  const policySection = buildPolicyContextSection(ds.collegePolicies, prompt);
  if (policySection) {
    sections.push(policySection);
  }

  return sections.join('\n\n');
}
