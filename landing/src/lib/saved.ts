/** What the visitor has chosen on this site. A browser may forbid to keep it: then the page works without. */
export function saved(name: "theme" | "lang"): string | null {
  try {
    return localStorage.getItem(name)
  } catch {
    return null
  }
}

export function save(name: "theme" | "lang", value: string | null) {
  try {
    if (value === null) localStorage.removeItem(name)
    else localStorage.setItem(name, value)
  } catch {
    // It holds until the page is closed.
  }
}
