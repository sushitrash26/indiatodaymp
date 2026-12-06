import "server-only";

const GITHUB_API = "https://api.github.com";

function githubHeaders(token) {
  return {
    Authorization: `Bearer ${token}`,
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    "User-Agent": "indiatodaymp-newsroom",
  };
}

function githubConfig() {
  const token = process.env.GITHUB_TOKEN?.trim();
  const repoFromVercel =
    process.env.VERCEL_GIT_REPO_OWNER && process.env.VERCEL_GIT_REPO_SLUG
      ? `${process.env.VERCEL_GIT_REPO_OWNER}/${process.env.VERCEL_GIT_REPO_SLUG}`
      : "";
  const repo = (process.env.GITHUB_REPO || repoFromVercel || "sushitrash26/indiatodaymp").trim();
  const branch = (process.env.GITHUB_BRANCH || process.env.VERCEL_GIT_COMMIT_REF || "main").trim();
  const filePath = (process.env.GITHUB_LAYOUT_PATH || "lib/default-layout.json").trim().replace(/^\/+/, "");
  const skipCi = process.env.GITHUB_SKIP_CI === "true";
  return { token, repo, branch, filePath, skipCi };
}

/**
 * Commit the published layout JSON to GitHub via the Contents API so the
 * repository stays in sync with live database changes.
 */
async function syncLayoutToGitHub(layout, version) {
  const { token, repo, branch, filePath, skipCi } = githubConfig();
  if (!token) return { synced: false, reason: "missing-token" };
  if (!/^[\w.-]+\/[\w.-]+$/.test(repo) || !branch || !filePath) {
    return { synced: false, error: "Invalid GitHub repository configuration." };
  }

  const encodedPath = filePath.split("/").map(encodeURIComponent).join("/");
  const contentsUrl = `${GITHUB_API}/repos/${repo}/contents/${encodedPath}`;
  const headers = githubHeaders(token);
  const nextContent = JSON.stringify(layout, null, 2) + "\n";

  let sha;
  try {
    const getRes = await fetch(`${contentsUrl}?ref=${encodeURIComponent(branch)}`, {
      headers,
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });
    if (getRes.status === 200) {
      const existing = await getRes.json();
      sha = existing.sha;
      const currentContent = existing.content
        ? Buffer.from(existing.content.replace(/\n/g, ""), "base64").toString("utf8")
        : "";
      if (currentContent === nextContent) {
        return { synced: true, unchanged: true, branch, path: filePath };
      }
    } else if (getRes.status !== 404) {
      const err = await getRes.json().catch(() => ({}));
      return { synced: false, error: err.message || `GitHub lookup failed (${getRes.status}).` };
    }

    const message = `chore(layout): publish live layout v${version}${skipCi ? " [skip ci]" : ""}`;
    const putRes = await fetch(contentsUrl, {
      method: "PUT",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({
        message,
        content: Buffer.from(nextContent, "utf8").toString("base64"),
        branch,
        ...(sha ? { sha } : {}),
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });
    const result = await putRes.json().catch(() => ({}));
    if (!putRes.ok) {
      return { synced: false, error: result.message || `GitHub update failed (${putRes.status}).` };
    }
    return {
      synced: true,
      commitSha: result.commit?.sha,
      commitUrl: result.commit?.html_url,
      branch,
      path: filePath,
    };
  } catch (error) {
    return { synced: false, error: error?.message || "Could not reach GitHub." };
  }
}

/**
 * Optionally trigger a Vercel Deploy Hook if configured in VERCEL_DEPLOY_HOOK_URL.
 */
async function triggerVercelDeployHook() {
  const hook = process.env.VERCEL_DEPLOY_HOOK_URL?.trim();
  if (!hook) return { triggered: false, reason: "missing-hook" };
  let parsed;
  try {
    parsed = new URL(hook);
  } catch {
    return { triggered: false, error: "Invalid VERCEL_DEPLOY_HOOK_URL." };
  }
  if (parsed.protocol !== "https:" || parsed.hostname !== "api.vercel.com") {
    return { triggered: false, error: "VERCEL_DEPLOY_HOOK_URL must point to https://api.vercel.com/." };
  }
  try {
    const res = await fetch(parsed.href, {
      method: "POST",
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return { triggered: false, error: `Vercel deploy hook returned ${res.status}.` };
    return { triggered: true };
  } catch (error) {
    return { triggered: false, error: error?.message || "Vercel deploy hook failed." };
  }
}

export async function syncLiveLayout(layout, version) {
  const [github, vercel] = await Promise.all([
    syncLayoutToGitHub(layout, version),
    triggerVercelDeployHook(),
  ]);
  return { github, vercel };
}
