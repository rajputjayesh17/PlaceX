import { AppError } from '../../errors/AppError.js';
import { PLATFORM_REGISTRY, SupportedPlatformId } from '../platformRegistry.js';

export interface AuthorizedImportPayload {
  metrics?: Record<string, unknown>;
  csvText?: string;
  certificates?: {
    title: string;
    issuer?: string;
    credentialId?: string;
    credentialUrl?: string;
    issuedOn?: string;
  }[];
  internships?: {
    companyName: string;
    roleTitle: string;
    location?: string;
    startDate: string;
    endDate?: string;
    highlights?: string;
  }[];
}

export interface NormalizedImportResult {
  platform: SupportedPlatformId;
  metricsJson: Record<string, unknown>;
  certificatesToInsert: {
    title: string;
    issuer: string;
    credentialId?: string;
    credentialUrl?: string;
    issuedOn?: string;
  }[];
  internshipsToInsert: {
    companyName: string;
    roleTitle: string;
    location?: string;
    startDate: string;
    endDate?: string;
    highlights?: string;
  }[];
  classification: 'imported';
  importedAt: string;
}

export function validatePlatformProfileUrl(platform: SupportedPlatformId, rawUrl: string): string {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw AppError.badRequest('Profile URL must be a valid https:// URL.', undefined, 'INVALID_PROFILE_URL');
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw AppError.badRequest('Profile URL must use http or https.', undefined, 'INVALID_PROFILE_URL');
  }

  const descriptor = PLATFORM_REGISTRY[platform];
  const host = parsed.hostname.toLowerCase();
  const matches = descriptor.urlHostHints.some((hint) => host === hint || host.endsWith(`.${hint}`));
  if (!matches) {
    throw AppError.badRequest(
      `${descriptor.displayName} URL must match one of: ${descriptor.urlHostHints.join(', ')}`,
      undefined,
      'PLATFORM_URL_MISMATCH'
    );
  }
  return parsed.toString();
}

function parseCsvLine(line: string): string[] {
  const cells: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      cells.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  cells.push(current.trim());
  return cells;
}

function parseAuthorizedCsvRows(platform: SupportedPlatformId, csvText: string): {
  metrics: Record<string, unknown>;
  certificates: NonNullable<AuthorizedImportPayload['certificates']>;
  internships: NonNullable<AuthorizedImportPayload['internships']>;
} {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length < 2) {
    throw AppError.badRequest('CSV export must include a header row and at least one data row.', undefined, 'INVALID_CSV_EXPORT');
  }

  const headers = parseCsvLine(lines[0]).map((h) => h.toLowerCase().replace(/\s+/g, '_'));
  const rows = lines.slice(1).map((line) => {
    const vals = parseCsvLine(line);
    const obj: Record<string, string> = {};
    headers.forEach((h, idx) => {
      obj[h] = vals[idx] ?? '';
    });
    return obj;
  });

  const certificates: NonNullable<AuthorizedImportPayload['certificates']> = [];
  const internships: NonNullable<AuthorizedImportPayload['internships']> = [];
  const metrics: Record<string, unknown> = { csvRowsImported: rows.length };

  for (const row of rows) {
    const company = row.company_name || row.company || row.organization;
    const role = row.title || row.role_title || row.position;
    const start = row.start_date || row.started_on;

    if (company && role && start && /^\d{4}-\d{2}-\d{2}$/.test(start)) {
      internships.push({
        companyName: company,
        roleTitle: role,
        location: row.location || undefined,
        startDate: start,
        endDate: row.end_date && /^\d{4}-\d{2}-\d{2}$/.test(row.end_date) ? row.end_date : undefined,
        highlights: row.description || row.highlights || '',
      });
      continue;
    }

    const certTitle = row.name || row.title || row.course || row.certificate_title;
    if (certTitle) {
      certificates.push({
        title: certTitle,
        issuer: row.authority || row.issuer || PLATFORM_REGISTRY[platform].displayName,
        credentialId: row.license_number || row.credential_id || undefined,
        credentialUrl: row.url || row.credential_url || undefined,
        issuedOn:
          (row.issued_on || row.finished_on || row.completed_on || '').match(/^\d{4}-\d{2}-\d{2}/)?.[0],
      });
    }

    if (row.total_solved) metrics.totalSolved = Number(row.total_solved) || row.total_solved;
    if (row.rating) metrics.rating = Number(row.rating) || row.rating;
  }

  return { metrics, certificates, internships };
}

export function parseAuthorizedPlatformImport(
  platform: SupportedPlatformId,
  payload: AuthorizedImportPayload
): NormalizedImportResult {
  const descriptor = PLATFORM_REGISTRY[platform];
  const csvParsed = payload.csvText ? parseAuthorizedCsvRows(platform, payload.csvText) : null;

  const metricsJson: Record<string, unknown> = {
    ...(csvParsed?.metrics ?? {}),
    ...(payload.metrics ?? {}),
    importSource: `${descriptor.displayName} authorized user export`,
    importedAt: new Date().toISOString(),
  };

  const certificatesToInsert = [...(csvParsed?.certificates ?? []), ...(payload.certificates ?? [])].map((cert) => ({
    title: cert.title.trim(),
    issuer: cert.issuer?.trim() || descriptor.displayName,
    credentialId: cert.credentialId?.trim(),
    credentialUrl: cert.credentialUrl?.trim(),
    issuedOn: cert.issuedOn,
  }));

  const internshipsToInsert = [...(csvParsed?.internships ?? []), ...(payload.internships ?? [])].map((item) => ({
    companyName: item.companyName.trim(),
    roleTitle: item.roleTitle.trim(),
    location: item.location?.trim(),
    startDate: item.startDate,
    endDate: item.endDate,
    highlights: item.highlights?.trim() ?? '',
  }));

  if (
    Object.keys(payload.metrics ?? {}).length === 0 &&
    !payload.csvText &&
    certificatesToInsert.length === 0 &&
    internshipsToInsert.length === 0
  ) {
    throw AppError.badRequest(
      'Import payload must include metrics, csvText, certificates, or internships from your authorized export.',
      undefined,
      'EMPTY_IMPORT_PAYLOAD'
    );
  }

  return {
    platform,
    metricsJson,
    certificatesToInsert,
    internshipsToInsert,
    classification: 'imported',
    importedAt: new Date().toISOString(),
  };
}
