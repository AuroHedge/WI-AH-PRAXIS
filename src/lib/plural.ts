/**
 * Russian plural form for a count.
 *
 *   plural(1, "задание", "задания", "заданий")  → "задание"
 *   plural(3, …)   → "задания"
 *   plural(44, …)  → "заданий"
 *   plural(12, …)  → "заданий"   (the teens are the exception)
 */
export function plural(count: number, one: string, few: string, many: string) {
  const mod10 = count % 10;
  const mod100 = count % 100;

  if (mod10 === 1 && mod100 !== 11) return one;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few;

  return many;
}

/** "1 задание" / "3 задания" / "44 задания" — the tasks copy used across views. */
export function taskWord(count: number) {
  return plural(count, "задание", "задания", "заданий");
}

/**
 * The genitive form, for counts after "из": "23 из 81 задания", "5 из 20
 * заданий". Only a numeral ending in 1 takes the singular.
 */
export function taskWordGenitive(count: number) {
  const mod10 = count % 10;
  const mod100 = count % 100;

  return mod10 === 1 && mod100 !== 11 ? "задания" : "заданий";
}
