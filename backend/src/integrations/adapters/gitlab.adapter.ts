import { AppError } from '../../errors/AppError.js';

export interface GitLabSyncMetrics {
  username: string;
  name: string;
  profileUrl: string;
  publicProjectsCount: number;
  totalStars: number;
  totalForks: number;
  topics: string[];
  recentProjects: {
    name: string;
    pathWithNamespace: string;
    description: string | null;
    stars: number;
    forks: number;
    webUrl: string;
    lastActivityAt: string;
  }[];
  syncedAt: string;
  apiSource: 'gitlab_rest_v4';
}

export async function syncGitLabProfile(username: string): Promise<GitLabSyncMetrics> {
  const safeUser = encodeURIComponent(username.trim());
  const usersResp = await fetch(`https://gitlab.com/api/v4/users?username=${safeUser}`);
  if (!usersResp.ok) {
    throw AppError.badRequest(`GitLab API error (${usersResp.status})`, undefined, 'GITLAB_API_ERROR');
  }
  const users = (await usersResp.json()) as {
    id: number;
    username: string;
    name: string;
    web_url: string;
  }[];

  if (!Array.isArray(users) || users.length === 0) {
    throw AppError.notFound('GitLab user not found', 'GITLAB_NOT_FOUND');
  }

  const user = users[0];
  const projectsResp = await fetch(
    `https://gitlab.com/api/v4/users/${user.id}/projects?visibility=public&order_by=last_activity_at&per_page=50`
  );
  const projects = projectsResp.ok
    ? ((await projectsResp.json()) as {
        name: string;
        path_with_namespace: string;
        description: string | null;
        star_count: number;
        forks_count: number;
        topics?: string[];
        web_url: string;
        last_activity_at: string;
      }[])
    : [];

  let totalStars = 0;
  let totalForks = 0;
  const topicSet = new Set<string>();
  for (const p of projects) {
    totalStars += p.star_count ?? 0;
    totalForks += p.forks_count ?? 0;
    for (const t of p.topics ?? []) topicSet.add(t);
  }

  return {
    username: user.username,
    name: user.name,
    profileUrl: user.web_url,
    publicProjectsCount: projects.length,
    totalStars,
    totalForks,
    topics: Array.from(topicSet).slice(0, 10),
    recentProjects: projects.slice(0, 6).map((p) => ({
      name: p.name,
      pathWithNamespace: p.path_with_namespace,
      description: p.description,
      stars: p.star_count,
      forks: p.forks_count,
      webUrl: p.web_url,
      lastActivityAt: p.last_activity_at,
    })),
    syncedAt: new Date().toISOString(),
    apiSource: 'gitlab_rest_v4',
  };
}
