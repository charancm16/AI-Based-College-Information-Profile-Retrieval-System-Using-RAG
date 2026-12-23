import React, { useRef, useState } from 'react';
import collegeRaw from '../data/college.json';
import { CAMPUS_GALLERY_ITEMS } from '../data/campusGallery';
import type { CollegeData } from '../types/college';
import { PlaceholderBadge } from './PlaceholderBadge';
import { ArrowRightIcon } from './Icons';

const college = collegeRaw as CollegeData;

interface ContactSectionProps {
  reducedMotion: boolean;
}

interface FormState {
  fullName: string;
  email: string;
  track: string;
  message: string;
}

interface FormErrors {
  fullName?: string;
  email?: string;
  message?: string;
}

/**
 * Chapter 8 — Visit, Contact Form & Closing Banner:
 * Pure white layout with complete Vijayawada address, mailto links, validated form, and bright closing CTA.
 */
export const ContactSection: React.FC<ContactSectionProps> = ({ reducedMotion }) => {
  const [form, setForm] = useState<FormState>({
    fullName: '',
    email: '',
    track: 'B.Tech — Computer Science and Engineering (CSE)',
    message: '',
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [submittedRefId, setSubmittedRefId] = useState<string | null>(null);

  const formCardRef = useRef<HTMLDivElement | null>(null);
  const nameInputRef = useRef<HTMLInputElement | null>(null);
  const closingPhoto = CAMPUS_GALLERY_ITEMS[0];

  const validate = (): FormErrors => {
    const next: FormErrors = {};
    if (form.fullName.trim().length < 2) {
      next.fullName = 'Please enter your full name (at least 2 characters).';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      next.email = 'Please enter a valid email address.';
    }
    if (form.message.trim().length < 10) {
      next.message = 'Please include at least 10 characters in your inquiry message.';
    }
    return next;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validate();
    setErrors(validation);
    if (Object.keys(validation).length > 0) return;

    const code = `HTET-${Math.floor(100000 + Math.random() * 900000)}`;
    setSubmittedRefId(code);
  };

  const focusApplicationForm = () => {
    formCardRef.current?.scrollIntoView({
      behavior: reducedMotion ? 'auto' : 'smooth',
      block: 'center',
    });
    setTimeout(() => {
      nameInputRef.current?.focus();
    }, 300);
  };

  return (
    <section
      id="contact"
      className="border-b border-sky-200 bg-[#E0F2FE]/60 py-16 lg:py-24"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <p className="font-tech-mono text-xs uppercase tracking-[0.14em] text-slate-500">
              Visit &amp; Contact
            </p>
            <h2 className="font-display-chapter mt-2 font-bold text-slate-900">
              Campus Address &amp; Inquiry
            </h2>
          </div>
          <p className="max-w-md text-sm text-slate-600">
            Open {college.general.workingDays.value}, {college.general.collegeTiming.value}.
            Admissions Desk located at {college.admissions.admissionOffice.value}.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Campus Address & Contact Channels */}
          <div className="space-y-6 lg:col-span-5">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h3 className="text-lg font-bold text-slate-900">Campus Address &amp; Hours</h3>
              <dl className="mt-4 space-y-3.5 text-sm">
                <div>
                  <dt className="font-tech-mono text-[11px] uppercase tracking-[0.08em] text-slate-500">
                    Address
                  </dt>
                  <dd className="mt-1 text-slate-800">
                    {college.contact.address.value}, {college.contact.area.value}
                    <br />
                    {college.contact.city.value}, {college.contact.district.value}
                    <br />
                    {college.contact.state.value}, {college.contact.country.value} —{' '}
                    {college.contact.pinCode.value}
                    <PlaceholderBadge show={college.contact.pinCode.isPlaceholder} />
                  </dd>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <dt className="font-tech-mono text-[11px] uppercase tracking-[0.08em] text-slate-500">
                      Working Days
                    </dt>
                    <dd className="mt-1 text-slate-800">{college.general.workingDays.value}</dd>
                  </div>
                  <div>
                    <dt className="font-tech-mono text-[11px] uppercase tracking-[0.08em] text-slate-500">
                      Timing
                    </dt>
                    <dd className="mt-1 font-tech-mono text-xs text-slate-800">
                      {college.general.collegeTiming.value}
                    </dd>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <dt className="font-tech-mono text-[11px] uppercase tracking-[0.08em] text-slate-500">
                      Phone
                    </dt>
                    <dd className="mt-1 font-tech-mono text-xs text-slate-800">
                      {college.contact.phone.value}
                      <PlaceholderBadge show={college.contact.phone.isPlaceholder} />
                    </dd>
                  </div>
                  <div>
                    <dt className="font-tech-mono text-[11px] uppercase tracking-[0.08em] text-slate-500">
                      Alt. Phone
                    </dt>
                    <dd className="mt-1 font-tech-mono text-xs text-slate-800">
                      {college.contact.alternativePhone.value}
                      <PlaceholderBadge show={college.contact.alternativePhone.isPlaceholder} />
                    </dd>
                  </div>
                </div>

                <div>
                  <dt className="font-tech-mono text-[11px] uppercase tracking-[0.08em] text-slate-500">
                    Website &amp; Email
                  </dt>
                  <dd className="mt-1 space-y-1 text-xs text-slate-800">
                    <div>
                      Website: <span className="font-tech-mono">{college.contact.website.value}</span>
                      <PlaceholderBadge show={college.contact.website.isPlaceholder} />
                    </div>
                    <div>
                      General:{' '}
                      <a
                        href={`mailto:${college.contact.generalEmail.value}`}
                        className="font-tech-mono font-medium text-slate-900 underline underline-offset-4"
                      >
                        {college.contact.generalEmail.value}
                      </a>
                      <PlaceholderBadge show={college.contact.generalEmail.isPlaceholder} />
                    </div>
                  </dd>
                </div>
              </dl>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h3 className="text-base font-bold text-slate-900">Direct Email Contacts</h3>
              <div className="mt-3 space-y-2.5 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3">
                  <div>
                    <span className="block font-tech-mono text-[10px] uppercase tracking-[0.08em] text-slate-500">
                      Admissions Email
                    </span>
                    <a
                      href={`mailto:${college.contact.admissionEmail.value}`}
                      className="font-tech-mono text-xs font-medium text-slate-900 underline underline-offset-2"
                    >
                      {college.contact.admissionEmail.value}
                    </a>
                  </div>
                  <PlaceholderBadge show={college.contact.admissionEmail.isPlaceholder} />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3">
                  <div>
                    <span className="block font-tech-mono text-[10px] uppercase tracking-[0.08em] text-slate-500">
                      Principal Email
                    </span>
                    <a
                      href={`mailto:${college.contact.principalEmail.value}`}
                      className="font-tech-mono text-xs font-medium text-slate-900 underline underline-offset-2"
                    >
                      {college.contact.principalEmail.value}
                    </a>
                  </div>
                  <PlaceholderBadge show={college.contact.principalEmail.isPlaceholder} />
                </div>
              </div>
            </div>
          </div>

          {/* Client-Side Validated Inquiry Form */}
          <div ref={formCardRef} className="lg:col-span-7">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
              <h3 className="text-xl font-bold text-slate-900">Send an Inquiry</h3>
              <p className="mt-1 text-sm text-slate-600">
                Ask about B.Tech (CSE / ECE) or request details on postgraduate admissions.
                Validates client-side without external submission.
              </p>

              {submittedRefId ? (
                <div
                  role="status"
                  aria-live="polite"
                  className="mt-6 rounded-xl border border-sky-200 bg-sky-50 p-6"
                >
                  <p className="font-tech-mono text-xs font-semibold uppercase tracking-[0.12em] text-sky-800">
                    Inquiry Validated · Reference {submittedRefId}
                  </p>
                  <h4 className="mt-2 text-lg font-bold text-slate-900">
                    Thank you, {form.fullName}
                  </h4>
                  <p className="mt-1.5 text-sm text-slate-700">
                    Your inquiry for <strong>{form.track}</strong> is ready. For direct
                    correspondence, please also write to{' '}
                    <a
                      href={`mailto:${college.contact.admissionEmail.value}`}
                      className="font-medium text-slate-900 underline"
                    >
                      {college.contact.admissionEmail.value}
                    </a>
                    .
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSubmittedRefId(null);
                      setForm({
                        fullName: '',
                        email: '',
                        track: 'B.Tech — Computer Science and Engineering (CSE)',
                        message: '',
                      });
                    }}
                    className="mt-4 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-900 hover:bg-slate-50"
                  >
                    Send Another Inquiry
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="contact-name"
                        className="block text-xs font-semibold text-slate-700"
                      >
                        Full Name
                      </label>
                      <input
                        id="contact-name"
                        ref={nameInputRef}
                        type="text"
                        required
                        value={form.fullName}
                        onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                        placeholder="e.g. Ananya Reddy"
                        className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/40 px-4 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-slate-900 focus:bg-white focus:outline-none"
                      />
                      {errors.fullName ? (
                        <p className="mt-1 text-xs text-sky-600">{errors.fullName}</p>
                      ) : null}
                    </div>

                    <div>
                      <label
                        htmlFor="contact-email"
                        className="block text-xs font-semibold text-slate-700"
                      >
                        Email Address
                      </label>
                      <input
                        id="contact-email"
                        type="email"
                        required
                        value={form.email}
                        onChange={(e) => setForm({ ...form, email: e.target.value })}
                        placeholder="you@example.com"
                        className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/40 px-4 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-slate-900 focus:bg-white focus:outline-none"
                      />
                      {errors.email ? (
                        <p className="mt-1 text-xs text-sky-600">{errors.email}</p>
                      ) : null}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="contact-track"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      Programme / Inquiry Topic
                    </label>
                    <select
                      id="contact-track"
                      value={form.track}
                      onChange={(e) => setForm({ ...form, track: e.target.value })}
                      className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/40 px-4 py-2.5 text-sm text-slate-900 focus:border-slate-900 focus:bg-white focus:outline-none"
                    >
                      <option>B.Tech — Computer Science and Engineering (CSE)</option>
                      <option>B.Tech — Electronics and Communication Engineering (ECE)</option>
                      <option>Postgraduate admissions (details on request)</option>
                      <option>Campus Visit — Block A, Ground Floor</option>
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="contact-message"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      Message
                    </label>
                    <textarea
                      id="contact-message"
                      rows={4}
                      required
                      value={form.message}
                      onChange={(e) => setForm({ ...form, message: e.target.value })}
                      placeholder="Ask about 10+2 MPC eligibility, online/offline counselling, or campus hours..."
                      className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/40 px-4 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-slate-900 focus:bg-white focus:outline-none"
                    />
                    {errors.message ? (
                      <p className="mt-1 text-xs text-sky-600">{errors.message}</p>
                    ) : null}
                  </div>

                  <button
                    type="submit"
                    className="inline-flex items-center gap-2 rounded-lg bg-sky-600 px-5 py-3 text-xs font-semibold text-white transition-colors hover:bg-sky-700"
                  >
                    <span>Submit Inquiry</span>
                    <ArrowRightIcon />
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>

        {/* Clean White Closing Callout Card */}
        <div className="mt-14 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="grid grid-cols-1 items-center lg:grid-cols-12">
            <div className="p-7 sm:p-10 lg:col-span-7">
              <p className="font-tech-mono text-xs uppercase tracking-[0.14em] text-slate-500">
                Admissions Open · {college.general.academicYear.value}
              </p>
              <h3 className="font-display-chapter mt-2 font-bold text-slate-900">
                Visit Tech Valley, Vijayawada
              </h3>
              <p className="mt-3 max-w-xl text-sm text-slate-600">
                Apply online or meet our admissions team at {college.admissions.admissionOffice.value}{' '}
                ({college.general.workingDays.value}, {college.general.collegeTiming.value}).
              </p>
              <button
                type="button"
                onClick={focusApplicationForm}
                className="mt-6 inline-flex items-center gap-2 rounded-lg bg-sky-600 px-6 py-3 text-xs font-semibold text-white transition-colors hover:bg-sky-700"
              >
                <span>Apply to HTET</span>
                <ArrowRightIcon />
              </button>
            </div>

            <div className="aspect-[16/9] w-full bg-slate-100 lg:col-span-5 lg:aspect-auto lg:h-full">
              <picture className="block h-full w-full">
                <source media="(min-width: 1024px)" srcSet={closingPhoto.desktopWebp} type="image/webp" />
                <source media="(min-width: 1024px)" srcSet={closingPhoto.desktopJpg} type="image/jpeg" />
                <source srcSet={closingPhoto.mobileWebp} type="image/webp" />
                <img
                  src={closingPhoto.mobileJpg}
                  alt={closingPhoto.alt}
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
              </picture>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
