import { ApprovedPlatformRule, SubjectCategory } from './types.js';

export const BUILTIN_APPROVED_PLATFORMS: ApprovedPlatformRule[] = [
  {
    id: 'leetcode',
    displayName: 'LeetCode',
    hostPatterns: ['leetcode.com'],
    defaultSubject: 'DSA & Algorithms',
  },
  {
    id: 'geeksforgeeks',
    displayName: 'GeeksforGeeks',
    hostPatterns: ['geeksforgeeks.org', 'practice.geeksforgeeks.org'],
    defaultSubject: 'DSA & Algorithms',
  },
  {
    id: 'codeforces',
    displayName: 'Codeforces',
    hostPatterns: ['codeforces.com'],
    defaultSubject: 'DSA & Algorithms',
  },
  {
    id: 'coursera',
    displayName: 'Coursera',
    hostPatterns: ['coursera.org'],
    defaultSubject: 'Coursework (General)',
  },
  {
    id: 'udemy',
    displayName: 'Udemy',
    hostPatterns: ['udemy.com'],
    defaultSubject: 'Coursework (General)',
  },
  {
    id: 'nptel',
    displayName: 'NPTEL',
    hostPatterns: ['nptel.ac.in', 'onlinecourses.nptel.ac.in', 'swayam.gov.in'],
    defaultSubject: 'CS Fundamentals',
  },
  {
    id: 'exusskills',
    displayName: 'ExusSkills',
    hostPatterns: ['exusskills.com'],
    defaultSubject: 'Coursework (General)',
  },
  {
    id: 'github',
    displayName: 'GitHub',
    hostPatterns: ['github.com'],
    defaultSubject: 'Project Build',
  },
];

export interface MatchedPlatformInfo {
  platformId: string;
  displayName: string;
  subject: SubjectCategory;
  topic: string;
}

function hostMatches(hostname: string, pattern: string): boolean {
  const h = hostname.toLowerCase();
  const p = pattern.toLowerCase().trim();
  if (!p) return false;
  return h === p || h.endsWith(`.${p}`);
}

/**
 * Classifies subject strictly from reliable URL path patterns or well-defined
 * platform specialization; falls back to Coursework (General) rather than guessing.
 */
export function categorizeSubjectFromUrl(
  platformId: string,
  defaultSubject: SubjectCategory,
  urlPathAndQuery: string
): SubjectCategory {
  const lower = urlPathAndQuery.toLowerCase();

  if (platformId === 'leetcode' || platformId === 'codeforces') {
    return 'DSA & Algorithms';
  }
  if (platformId === 'github') {
    return 'Project Build';
  }
  if (platformId === 'geeksforgeeks') {
    if (/(operating-systems|dbms|computer-network|system-design|oops)/.test(lower)) {
      return 'CS Fundamentals';
    }
    return 'DSA & Algorithms';
  }

  // For multi-topic course portals (Coursera, Udemy, NPTEL, ExusSkills, custom domains)
  if (/(algorithm|data-structure|leetcode|competitive-programming)/.test(lower)) {
    return 'DSA & Algorithms';
  }
  if (/(react|typescript|javascript|frontend|css|html|tailwind)/.test(lower)) {
    return 'Frontend';
  }
  if (/(postgres|mysql|sql|database|docker|kubernetes|aws|cloud)/.test(lower)) {
    return 'Databases & Cloud';
  }
  if (/(node|express|backend|system-design|microservice|distributed|redis)/.test(lower)) {
    return 'Backend & Systems';
  }
  if (/(operating-system|compiler|computer-network|discrete-math|dbms)/.test(lower)) {
    return 'CS Fundamentals';
  }

  return defaultSubject;
}

/**
 * Evaluates whether a URL belongs to an allowlisted educational domain.
 * Non-allowlisted URLs immediately return null and are never persisted or logged.
 */
export function matchApprovedPlatform(
  rawUrl: string | undefined,
  tabTitle: string | undefined,
  customDomains: string[] = []
): MatchedPlatformInfo | null {
  if (!rawUrl) return null;
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return null;
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return null;
  }

  const host = parsed.hostname.toLowerCase();
  const pathStr = `${parsed.pathname}${parsed.search}`;

  for (const rule of BUILTIN_APPROVED_PLATFORMS) {
    if (rule.hostPatterns.some((pat) => hostMatches(host, pat))) {
      const subject = categorizeSubjectFromUrl(rule.id, rule.defaultSubject, pathStr);
      const cleanTitle = (tabTitle || '').replace(/\s*[-|•]\s*(LeetCode|Codeforces|GitHub|Coursera|Udemy|GeeksforGeeks).*$/i, '').trim();
      const topic = cleanTitle && cleanTitle.length <= 120 ? cleanTitle : `${rule.displayName} Study`;
      return {
        platformId: rule.id,
        displayName: rule.displayName,
        subject,
        topic,
      };
    }
  }

  for (const domain of customDomains) {
    if (hostMatches(host, domain)) {
      const cleanDomain = domain.toLowerCase().trim();
      const subject = categorizeSubjectFromUrl(cleanDomain, 'Coursework (General)', pathStr);
      return {
        platformId: cleanDomain,
        displayName: cleanDomain,
        subject,
        topic: (tabTitle || `${cleanDomain} Study`).slice(0, 120),
      };
    }
  }

  return null;
}
