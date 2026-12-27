import type { Clip } from "@app/rules"

/** What is dragged over the page, as the cat sees it: only the kind, never the contents. Null is nothing for the cat. */
export function kindOf({ types, files }: Pick<DataTransfer, "types"> & { files: { length: number } }): Exclude<Clip["kind"], "none"> | null {
  if (types.includes("Files")) return files.length > 1 ? "files" : "file"
  return types.includes("text/plain") ? "text" : null
}
