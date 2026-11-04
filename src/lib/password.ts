/**
 * Password rules, mirrored from `server/validate.js`.
 *
 * The server is the authority — it rejects the request either way — but a form
 * that only says "too short" after a round trip is a bad form. Keeping the
 * floor and the character classes here means the same sentence appears under
 * the field as would come back from the API.
 */

export const PASSWORD_MIN = 10;
export const PASSWORD_MAX = 200;

export const PASSWORD_HINT = `Не короче ${PASSWORD_MIN} символов, буквы и цифра`;

/**
 * `null` when the password is acceptable, otherwise a message for the field.
 *
 * Deliberately does not test for whitespace or symbols: the server does not
 * either, and a client stricter than the server locks people out of rules they
 * were never told about.
 */
export function checkPassword(value: string): string | null {
  // Count code points, as the server does, so Cyrillic and emoji are not
  // penalised for being outside the BMP.
  const length = [...value].length;

  if (length < PASSWORD_MIN) {
    return `Пароль должен быть не короче ${PASSWORD_MIN} символов`;
  }

  if (length > PASSWORD_MAX) return "Пароль слишком длинный";

  if (!/[a-zA-Zа-яА-Я]/.test(value) || !/\d/.test(value)) {
    return "Добавьте в пароль буквы и хотя бы одну цифру";
  }

  return null;
}
