/* Konfiguration. Von außen einstellbar sind nur PORT und DATA_DIR (setzt darts.service), alles andere ist fest.
   Node lauscht nur auf 127.0.0.1 – erreichbar ist der Server ausschließlich über nginx davor, deshalb werden die
   Proxy-Header (X-Forwarded-For/-Proto/-Host) ausgewertet. `over` ist nur für Tests. */
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));

export function loadConfig(env = process.env, over = {}) {
  const smtpUser = String(env.SMTP_USER || 'mail.jmahler@gmail.com').trim();
  // Google zeigt App-Passwörter mit Leerzeichen (xxxx xxxx xxxx xxxx) – Leerzeichen automatisch entfernen
  const smtpPass = String(env.GMAIL_APP_PASSWORD || env.SMTP_PASS || '').replace(/\s+/g, '');
  return {
    host: '127.0.0.1',
    port: Number(env.PORT) || 8080,
    /** Persistente Daten (SQLite + Backups) */
    dataDir: resolve(env.DATA_DIR || resolve(here, '../../.data')),
    /** Ordner mit site/, play/, js/, css/ … (Repo-Wurzel) */
    appDir: resolve(here, '../..'),
    trustProxy: true,
    /** Secure-Cookie, sobald der äußere Proxy HTTPS meldet (X-Forwarded-Proto: https) */
    cookieSecure: 'auto',
    sessionDays: 90,
    maxSessionDays: 365,              // absolutes Maximum einer Sitzung (auch bei täglicher Nutzung)
    maxSessionsPerUser: 20,           // höchstens 20 parallele Geräte/Sitzungen pro Konto
    maxBodyBytes: 20 * 1024 * 1024,   // passend zu client_max_body_size 20m in nginx.conf
    authRatePerMin: 30,               // Anfragen pro Minute und IP auf /api/auth/*
    scryptLogN: 15,                   // scrypt-Kosten: ≈ 32 MB RAM, ~50–100 ms pro Hash
    logRequests: true,
    /** Passwort vergessen: Link in der Mail zeigt immer hierhin (nie aus dem Host-Header – sonst Link-Fälschung möglich) */
    publicUrl: 'https://dartvader.pro',
    /** Mailversand direkt über SMTP (465 SMTPS oder 587 STARTTLS). Konfiguration liegt in .env (in .gitignore). */
    mail: {
      host: String(env.SMTP_HOST || 'smtp.gmail.com').trim(),
      port: Number(env.SMTP_PORT) || 465,
      secure: env.SMTP_SECURE !== undefined ? env.SMTP_SECURE !== 'false' : (Number(env.SMTP_PORT) || 465) === 465,
      starttls: env.SMTP_STARTTLS !== undefined ? env.SMTP_STARTTLS !== 'false' : (Number(env.SMTP_PORT) || 465) === 587,
      user: smtpUser,
      pass: smtpPass,
      from: String(env.MAIL_FROM || `Dartvader <${smtpUser}>`).trim(),
    },
    resetMinutes: 60,
    /** Optionales Geheimnis für GET /api/analytics/summary (aus .env: ANALYTICS_TOKEN). Leer = Endpunkt aus (404). */
    analyticsToken: String(env.ANALYTICS_TOKEN || '').trim(),
    ...over,
  };
}
