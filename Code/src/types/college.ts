export interface TrackedField<T = string> {
  value: T;
  isPlaceholder: boolean;
  note?: string;
  sourceNote?: string;
  acres?: number;
  numericValue?: number;
}

export interface LeadershipMember {
  position: string;
  name: string;
  experienceYears: number;
  experienceLabel: string;
}

export interface DepartmentInfo {
  code: 'CSE' | 'ECE';
  name: string;
  hod: string;
  degree: string;
  batchSize: number;
  rollRange: string;
  subjectRange: string;
}

export interface CollegeData {
  general: {
    collegeName: TrackedField;
    shortName: TrackedField;
    collegeType: TrackedField;
    established: TrackedField<number>;
    collegeCode: TrackedField;
    university: TrackedField;
    affiliation: TrackedField;
    approval: TrackedField;
    accreditation: TrackedField;
    institutionCategory: TrackedField;
    campusType: TrackedField;
    campusArea: TrackedField;
    languageOfInstruction: TrackedField;
    academicSystem: TrackedField;
    workingDays: TrackedField;
    collegeTiming: TrackedField;
    academicYear: TrackedField;
  };
  contact: {
    address: TrackedField;
    area: TrackedField;
    city: TrackedField;
    district: TrackedField;
    state: TrackedField;
    country: TrackedField;
    pinCode: TrackedField;
    phone: TrackedField;
    alternativePhone: TrackedField;
    generalEmail: TrackedField;
    website: TrackedField;
    admissionEmail: TrackedField;
    principalEmail: TrackedField;
  };
  leadership: LeadershipMember[];
  admissions: {
    admissionType: TrackedField;
    postgraduateNote: TrackedField;
    eligibility: TrackedField;
    requiredSubjects: TrackedField;
    entranceExamination: TrackedField;
    directAdmission: TrackedField;
    applicationMode: TrackedField;
    applicationFee: TrackedField;
    counselling: TrackedField;
    admissionOffice: TrackedField;
  };
  departmentsSummary: {
    totalDepartments: number;
    totalBTechBranches: number;
    academicSystem: string;
    academicYear: string;
  };
  departments: DepartmentInfo[];
}

export type BranchCode = 'CSE' | 'ECE';

export type SubjectCategory =
  | 'Theory'
  | 'Lab'
  | 'Practical'
  | 'Project'
  | 'Activity'
  | 'Viva'
  | 'Theory / Practical';

export interface SubjectItem {
  code: string;
  name: string;
  category: SubjectCategory;
  codeNote?: string;
}

export interface SemesterRecord {
  branch: BranchCode;
  batch: string;
  semester: number;
  semesterTitle: string;
  semesterLabel: string;
  internalMarks: number;
  externalMarks: number;
  totalMarks: number;
  subjects: SubjectItem[];
}

export interface BranchMetadata {
  name: string;
  studentsPerBatch: number;
  rollNumberRange: string;
  subjectCodeRange: string;
  totalSubjects: number;
}

export interface CurriculumData {
  metadata: {
    collegeName: string;
    batch: string;
    durationYears: number;
    totalSemesters: number;
    assessment: {
      internalMarks: number;
      externalMarks: number;
      totalMarks: number;
    };
    branches: Record<BranchCode, BranchMetadata>;
    dataNotes: string[];
  };
  semesters: SemesterRecord[];
}

export interface CampusPhoto {
  id: string;
  sourceFile: string;
  zone: string;
  title: string;
  subtitle: string;
  caption: string;
  alt: string;
  desktopWebp: string;
  desktopJpg: string;
  mobileWebp: string;
  mobileJpg: string;
  heroWebp?: string;
  heroJpg?: string;
  aspectRatio: string;
}

export interface Student {
  userId: string;
  password: string;
  loginRole: string;
  fullName: string;
  branch: string;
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
  recordAttendance: number;
  attendanceStatus: string;
}

export interface FacultySubject {
  semester: number;
  code: string;
  subjectName: string;
  category: SubjectCategory;
  classesHeld: number;
}

export interface FacultyMember {
  facultyId: string;
  password: string;
  role: string;
  fullName: string;
  department: BranchCode;
  departmentName: string;
  designation: string;
  qualification: string;
  experience: number;
  experienceLabel: string;
  email: string;
  phone: string;
  avatar?: string;
  subjects: FacultySubject[];
}
