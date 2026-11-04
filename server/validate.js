import { HttpError } from "./http.js";

/**
 * Usernames are intentionally narrow: Latin letters, digits, dot, dash and
 * underscore. That keeps them safe to show in the UI and impossible to
 * confuse with each other by case or Unicode look-alikes.
 */
const USERNAME_RE = /^[a-zA-Z0-9._-]{3,32}$/;

/**
 * Common passwords are rejected outright. This is a short list of the ones
 * that actually appear in credential-stuffing lists; the length floor does
 * most of the work.
 */
const WEAK = new Set([
  "password",
  "password1",
  "password123",
  "qwerty",
  "qwerty123",
  "12345678",
  "123456789",
  "1234567890",
  "iloveyou",
  "admin",
  "admin123",
  "letmein",
  "welcome",
  "monkey",
  "dragon",
  "football",
  "abc12345",
  "praxis",
  "praxis123",
]);

export function normalizeUsername(value) {
  if (typeof value !== "string") {
    throw new HttpError(400, "Введите имя пользователя");
  }

  const username = value.trim();

  if (!USERNAME_RE.test(username)) {
    throw new HttpError(
      400,
      "Имя: 3–32 символа, латиница, цифры, точка, дефис или подчёркивание"
    );
  }

  return username;
}

/** Case-insensitive uniqueness without storing a second copy of the name. */
export function usernameKey(username) {
  return username.toLowerCase();
}

/**
 * Password rules. The floor and the digit test are mirrored in
 * `src/lib/password.ts` so the form can say the same sentence without a round
 * trip; change both together.
 */
export function validatePassword(value) {
  if (typeof value !== "string") {
    throw new HttpError(400, "Введите пароль");
  }

  // Count code points so emoji and Cyrillic are not unfairly penalised.
  const length = [...value].length;

  if (length < 8) {
    throw new HttpError(400, "Пароль должен быть не короче 8 символов");
  }

  if (length > 200) {
    throw new HttpError(400, "Пароль слишком длинный");
  }

  if (WEAK.has(value.toLowerCase())) {
    throw new HttpError(400, "Этот пароль слишком распространён");
  }

  if (!/\d/.test(value)) {
    throw new HttpError(400, "Добавьте в пароль хотя бы одну цифру");
  }

  return value;
}
