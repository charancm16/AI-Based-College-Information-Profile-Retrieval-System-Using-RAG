export interface PolicyDocumentEntry {
  id: string;
  filename: string;
  title: string;
  keywords: string[];
  content: string;
}

export interface CollegePoliciesBundle {
  sourceDirectory?: string;
  totalDocuments: number;
  totalJsonFiles: number;
  jsonDatasets: Record<string, unknown>;
  documents: PolicyDocumentEntry[];
}

const BROAD_POLICY_HINTS = [
  'rule',
  'rules',
  'policy',
  'policies',
  'regulation',
  'regulations',
  'guideline',
  'guidelines',
  'college',
  'htet',
  'campus',
  'discipline',
  'code',
];

/**
 * Builds a compact, high-recall policy context block from all 25 HTET College
 * policy markdown documents and 7 structured JSON policy files.
 */
export function buildPolicyContextSection(
  bundle: CollegePoliciesBundle | null | undefined,
  prompt: string
): string {
  if (!bundle || !Array.isArray(bundle.documents) || bundle.documents.length === 0) {
    return '';
  }

  const qLower = prompt.toLowerCase();
  const tokens = Array.from(
    new Set(
      (qLower.match(/[a-z0-9]+/g) || []).filter((t) => t.length >= 3)
    )
  );

  const policyIndex = bundle.documents
    .map((doc) => `${doc.id}: ${doc.title}`)
    .join(' | ');

  // Score every policy document against the prompt
  const scored = bundle.documents
    .map((doc) => {
      let score = 0;
      const titleLower = doc.title.toLowerCase();
      const contentLower = doc.content.toLowerCase();
      for (const tok of tokens) {
        if (titleLower.includes(tok)) score += 6;
        if (doc.keywords.includes(tok)) score += 4;
        if (contentLower.includes(tok)) score += 2;
      }
      return { doc, score };
    })
    .sort((a, b) => b.score - a.score);

  const topMatched = scored.filter((s) => s.score > 0).slice(0, 5).map((s) => s.doc);
  const isBroadPolicyQuery = BROAD_POLICY_HINTS.some((hint) => qLower.includes(hint));

  let selectedDocs = topMatched;
  if (selectedDocs.length === 0 && isBroadPolicyQuery) {
    selectedDocs = bundle.documents.filter((d) =>
      ['01', '02', '03', '06', '17'].includes(d.id)
    );
  } else if (selectedDocs.length === 0) {
    // Always include General Rules + Attendance + Academic summary lightly
    selectedDocs = bundle.documents.filter((d) => ['01', '02'].includes(d.id));
  }

  const jsonCompact = JSON.stringify(bundle.jsonDatasets);
  const parts: string[] = [
    `HTET COLLEGE POLICIES INDEX (${bundle.documents.length} Official Policy Documents & ${bundle.totalJsonFiles} JSON Rulebooks):\n${policyIndex}`,
    `HTET STRUCTURED POLICY JSON DATA:\n${jsonCompact}`,
  ];

  if (selectedDocs.length > 0) {
    const docBlocks = selectedDocs
      .map((d) => `--- [${d.filename}] ${d.title} ---\n${d.content}`)
      .join('\n\n');
    parts.push(`RELEVANT FULL POLICY DOCUMENTS:\n${docBlocks}`);
  }

  return parts.join('\n\n');
}
