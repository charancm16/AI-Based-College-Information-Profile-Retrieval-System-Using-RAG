import React from 'react';
import collegeRaw from '../data/college.json';
import { HTET_CREST } from '../data/campusGallery';
import type { CollegeData } from '../types/college';
import { ArrowUpIcon } from './Icons';

const college = collegeRaw as CollegeData;

interface FooterProps {
  onNavigate: (targetId: string) => void;
  onScrollTop: () => void;
}

const FOOTER_LINKS = [
  { id: 'mission', label: 'About' },
  { id: 'campus-gallery', label: 'Campus' },
  { id: 'video-showcase', label: 'Tour' },
  { id: 'curriculum', label: 'Curriculum' },
  { id: 'leadership', label: 'Leadership' },
  { id: 'admissions', label: 'Admissions' },
  { id: 'contact', label: 'Contact' },
];

export const Footer: React.FC<FooterProps> = ({ onNavigate, onScrollTop }) => {
  return (
    <footer className="bg-[#EFF6FF] py-10 text-sm text-slate-600">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-6 border-b border-slate-200 pb-8 lg:flex-row lg:items-center">
          <div className="flex items-center gap-3.5">
            <img
              src={HTET_CREST.mobileWebp}
              alt={HTET_CREST.alt}
              loading="lazy"
              className="h-11 w-11 shrink-0 rounded-full border border-slate-200 bg-white object-contain p-0.5"
            />
            <div>
              <p className="font-bold text-slate-900">
                {college.general.collegeName.value} ({college.general.shortName.value})
              </p>
              <p className="font-tech-mono text-xs text-slate-500">
                College Code: {college.general.collegeCode.value} · Est.{' '}
                {college.general.established.value}
              </p>
            </div>
          </div>

          <ul className="flex flex-wrap gap-x-5 gap-y-2">
            {FOOTER_LINKS.map((link) => (
              <li key={link.id}>
                <button
                  type="button"
                  onClick={() => onNavigate(link.id)}
                  className="text-xs font-medium text-slate-600 transition-colors hover:text-slate-900"
                >
                  {link.label}
                </button>
              </li>
            ))}
          </ul>

          <button
            type="button"
            onClick={onScrollTop}
            aria-label="Back to top"
            className="inline-flex items-center gap-2 self-start rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50 lg:self-auto"
          >
            <ArrowUpIcon />
            <span>Back to Top</span>
          </button>
        </div>

        <div className="mt-6 flex flex-col justify-between gap-2 text-xs text-slate-500 sm:flex-row sm:items-center">
          <p>
            {college.contact.address.value}, {college.contact.area.value},{' '}
            {college.contact.city.value}, {college.contact.district.value},{' '}
            {college.contact.state.value}
          </p>
          <p className="font-tech-mono text-[11px]">
            College Info Sheet: {college.general.academicYear.value} · Curriculum: 2020–2024 Batch
          </p>
        </div>
      </div>
    </footer>
  );
};
