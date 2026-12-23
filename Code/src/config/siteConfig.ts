/**
 * Global site configuration for High Tech Engineering and Technology (HTET).
 *
 * Flip SHOW_PLACEHOLDER_BADGES to `false` once verified institutional details
 * (affiliation, approval, accreditation, phone numbers, PIN code, and emails)
 * replace the fictional/placeholder values in src/data/college.json.
 */
export const SHOW_PLACEHOLDER_BADGES = false;

/**
 * Enables front-end-only demo authentication in Portal Access.
 * Set to `false` once a real backend authentication service is connected.
 */
export const DEMO_LOGIN = false;

export const PLACEHOLDER_BADGE_LABEL = 'DEMO';

export const SITE_METADATA = {
  brandTitle: 'High Tech Engineering and Technology',
  shortName: 'HTET',
  collegeCode: 'HTET2026',
  curriculumBatchNote: '2020–2024 Batch Curriculum',
  collegeInfoYearNote: 'Academic Year 2023–2027',
} as const;
