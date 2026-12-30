/** The languages of the app and of the site, in the order of the lists. The same as `Lang` in cat-core; what they are called is in the texts. */
export const LANGS = ["en", "ru", "de", "es", "fr", "ja", "zh", "ko"] as const
export type Lang = (typeof LANGS)[number]

export const isLang = (tag: string | null): tag is Lang => (LANGS as readonly (string | null)[]).includes(tag)
/** Of a tag like "ru-RU"; English for a language that nobody speaks here. */
export const langOf = (tag: string): Lang => {
  const language = tag.toLowerCase().split(/[-_]/)[0]
  return isLang(language) ? language : "en"
}
