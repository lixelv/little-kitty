/** Without case, and ё is е. */
const plain = (text: string) => text.toLowerCase().replaceAll("ё", "е")

/** Those whose name has every word that was typed, whole or a part of it. */
export function search<T extends { name: string }>(all: readonly T[], typed: string): T[] {
  const words = plain(typed).split(/\s+/).filter(Boolean)
  return all.filter(({ name }) => words.every((word) => plain(name).includes(word)))
}
