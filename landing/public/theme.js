// Before the first paint, so that the page does not flash. The same rule as in src/lib/theme.ts.
{
  let saved
  try {
    saved = localStorage.getItem("theme")
  } catch {}
  const dark = saved === "dark" || (saved !== "light" && matchMedia("(prefers-color-scheme: dark)").matches)
  document.documentElement.dataset.theme = dark ? "dark" : "light"
}
