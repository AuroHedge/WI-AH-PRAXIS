import {
  createHash,
  randomBytes,
  scrypt as scryptCb,
  timingSafeEqual,
} from "node:crypto";
import { promisify } from "node:util";

const scrypt = promisify(scryptCb);

/**
 * scrypt parameters. N is deliberately high (32 MiB of memory per hash) which
 * is the OWASP-recommended floor for interactive logins and makes GPU/ASIC
 * cracking expensive. Raising N means changing the version tag below, since
 * the parameters are stored alongside each hash.
 */
const N = 32768;
const R = 8;
const P = 1;
const KEYLEN = 64;

/**
 * N=32768 with r=8 needs exactly 32 MiB, which is Node's default limit — so
 * it must be raised explicitly or every hash throws.
 */
const MAXMEM = 256 * 1024 * 1024;

const VERSION = `scrypt$${N}$${R}$${P}`;

export async function hashPassword(password) {
  const salt = randomBytes(16);
  const key = await scrypt(password, salt, KEYLEN, {
    N,
    r: R,
    p: P,
    maxmem: MAXMEM,
  });

  return `${VERSION}$${salt.toString("base64")}$${key.toString("base64")}`;
}

export async function verifyPassword(password, stored) {
  const parts = String(stored).split("$");

  if (parts.length !== 6 || parts[0] !== "scrypt") return false;

  const n = Number(parts[1]);
  const r = Number(parts[2]);
  const p = Number(parts[3]);

  if (!Number.isFinite(n) || !Number.isFinite(r) || !Number.isFinite(p)) {
    return false;
  }

  const salt = Buffer.from(parts[4], "base64");
  const expected = Buffer.from(parts[5], "base64");

  // Reject absurd parameters from a tampered row before allocating memory.
  if (n > 1 << 20 || r > 32 || p > 16) return false;

  const key = await scrypt(password, salt, expected.length, {
    N: n,
    r,
    p,
    maxmem: MAXMEM,
  });

  return expected.length === key.length && timingSafeEqual(expected, key);
}

export function newSessionToken() {
  return randomBytes(32).toString("base64url");
}

/** Sessions are looked up by hash, so a database leak does not leak tokens. */
export function hashToken(token) {
  return createHash("sha256").update(token).digest("hex");
}

export function randomId(bytes = 16) {
  return randomBytes(bytes).toString("base64url");
}

export function sha256(value) {
  return createHash("sha256").update(value).digest("hex");
}
