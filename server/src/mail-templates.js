/* Transaktionale E-Mail-Vorlagen im Dartvader-Stil (dunkle App-Optik, Bordeaux-Akzent, Inline-CID-Logo).
   Kein externer Bild-Abruf von einer .pro-Domain (verhindert Tracking-/Spam-Signale), kompaktes HTML,
   gesundes Text/HTML-Verhältnis, alle Variablen HTML-escaped. */
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

let logoBytes = null;
function getLogoInline() {
  if (logoBytes === null) {
    try {
      const p = resolve(dirname(fileURLToPath(import.meta.url)), '../../dartvader-180.png');
      logoBytes = readFileSync(p);
    } catch {
      logoBytes = false;
    }
  }
  return logoBytes ? [{ cid: 'dartvader-logo', type: 'image/png', filename: 'dartvader.png', data: logoBytes }] : [];
}

function wrapLayout({ title, bodyHtml, ctaLabel, ctaUrl, footNote }) {
  const inline = getLogoInline();
  const logoTag = inline.length
    ? '<img src="cid:dartvader-logo" width="48" height="48" alt="Dartvader" style="display:block;width:48px;height:48px;border-radius:10px;border:1px solid #2c2e38;margin:0 auto 10px;">'
    : '';
  const html = `<!doctype html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark light">
<title>${esc(title)}</title>
</head>
<body style="margin:0;padding:24px 12px;background-color:#08080a;color:#eef0f3;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:460px;margin:0 auto;background-color:#111116;border:1px solid #262730;border-radius:16px;overflow:hidden;">
<tr><td style="height:4px;background-color:#b3243f;font-size:0;line-height:0;">&nbsp;</td></tr>
<tr><td align="center" style="padding:26px 26px 12px;">
${logoTag}<div style="font-size:13px;font-weight:700;letter-spacing:4px;text-transform:uppercase;color:#cfd3d9;">DARTVADER</div>
</td></tr>
<tr><td align="center" style="padding:4px 26px 8px;"><h1 style="margin:0;font-size:21px;line-height:1.3;font-weight:700;color:#f4f6f8;">${esc(title)}</h1></td></tr>
<tr><td style="padding:6px 26px 20px;font-size:15px;line-height:1.6;color:#c4c8cf;text-align:center;">${bodyHtml}</td></tr>
${ctaUrl ? `<tr><td align="center" style="padding:0 26px 18px;"><a href="${esc(ctaUrl)}" target="_blank" style="display:inline-block;padding:14px 28px;background-color:#b3243f;border:1px solid #d2465f;border-radius:12px;font-size:14px;font-weight:700;letter-spacing:1.2px;text-transform:uppercase;color:#f4f6f8;text-decoration:none;">${esc(ctaLabel)}</a></td></tr>` : ''}
<tr><td style="padding:0 26px 24px;text-align:center;font-size:13px;line-height:1.5;color:#8e939e;">
${footNote ? `<p style="margin:0 0 12px;">${esc(footNote)}</p>` : ''}${ctaUrl ? `<p style="margin:0 0 12px;font-size:12px;word-break:break-all;color:#7a7e88;">Direkter Link: <a href="${esc(ctaUrl)}" style="color:#cfd3d9;">${esc(ctaUrl)}</a></p>` : ''}<p style="margin:0;font-size:12px;color:#686b72;">Falls du diese Nachricht nicht angefordert hast, kannst du sie einfach ignorieren.</p>
</td></tr>
<tr><td align="center" style="padding:12px 20px;background-color:#0c0c10;border-top:1px solid #1e1f27;font-size:11px;letter-spacing:1.5px;text-transform:uppercase;color:#686b72;">Dartvader</td></tr>
</table>
</body>
</html>`;
  return { html, inline };
}

/** Passwort-zurücksetzen-Mail (Text + HTML im App-Stil mit Inline-Logo) */
export function passwordResetMail({ username, link, minutes }) {
  const subject = 'Neues Passwort fuer dein Dartvader-Konto';
  const text = [
    `Hallo ${username},`,
    '',
    `du hast ein neues Passwort für dein Dartvader-Konto angefordert. Über diesen Link kannst du es in den nächsten ${minutes} Minuten einmalig festlegen:`,
    '',
    link,
    '',
    'Falls du das nicht warst, ignoriere diese Nachricht einfach – dein bisheriges Passwort bleibt unverändert.',
    '',
    'Viele Grüße',
    'Dartvader',
  ].join('\n');

  const { html, inline } = wrapLayout({
    title: 'Passwort zurücksetzen',
    bodyHtml: `Hallo <strong style="color:#f4f6f8;">${esc(username)}</strong>,<br>über den Button unten kannst du ein neues Passwort für dein Dartvader-Konto festlegen.`,
    ctaLabel: 'Neues Passwort festlegen',
    ctaUrl: link,
    footNote: `Der Link gilt ${minutes} Minuten und kann nur einmal genutzt werden.`,
  });

  return { subject, text, html, inline };
}

/** Test-Mail zum Prüfen der Zustellung (`deploy/test-mail.sh`) */
export function testMail({ publicUrl = 'https://dartvader.pro' } = {}) {
  const subject = 'Willkommen bei Dartvader';
  const text = [
    'Hallo Jannick,',
    '',
    'dein Dartvader-Konto kann jetzt E-Mails zum Zurücksetzen des Passworts verschicken. So sehen künftig alle Nachrichten aus deiner App aus.',
    '',
    `App öffnen: ${publicUrl}/play/`,
    '',
    'Viele Grüße',
    'Dartvader',
  ].join('\n');

  const { html, inline } = wrapLayout({
    title: 'Willkommen bei Dartvader',
    bodyHtml: 'Hallo,<br>der Mailversand für dein Dartvader-Konto ist eingerichtet. Nachrichten zum Zurücksetzen deines Passworts kommen ab sofort genau in dieser Optik bei dir an.',
    ctaLabel: 'Dartvader öffnen',
    ctaUrl: `${publicUrl}/play/`,
    footNote: 'Darts-Scorer, Statistiken und Partyspiele direkt im Browser.',
  });
  return { subject, text, html, inline };
}
