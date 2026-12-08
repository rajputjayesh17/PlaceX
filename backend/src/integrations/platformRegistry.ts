export type SupportedPlatformId =
  | 'leetcode'
  | 'geeksforgeeks'
  | 'codeforces'
  | 'github'
  | 'gitlab'
  | 'coursera'
  | 'udemy'
  | 'nptel'
  | 'exusskills'
  | 'linkedin'
  | 'internshala';

export type CapabilityMode =
  | 'official_public_api'
  | 'oauth_or_token_api'
  | 'url_upload_import_only';

export type EvidenceClassification =
  | 'verified'
  | 'unverified'
  | 'manually_submitted'
  | 'imported';

export interface PlatformDescriptor {
  id: SupportedPlatformId;
  displayName: string;
  category: 'coding' | 'vcs' | 'courses' | 'career';
  capabilityMode: CapabilityMode;
  supportsLiveSync: boolean;
  requiresTokenForHigherLimits?: boolean;
  supportedImportFormats: string[];
  urlHostHints: string[];
  limitations: string;
}

export const PLATFORM_REGISTRY: Record<SupportedPlatformId, PlatformDescriptor> = {
  github: {
    id: 'github',
    displayName: 'GitHub',
    category: 'vcs',
    capabilityMode: 'official_public_api',
    supportsLiveSync: true,
    requiresTokenForHigherLimits: true,
    supportedImportFormats: ['official_rest_api', 'oauth_token'],
    urlHostHints: ['github.com'],
    limitations:
      'Unauthenticated GitHub REST API is limited to 60 requests/hour per IP and only reads public repositories. Configure GITHUB_TOKEN or OAuth for 5,000 req/hr and private-scope access.',
  },
  codeforces: {
    id: 'codeforces',
    displayName: 'Codeforces',
    category: 'coding',
    capabilityMode: 'official_public_api',
    supportsLiveSync: true,
    supportedImportFormats: ['official_rest_api'],
    urlHostHints: ['codeforces.com'],
    limitations:
      'Official Codeforces public API only exposes public user rating info and submission history (recent 200 submissions sampled per sync to respect rate limits).',
  },
  gitlab: {
    id: 'gitlab',
    displayName: 'GitLab',
    category: 'vcs',
    capabilityMode: 'official_public_api',
    supportsLiveSync: true,
    supportedImportFormats: ['official_rest_api'],
    urlHostHints: ['gitlab.com'],
    limitations:
      'Public GitLab REST API v4 reads public user profiles and public projects on gitlab.com only; private/self-hosted groups require OAuth configuration.',
  },
  leetcode: {
    id: 'leetcode',
    displayName: 'LeetCode',
    category: 'coding',
    capabilityMode: 'url_upload_import_only',
    supportsLiveSync: false,
    supportedImportFormats: ['authorized_json_import', 'manual_entry'],
    urlHostHints: ['leetcode.com'],
    limitations:
      'LeetCode does not offer an official third-party public REST/OAuth student API; its internal GraphQL endpoint is undocumented and anti-bot protected. Connect your profile URL and import exported stats JSON or enter metrics manually.',
  },
  geeksforgeeks: {
    id: 'geeksforgeeks',
    displayName: 'GeeksforGeeks',
    category: 'coding',
    capabilityMode: 'url_upload_import_only',
    supportsLiveSync: false,
    supportedImportFormats: ['authorized_json_import', 'manual_entry'],
    urlHostHints: ['geeksforgeeks.org', 'auth.geeksforgeeks.org'],
    limitations:
      'GeeksforGeeks has no official public REST or OAuth API for student coding stats. Profile URL linking and authorized manual/JSON submission are supported without scraping.',
  },
  coursera: {
    id: 'coursera',
    displayName: 'Coursera',
    category: 'courses',
    capabilityMode: 'url_upload_import_only',
    supportsLiveSync: false,
    supportedImportFormats: ['certificate_pdf_image', 'credential_url', 'authorized_json_import'],
    urlHostHints: ['coursera.org'],
    limitations:
      'Coursera APIs require enterprise/partner OAuth agreements. Upload PDF/image certificates, attach official coursera.org/verify/... links, or import completion exports.',
  },
  udemy: {
    id: 'udemy',
    displayName: 'Udemy',
    category: 'courses',
    capabilityMode: 'url_upload_import_only',
    supportsLiveSync: false,
    supportedImportFormats: ['certificate_pdf_image', 'credential_url', 'authorized_json_import'],
    urlHostHints: ['udemy.com', 'ude.my'],
    limitations:
      'Udemy does not provide an open personal student profile API. Link your certificate URL (ude.my/UC-...), upload the certificate PDF, or import completion metadata.',
  },
  nptel: {
    id: 'nptel',
    displayName: 'NPTEL',
    category: 'courses',
    capabilityMode: 'url_upload_import_only',
    supportsLiveSync: false,
    supportedImportFormats: ['certificate_pdf_image', 'credential_url', 'authorized_json_import'],
    urlHostHints: ['nptel.ac.in', 'archive.nptel.ac.in', 'swayam.gov.in'],
    limitations:
      'NPTEL/SWAYAM does not offer a public third-party student sync API. Upload your official e-certificate PDF and verification link for Placement Officer verification.',
  },
  exusskills: {
    id: 'exusskills',
    displayName: 'ExusSkills',
    category: 'courses',
    capabilityMode: 'url_upload_import_only',
    supportsLiveSync: false,
    supportedImportFormats: ['certificate_pdf_image', 'authorized_json_import', 'manual_entry'],
    urlHostHints: ['exusskills.com'],
    limitations:
      'ExusSkills has no public OAuth or REST sync API. Connect your profile URL, upload earned certificates, or import exported course JSON records.',
  },
  linkedin: {
    id: 'linkedin',
    displayName: 'LinkedIn',
    category: 'career',
    capabilityMode: 'url_upload_import_only',
    supportsLiveSync: false,
    supportedImportFormats: ['authorized_json_import', 'profile_url'],
    urlHostHints: ['linkedin.com'],
    limitations:
      'LinkedIn restricts API profile access to approved LinkedIn Partner OAuth apps and prohibits scraping. Connect your profile URL and import your official LinkedIn Data Export (positions/certifications/skills).',
  },
  internshala: {
    id: 'internshala',
    displayName: 'Internshala',
    category: 'career',
    capabilityMode: 'url_upload_import_only',
    supportsLiveSync: false,
    supportedImportFormats: ['certificate_pdf_image', 'authorized_json_import', 'manual_entry'],
    urlHostHints: ['internshala.com'],
    limitations:
      'Internshala does not expose an external student REST or OAuth API. Link your profile URL, upload training/internship completion certificates, or import records.',
  },
};

export const ALL_PLATFORM_IDS = Object.keys(PLATFORM_REGISTRY) as SupportedPlatformId[];
