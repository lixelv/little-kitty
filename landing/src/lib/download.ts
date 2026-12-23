/** The link from .env, or null when there is none yet: only https will do. */
export function downloadUrl(raw: string | undefined): string | null {
  const url = raw?.trim() ?? ""
  return url.startsWith("https://") && URL.canParse(url) ? url : null
}
