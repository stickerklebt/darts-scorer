/* Passwort-Hashing mit scrypt (Node-Bordmittel, speicherhart). Format: scrypt$logN$r$p$salt$hash (base64url).
   Concurrency-Cap (max. 2 gleichzeitig) schützt das 256-MB-RAM-Limit von systemd vor OOM bei vielen parallelen Logins. */
import { scrypt as scryptCb, randomBytes, timingSafeEqual } from 'node:crypto';
import { HttpError } from './http.js';

const KEYLEN = 32;
const MAX_CONCURRENT = 2; // 2 × ~32 MB = ~64 MB aktiv → sicher unter MemoryMax=256M
const MAX_QUEUE = 40;
let active = 0;
const queue = [];

function runLimited(fn) {
  if (active < MAX_CONCURRENT) {
    active++;
    return Promise.resolve().then(fn).finally(() => {
      active--;
      const next = queue.shift();
      if (next) next();
    });
  }
  if (queue.length >= MAX_QUEUE) {
    return Promise.reject(new HttpError(503, 'busy', 'Gerade melden sich viele gleichzeitig an. Bitte in wenigen Sekunden erneut versuchen.'));
  }
  return new Promise((ok, fail) => {
    queue.push(() => runLimited(fn).then(ok, fail));
  });
}

const scrypt = (pw, salt, len, o) => runLimited(() => new Promise((ok, fail) => scryptCb(pw, salt, len, o, (e, k) => (e ? fail(e) : ok(k)))));
const opts = (logN, r, p) => ({ N: 2 ** logN, r, p, maxmem: 256 * 2 ** logN * r + 8 * 1024 * 1024 });

export async function hashPassword(pw, logN = 15) {
  const salt = randomBytes(16);
  const key = await scrypt(pw.normalize('NFKC'), salt, KEYLEN, opts(logN, 8, 1));
  return `scrypt$${logN}$8$1$${salt.toString('base64url')}$${key.toString('base64url')}`;
}

export async function verifyPassword(pw, stored) {
  const [alg, logN, r, p, salt, hash] = String(stored).split('$');
  if (alg !== 'scrypt' || !hash) return false;
  const want = Buffer.from(hash, 'base64url');
  const key = await scrypt(pw.normalize('NFKC'), Buffer.from(salt, 'base64url'), want.length, opts(Number(logN), Number(r), Number(p)));
  return key.length === want.length && timingSafeEqual(key, want);
}

/** Braucht ein gespeicherter Hash neue Parameter (z. B. nach Erhöhung von SCRYPT_LOG_N)? */
export const needsRehash = (stored, logN) => Number(String(stored).split('$')[1]) !== logN;
