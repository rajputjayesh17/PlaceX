import { AppError } from '../../errors/AppError.js';

export interface CodeforcesSyncMetrics {
  handle: string;
  rating: number | null;
  maxRating: number | null;
  rank: string | null;
  maxRank: string | null;
  contribution: number;
  recentSubmissionsSampled: number;
  acceptedProblemsInSample: number;
  topTags: { tag: string; count: number }[];
  profileUrl: string;
  syncedAt: string;
  apiSource: 'codeforces_public_api';
}

export async function syncCodeforcesProfile(handle: string): Promise<CodeforcesSyncMetrics> {
  const safeHandle = encodeURIComponent(handle.trim());
  const userResp = await fetch(`https://codeforces.com/api/user.info?handles=${safeHandle}`);
  if (!userResp.ok) {
    throw AppError.badRequest(`Codeforces API error (${userResp.status})`, undefined, 'CODEFORCES_API_ERROR');
  }
  const userJson = (await userResp.json()) as {
    status: string;
    comment?: string;
    result?: {
      handle: string;
      rating?: number;
      maxRating?: number;
      rank?: string;
      maxRank?: string;
      contribution?: number;
    }[];
  };

  if (userJson.status !== 'OK' || !userJson.result?.[0]) {
    throw AppError.notFound(userJson.comment || 'Codeforces handle not found', 'CODEFORCES_NOT_FOUND');
  }

  const info = userJson.result[0];

  let sampledCount = 0;
  const solvedIds = new Set<string>();
  const tagCounts = new Map<string, number>();

  try {
    const statusResp = await fetch(
      `https://codeforces.com/api/user.status?handle=${encodeURIComponent(info.handle)}&from=1&count=200`
    );
    if (statusResp.ok) {
      const statusJson = (await statusResp.json()) as {
        status: string;
        result?: {
          verdict?: string;
          problem?: { contestId?: number; index?: string; name?: string; tags?: string[] };
        }[];
      };
      if (statusJson.status === 'OK' && statusJson.result) {
        sampledCount = statusJson.result.length;
        for (const sub of statusJson.result) {
          if (sub.verdict === 'OK' && sub.problem) {
            const pid = `${sub.problem.contestId ?? 'x'}-${sub.problem.index ?? sub.problem.name ?? 'p'}`;
            if (!solvedIds.has(pid)) {
              solvedIds.add(pid);
              for (const tag of sub.problem.tags ?? []) {
                tagCounts.set(tag, (tagCounts.get(tag) ?? 0) + 1);
              }
            }
          }
        }
      }
    }
  } catch {
    // Non-fatal if submission history fetch times out; rating info still valid
  }

  return {
    handle: info.handle,
    rating: info.rating ?? null,
    maxRating: info.maxRating ?? null,
    rank: info.rank ?? null,
    maxRank: info.maxRank ?? null,
    contribution: info.contribution ?? 0,
    recentSubmissionsSampled: sampledCount,
    acceptedProblemsInSample: solvedIds.size,
    topTags: Array.from(tagCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([tag, count]) => ({ tag, count })),
    profileUrl: `https://codeforces.com/profile/${encodeURIComponent(info.handle)}`,
    syncedAt: new Date().toISOString(),
    apiSource: 'codeforces_public_api',
  };
}
