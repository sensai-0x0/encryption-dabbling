/**
 * Shallow-clone (or fast-forward) open-source reference implementations into research/repos/.
 * research/repos/ is gitignored. Repos with clone:false are skipped unless named explicitly.
 *
 *   bun run fetch:repos              # all clone:true repos
 *   bun run fetch:repos element-web  # a specific repo, even if clone:false
 */
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { loadManifest, type RepoEntry } from "./lib/manifest";
import { MANIFEST_PATH, REPOS_DIR } from "./lib/paths";

async function git(args: readonly string[]): Promise<{ code: number; stderr: string }> {
  const proc = Bun.spawn(["git", ...args], { stdout: "ignore", stderr: "pipe" });
  const code = await proc.exited;
  return { code, stderr: (await new Response(proc.stderr).text()).trim() };
}

async function syncRepo(repo: RepoEntry): Promise<string | null> {
  const dest = join(REPOS_DIR, repo.name);
  const exists = await Bun.file(join(dest, ".git", "HEAD")).exists();
  const args = exists
    ? ["-C", dest, "pull", "--ff-only", "--depth=1"]
    : ["clone", "--depth=1", "--single-branch", repo.url, dest];
  console.log(`${exists ? "↻ updating" : "↓ cloning"} ${repo.name}`);
  const { code, stderr } = await git(args);
  return code === 0 ? null : `${repo.name}: git exit ${code}: ${stderr}`;
}

async function main(): Promise<number> {
  const names = process.argv.slice(2);
  const manifest = await loadManifest(MANIFEST_PATH);
  const selected = manifest.repos.filter((r) => (names.length ? names.includes(r.name) : r.clone));
  await mkdir(REPOS_DIR, { recursive: true });
  const errors = (await Promise.all(selected.map(syncRepo))).filter((e): e is string => e !== null);
  if (errors.length) {
    console.error(`\n${errors.length} failure(s):\n  ${errors.join("\n  ")}`);
    return 1;
  }
  console.log(`\n${selected.length} repo(s) synced into ${REPOS_DIR}/`);
  return 0;
}

main()
  .then((code) => process.exit(code))
  .catch((err) => {
    console.error(err instanceof Error ? err.message : err);
    process.exit(1);
  });
