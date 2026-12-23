import React from 'react';
import collegeRaw from '../data/college.json';
import type { CollegeData } from '../types/college';
import { PlaceholderBadge } from './PlaceholderBadge';

const college = collegeRaw as CollegeData;

interface AdmissionsSectionProps {
  reducedMotion: boolean;
}

/**
 * Chapter 7 — Admissions Process & Key Facts:
 * Clean white 5-step roadmap and key facts sidebar.
 */
export const AdmissionsSection: React.FC<AdmissionsSectionProps> = () => {
  const timelineSteps = [
    {
      step: '01',
      title: 'Eligibility Verification',
      detail: `${college.admissions.eligibility.value} with ${college.admissions.requiredSubjects.value}.`,
      isPlaceholder: false,
    },
    {
      step: '02',
      title: 'Entrance Examination & Direct Entry',
      detail: `${college.admissions.entranceExamination.value}. Direct admission: ${college.admissions.directAdmission.value}.`,
      isPlaceholder:
        college.admissions.entranceExamination.isPlaceholder ||
        college.admissions.directAdmission.isPlaceholder,
    },
    {
      step: '03',
      title: 'Online Application',
      detail: `Application Mode: ${college.admissions.applicationMode.value} · Application Fee: ${college.admissions.applicationFee.value}.`,
      isPlaceholder: college.admissions.applicationFee.isPlaceholder,
    },
    {
      step: '04',
      title: 'Counselling Process',
      detail: `Conducted via ${college.admissions.counselling.value} sessions.`,
      isPlaceholder: false,
    },
    {
      step: '05',
      title: 'Admission Office Reporting',
      detail: `Complete document verification at ${college.admissions.admissionOffice.value}.`,
      isPlaceholder: false,
    },
  ];

  return (
    <section
      id="admissions"
      className="border-b border-sky-200 bg-[#EFF6FF] py-16 lg:py-24"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <p className="font-tech-mono text-xs uppercase tracking-[0.14em] text-slate-500">
              Admissions Process
            </p>
            <h2 className="font-display-chapter mt-2 font-bold text-slate-900">
              How to Apply to HTET
            </h2>
          </div>
          <p className="max-w-md text-sm text-slate-600">
            Covers {college.admissions.admissionType.value} admissions. B.Tech offers CSE &amp;
            ECE; {college.admissions.postgraduateNote.value}.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <ol className="space-y-4 lg:col-span-7">
            {timelineSteps.map((item) => (
              <li
                key={item.step}
                className="flex gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 font-tech-mono text-xs font-bold text-slate-900">
                  {item.step}
                </div>
                <div className="flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-base font-bold text-slate-900">{item.title}</h3>
                    <PlaceholderBadge show={item.isPlaceholder} />
                  </div>
                  <p className="mt-1 text-sm text-slate-600">{item.detail}</p>
                </div>
              </li>
            ))}
          </ol>

          <aside className="lg:col-span-5">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
              <p className="font-tech-mono text-xs uppercase tracking-[0.12em] text-slate-500">
                Admissions Summary
              </p>
              <h3 className="mt-1.5 text-xl font-bold text-slate-900">
                Academic Year {college.general.academicYear.value}
              </h3>

              <dl className="mt-6 space-y-4 border-t border-slate-200 pt-5 text-sm">
                <div>
                  <dt className="font-tech-mono text-[11px] uppercase tracking-[0.08em] text-slate-500">
                    Programme Scope
                  </dt>
                  <dd className="mt-1 font-semibold text-slate-900">
                    {college.admissions.admissionType.value}
                  </dd>
                  <dd className="mt-0.5 text-xs text-slate-600">
                    B.Tech (CSE &amp; ECE) · {college.admissions.postgraduateNote.value}
                  </dd>
                </div>

                <div>
                  <dt className="font-tech-mono text-[11px] uppercase tracking-[0.08em] text-slate-500">
                    Eligibility &amp; Required Subjects
                  </dt>
                  <dd className="mt-1 font-semibold text-slate-900">
                    {college.admissions.eligibility.value}
                  </dd>
                  <dd className="mt-0.5 text-xs text-slate-600">
                    {college.admissions.requiredSubjects.value}
                  </dd>
                </div>

                <div>
                  <dt className="font-tech-mono text-[11px] uppercase tracking-[0.08em] text-slate-500">
                    Entrance Exam
                  </dt>
                  <dd className="mt-1 font-semibold text-slate-900">
                    {college.admissions.entranceExamination.value}
                    <PlaceholderBadge show={college.admissions.entranceExamination.isPlaceholder} />
                  </dd>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <dt className="font-tech-mono text-[11px] uppercase tracking-[0.08em] text-slate-500">
                      Application Mode
                    </dt>
                    <dd className="mt-1 font-semibold text-slate-900">
                      {college.admissions.applicationMode.value}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-tech-mono text-[11px] uppercase tracking-[0.08em] text-slate-500">
                      Application Fee
                    </dt>
                    <dd className="mt-1 font-tech-mono text-base font-bold text-slate-900">
                      {college.admissions.applicationFee.value}
                      <PlaceholderBadge show={college.admissions.applicationFee.isPlaceholder} />
                    </dd>
                  </div>
                </div>

                <div>
                  <dt className="font-tech-mono text-[11px] uppercase tracking-[0.08em] text-slate-500">
                    Counselling &amp; Office
                  </dt>
                  <dd className="mt-1 font-semibold text-slate-900">
                    {college.admissions.counselling.value} · {college.admissions.admissionOffice.value}
                  </dd>
                </div>
              </dl>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
};
