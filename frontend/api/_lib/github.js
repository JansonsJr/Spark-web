// Minimal GitHub client for /admin: read files from a branch, write many files as one commit.
// Env: GITHUB_TOKEN (fine-grained, Contents read/write on this repo only), GITHUB_REPO (default JansonsJr/Spark-web),
// CMS_BRANCH (where /admin saves, default cms-draft), CMS_BASE (branch it starts from, default main).
// The site lives in frontend/ of the repo, so paths here are relative to frontend/.

const API = 'https://api.github.com';
export const DIR = 'frontend/';

export function cfg(env = process.env) {
  return { token: env.GITHUB_TOKEN, repo: env.GITHUB_REPO || 'JansonsJr/Spark-web',
    branch: env.CMS_BRANCH || 'cms-draft', base: env.CMS_BASE || 'main' };
}

export function client(c = cfg(), fetchImpl = fetch) {
  if (!c.token) throw Object.assign(new Error('GITHUB_TOKEN is not set'), { code: 'no_token' });
  const gh = async (path, opt = {}) => {
    const r = await fetchImpl(API + path, { ...opt, headers: { Authorization: `Bearer ${c.token}`, Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'spark-admin', ...(opt.body ? { 'Content-Type': 'application/json' } : {}), ...opt.headers } });
    if (!r.ok) throw Object.assign(new Error(`GitHub ${r.status} ${path}`), { status: r.status });
    return r.status === 204 ? null : (opt.bin ? Buffer.from(await r.arrayBuffer()) : opt.raw ? r.text() : r.json());
  };
  const R = `/repos/${c.repo}`;

  // Draft head. Creates the draft branch from the base branch the first time, and moves it to the base
  // again once everything on it is published (so new edits start from what is live).
  async function head() {
    // Two requests of one page can do this at the same time; the slower one gets a refusal from GitHub.
    // That is fine if the draft is already where it should be, so read it again before failing.
    const baseSha = async () => (await gh(`${R}/git/ref/heads/${c.base}`)).object.sha;
    const draftSha = async () => (await gh(`${R}/git/ref/heads/${c.branch}`)).object.sha;
    const moved = async (want, e) => { if (e.status >= 500 || await draftSha().catch(() => null) !== want) throw e; return want; };
    let sha;
    try { sha = await draftSha(); }
    catch (e) {
      if (e.status !== 404) throw e;
      sha = await baseSha();
      try { await gh(`${R}/git/refs`, { method: 'POST', body: JSON.stringify({ ref: `refs/heads/${c.branch}`, sha }) }); }
      catch (e2) { return moved(sha, e2); }
      return sha;
    }
    const cmp = await compare();
    if (cmp.ahead_by === 0 && cmp.behind_by > 0) {
      const b = await baseSha();
      try { await gh(`${R}/git/refs/heads/${c.branch}`, { method: 'PATCH', body: JSON.stringify({ sha: b, force: true }) }); }
      catch (e) { return moved(b, e); }
      return b;
    }
    return sha;
  }
  // What the draft has that the base (live) branch does not.
  const compare = () => gh(`${R}/compare/${encodeURIComponent(c.base)}...${encodeURIComponent(c.branch)}`);

  return {
    cfg: c, head,
    // { ahead, files } of unpublished changes on the draft.
    async pending() {
      try { const d = await compare(); return { ahead: d.ahead_by, files: (d.files || []).map(f => f.filename.startsWith(DIR) ? f.filename.slice(DIR.length) : f.filename),
        commits: (d.commits || []).map(x => ({ sha: x.sha, message: x.commit.message, by: x.commit.author?.email || x.commit.author?.name || '', at: x.commit.author?.date || '' })).reverse() }; }
      catch (e) { if (e.status === 404) return { ahead: 0, files: [], commits: [] }; throw e; }
    },
    // Discard every unpublished change: the draft starts again from the live branch.
    async discard() {
      const b = (await gh(`${R}/git/ref/heads/${c.base}`)).object.sha;
      await gh(`${R}/git/refs/heads/${c.branch}`, { method: 'PATCH', body: JSON.stringify({ sha: b, force: true }) });
      return b;
    },
    // Publish: merge the draft into the base branch (a merge commit; 409 if they conflict).
    async publish(message) {
      const r = await gh(`${R}/merges`, { method: 'POST', body: JSON.stringify({ base: c.base, head: c.branch, commit_message: message }) });
      return r ? r.sha : null; // null: nothing to merge
    },
    // Text of frontend/<name> on the draft branch.
    async read(name, ref) {
      return gh(`${R}/contents/${DIR}${name}?ref=${encodeURIComponent(ref || c.branch)}`, { raw: true, headers: { Accept: 'application/vnd.github.raw+json' } });
    },
    // Bytes of frontend/<name>, for a picture that is only on the draft.
    async bytes(name, ref) {
      return gh(`${R}/contents/${DIR}${name}?ref=${encodeURIComponent(ref || c.branch)}`, { bin: true, headers: { Accept: 'application/vnd.github.raw+json' } });
    },
    // Files under frontend/<dir>/ with sizes (one level).
    async list(dir, ref) {
      const items = await gh(`${R}/contents/${DIR}${dir}?ref=${encodeURIComponent(ref || c.branch)}`);
      return items.filter(i => i.type === 'file').map(i => ({ path: i.path.slice(DIR.length), size: i.size }));
    },
    // files: { 'index.html': 'text', 'media/x.webp': { base64 } }. One commit on top of `parent`
    // (the head the files were read at); fast-forward only, so a save made in between gives 409.
    async commit(files, message, author, parent) {
      {
        parent = parent || await head();
        const baseTree = (await gh(`${R}/git/commits/${parent}`)).tree.sha;
        const tree = [];
        for (const [name, v] of Object.entries(files)) {
          const blob = await gh(`${R}/git/blobs`, { method: 'POST', body: JSON.stringify(typeof v === 'string' ? { content: v, encoding: 'utf-8' } : { content: v.base64, encoding: 'base64' }) });
          tree.push({ path: DIR + name, mode: '100644', type: 'blob', sha: blob.sha });
        }
        const t = await gh(`${R}/git/trees`, { method: 'POST', body: JSON.stringify({ base_tree: baseTree, tree }) });
        const body = { message, tree: t.sha, parents: [parent] };
        if (author) body.author = { name: author.name || author.email, email: author.email };
        const cm = await gh(`${R}/git/commits`, { method: 'POST', body: JSON.stringify(body) });
        try {
          await gh(`${R}/git/refs/heads/${c.branch}`, { method: 'PATCH', body: JSON.stringify({ sha: cm.sha, force: false }) });
          return cm.sha;
        } catch (e) { if (e.status === 422) e.status = 409; throw e; }
      }
    },
  };
}
