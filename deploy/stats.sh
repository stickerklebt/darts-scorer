#!/usr/bin/env bash
# Auswertung der First-Party-Webanalyse (nur Marketing-Website, nur nach Einwilligung).
# Aufruf:  bash deploy/stats.sh       (letzte 30 Tage)
#          bash deploy/stats.sh 7     (letzte 7 Tage)
set -euo pipefail

APP_DIR="$(cd "$(dirname "$0")/.." && pwd)"
DAYS="${1:-30}"
DB_FILE="${DATA_DIR:-/var/lib/darts}/darts.db"

if [ ! -r "$DB_FILE" ] && [ "$(id -u)" -ne 0 ]; then
  exec sudo bash "$0" "$@"
fi

node --disable-warning=ExperimentalWarning - "$APP_DIR" "$DB_FILE" "$DAYS" <<'EOF'
import { DatabaseSync } from 'node:sqlite';
import { pathToFileURL } from 'node:url';
import { join } from 'node:path';

const [appDir, dbFile, days] = process.argv.slice(2);
const { queryAnalyticsSummary } = await import(pathToFileURL(join(appDir, 'server/src/routes/analytics.js')).href);

const db = new DatabaseSync(dbFile, { readOnly: true });
try {
  const s = queryAnalyticsSummary(db, days);
  const t = s.totals;
  console.log(`\nDartvader Website-Statistik (letzte ${s.periodDays} Tage)\n${'─'.repeat(48)}`);
  console.log(`Seitenaufrufe:      ${t.pageviews}`);
  console.log(`Besucher (unique):  ${t.visitors}  (mit Cookie-Einwilligung: ${t.consentedVisitors} · ${t.consentRate} %, Wiederkehrer: ${t.returningVisitors})`);
  console.log(`CTA-Klicks (/play): ${t.ctaClicks}  (${t.ctaVisitors} Besucher · ${t.ctaRate} % der Zugestimmten)`);
  console.log(`Instagram-Klicks:   ${t.outboundClicks}`);

  if (s.byLang.length) {
    console.log('\nNach Sprache:');
    for (const r of s.byLang) console.log(`  ${String(r.lang).padEnd(4)}  ${String(r.visitors).padStart(5)} Besucher · ${String(r.pageviews).padStart(5)} Aufrufe · ${String(r.cta_clicks).padStart(4)} CTA`);
  }
  if (s.byDevice.length) {
    console.log('\nNach Gerät:');
    for (const r of s.byDevice) console.log(`  ${String(r.device).padEnd(8)} ${String(r.visitors).padStart(5)} Besucher · ${String(r.pageviews).padStart(5)} Aufrufe`);
  }
  if (s.byCta.length) {
    console.log('\nCTA-Klicks nach Position:');
    for (const r of s.byCta) console.log(`  ${String(r.target).padEnd(14)} ${String(r.clicks).padStart(5)} Klicks (${r.visitors} Besucher)`);
  }
  if (s.bySection.length) {
    console.log('\nGesehene Abschnitte:');
    for (const r of s.bySection) console.log(`  ${String(r.section).padEnd(12)} ${String(r.visitors).padStart(5)} Besucher`);
  }
  if (s.topReferrers.length) {
    console.log('\nTop-Referrer:');
    for (const r of s.topReferrers) console.log(`  ${String(r.host).padEnd(28)} ${String(r.visitors).padStart(5)} Besucher`);
  }
  if (s.topCampaigns.length) {
    console.log('\nUTM-Kampagnen:');
    for (const r of s.topCampaigns) console.log(`  ${`${r.source}/${r.medium}/${r.campaign}`.padEnd(32)} ${String(r.visitors).padStart(5)} Besucher · ${r.cta_clicks} CTA`);
  }
  if (s.daily.length) {
    console.log('\nTagesverlauf (zuletzt max. 14 Tage):');
    for (const r of s.daily.slice(-14)) console.log(`  ${r.day}  ${String(r.visitors).padStart(4)} Besucher · ${String(r.pageviews).padStart(4)} Aufrufe · ${String(r.cta_clicks).padStart(3)} CTA`);
  }
  console.log('');
} finally {
  db.close();
}
EOF
