import { z } from "zod";

const ARXIV_ID = /^\d{4}\.\d{4,5}$/;
const SLUG = /^[a-z0-9][a-z0-9.-]*$/;

export const ArxivEntrySchema = z.object({
  id: z.string().regex(ARXIV_ID, "arXiv id must look like YYMM.NNNNN (no version suffix)"),
  domain: z.string().min(1),
  topic: z.string().min(1),
});

export const DocumentEntrySchema = z.object({
  slug: z.string().regex(SLUG),
  domain: z.string().min(1),
  title: z.string().min(1),
  url: z.string().url(),
  format: z.enum(["pdf", "md"]),
});

export const ManualEntrySchema = z.object({
  title: z.string().min(1),
  url: z.string().url(),
  reason: z.string().min(1),
});

export const RepoEntrySchema = z.object({
  name: z.string().regex(/^[A-Za-z0-9._-]+$/),
  url: z.string().url().startsWith("https://github.com/"),
  why: z.string().min(1),
  clone: z.boolean(),
});

export const ManifestSchema = z
  .object({
    arxiv: z.array(ArxivEntrySchema),
    documents: z.array(DocumentEntrySchema),
    manual: z.array(ManualEntrySchema),
    repos: z.array(RepoEntrySchema),
  })
  .superRefine((m, ctx) => {
    const dupes = (xs: readonly string[]) => xs.filter((x, i) => xs.indexOf(x) !== i);
    for (const id of dupes(m.arxiv.map((a) => a.id)))
      ctx.addIssue({ code: "custom", message: `duplicate arXiv id ${id}` });
    for (const s of dupes(m.documents.map((d) => d.slug)))
      ctx.addIssue({ code: "custom", message: `duplicate document slug ${s}` });
  });

export type ArxivEntry = z.infer<typeof ArxivEntrySchema>;
export type DocumentEntry = z.infer<typeof DocumentEntrySchema>;
export type RepoEntry = z.infer<typeof RepoEntrySchema>;
export type Manifest = z.infer<typeof ManifestSchema>;

export function parseManifest(raw: unknown): Manifest {
  const result = ManifestSchema.safeParse(raw);
  if (!result.success) {
    const detail = result.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("\n");
    throw new Error(`Invalid research manifest:\n${detail}`);
  }
  return result.data;
}

export async function loadManifest(path: string): Promise<Manifest> {
  const file = Bun.file(path);
  if (!(await file.exists())) throw new Error(`Manifest not found: ${path}`);
  return parseManifest(await file.json());
}
