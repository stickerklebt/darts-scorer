#!/usr/bin/env bash
# Testet den Gmail-Mailversand mit der echten Konfiguration aus .env (im Dartvader-HTML-Design).
# Aufruf:  bash deploy/test-mail.sh empfaenger@beispiel.de
set -euo pipefail

APP_DIR="$(cd "$(dirname "$0")/.." && pwd)"
TO="${1:-mail.jmahler@gmail.com}"

if [ -f "$APP_DIR/.env" ]; then
  set -a
  # shellcheck disable=SC1091
  source "$APP_DIR/.env"
  set +a
fi

cd "$APP_DIR"
node -e '
import { loadConfig } from "./server/src/config.js";
import { createMailer } from "./server/src/mail.js";
import { testMail } from "./server/src/mail-templates.js";

const to = process.argv[1];
const config = loadConfig();
if (!config.mail.pass) {
  console.error("Fehler: GMAIL_APP_PASSWORD ist leer. Bitte in /opt/darts-scorer/.env eintragen.");
  process.exit(1);
}
const send = createMailer(config);
const msg = testMail({ publicUrl: config.publicUrl });
await send({ to, ...msg });
console.log("OK: Testmail im Dartvader-Design erfolgreich gesendet an", to);
' "$TO"
