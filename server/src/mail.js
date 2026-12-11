/* Transaktionaler Mailversand über SMTP (Port 465 SMTPS / Port 587 STARTTLS, AUTH LOGIN) – 0 npm-Abhängigkeiten.
   Nutzt ausschließlich Node-Bordmittel (node:tls, node:net, node:crypto).
   Best-Practice-Zustellbarkeit (insb. für Gmail):
   - Quoted-Printable (RFC 2045) für Text & HTML (kein Base64-Obfuscation-Malus)
   - Inline-CID-Logo (multipart/related) statt externem Bild-Abruf auf eine neue .pro-Domain
   - RFC-5322 Date mit +0000, Reply-To passend zu From, EHLO localhost (kein PTR-Mismatch bei MUA-Submission)
   - Bei Gmail: Message-ID weglassen, damit Gmail seine eigene konsistente @mail.gmail.com-ID erzeugt
   - TLS 1.2+ mit Zertifikatsprüfung, 15-s-Timeout, RFC-5321 Dot-Stuffing, Header-Injection-Schutz.
   In Tests ersetzt `config.sendMail` den Versand (bekommt { to, subject, text, html, inline }). */
import tls from 'node:tls';
import net from 'node:net';
import { randomBytes, randomUUID } from 'node:crypto';

const TIMEOUT_MS = 15_000;
const oneLine = (s) => String(s || '').replace(/[\r\n]+/g, ' ').trim();
const encHeader = (s) => (/^[\x20-\x7e]*$/.test(oneLine(s)) ? oneLine(s) : `=?UTF-8?B?${Buffer.from(oneLine(s), 'utf8').toString('base64')}?=`);
const wrapBase64 = (buf) => (Buffer.from(buf).toString('base64').match(/.{1,76}/g) || ['']).join('\r\n');
const rfc2822Date = (d = new Date()) => d.toUTCString().replace(/ GMT$/, ' +0000');

/** RFC-2045 Quoted-Printable für UTF-8 (klartextlesbar, kein Base64-Spam-Malus, max. 76 Zeichen pro Zeile). */
export function encodeQuotedPrintable(input) {
  const normalized = String(input || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const lines = normalized.split('\n');
  const outLines = [];
  for (const rawLine of lines) {
    const bytes = Buffer.from(rawLine, 'utf8');
    let cur = '';
    const pushToken = (tok) => {
      if (cur.length + tok.length > 75) {
        outLines.push(`${cur}=`);
        cur = '';
      }
      cur += tok;
    };
    for (let i = 0; i < bytes.length; i++) {
      const b = bytes[i];
      const isLast = i === bytes.length - 1;
      const printable = (b >= 33 && b <= 60) || (b >= 62 && b <= 126) || ((b === 9 || b === 32) && !isLast);
      pushToken(printable ? String.fromCharCode(b) : `=${b.toString(16).toUpperCase().padStart(2, '0')}`);
    }
    outLines.push(cur);
  }
  return outLines.join('\r\n');
}

function extractEmail(addr) {
  const s = oneLine(addr);
  const m = /<([^<>@\s]+@[^<>@\s]+)>/.exec(s);
  const email = (m ? m[1] : s).trim();
  if (!email || /[\s<>]/.test(email) || !email.includes('@')) throw new Error('Ungültige E-Mail-Adresse');
  return email;
}

/** RFC-5322/MIME multipart/alternative (text/plain + text/html bzw. multipart/related mit Inline-Bildern) */
export function buildMimeMessage({ from, to, subject, text, html, inline = [], host = '' }) {
  const altBoundary = `dv_alt_${randomBytes(10).toString('hex')}`;
  const fromEmail = extractEmail(from);
  const fromDomain = fromEmail.split('@')[1].toLowerCase();
  const isGmail = fromDomain === 'gmail.com' || fromDomain === 'googlemail.com' || /gmail\.com$/i.test(host);

  const headers = [
    `From: ${oneLine(from)}`,
    `Reply-To: ${fromEmail}`,
    `To: ${oneLine(to)}`,
    `Subject: ${encHeader(subject)}`,
    `Date: ${rfc2822Date()}`,
    ...(!isGmail ? [`Message-ID: <${randomUUID()}@${fromDomain}>`] : []),
    'MIME-Version: 1.0',
  ];

  if (!html) {
    return [
      ...headers,
      'Content-Type: text/plain; charset=utf-8',
      'Content-Transfer-Encoding: quoted-printable',
      '',
      encodeQuotedPrintable(text),
      '',
    ].join('\r\n');
  }

  const htmlPart = inline && inline.length
    ? (() => {
        const relBoundary = `dv_rel_${randomBytes(10).toString('hex')}`;
        const parts = [
          `Content-Type: multipart/related; boundary="${relBoundary}"`,
          '',
          `--${relBoundary}`,
          'Content-Type: text/html; charset=utf-8',
          'Content-Transfer-Encoding: quoted-printable',
          '',
          encodeQuotedPrintable(html),
          '',
        ];
        for (const att of inline) {
          parts.push(
            `--${relBoundary}`,
            `Content-Type: ${oneLine(att.type)}; name="${oneLine(att.filename)}"`,
            'Content-Transfer-Encoding: base64',
            `Content-ID: <${oneLine(att.cid)}>`,
            `Content-Disposition: inline; filename="${oneLine(att.filename)}"`,
            '',
            wrapBase64(att.data),
            '',
          );
        }
        parts.push(`--${relBoundary}--`);
        return parts.join('\r\n');
      })()
    : [
        'Content-Type: text/html; charset=utf-8',
        'Content-Transfer-Encoding: quoted-printable',
        '',
        encodeQuotedPrintable(html),
      ].join('\r\n');

  return [
    ...headers,
    `Content-Type: multipart/alternative; boundary="${altBoundary}"`,
    '',
    `--${altBoundary}`,
    'Content-Type: text/plain; charset=utf-8',
    'Content-Transfer-Encoding: quoted-printable',
    '',
    encodeQuotedPrintable(text),
    '',
    `--${altBoundary}`,
    htmlPart,
    '',
    `--${altBoundary}--`,
    '',
  ].join('\r\n');
}

/** Zeilenweiser SMTP-Reader (unterstützt mehrzeilige Antworten wie 250-… / 250 …) */
function createSmtpReader(socket) {
  let buf = '';
  const pending = [];
  let closedErr = null;
  const lines = [];

  function flush() {
    while (pending.length) {
      let endIdx = -1;
      for (let i = 0; i < lines.length; i++) {
        if (/^\d{3} /.test(lines[i])) { endIdx = i; break; }
      }
      if (endIdx < 0) break;
      const chunk = lines.splice(0, endIdx + 1);
      const last = chunk[chunk.length - 1];
      const code = Number(last.slice(0, 3));
      pending.shift().resolve({ code, text: chunk.join('\n') });
    }
    if (closedErr) {
      while (pending.length) pending.shift().reject(closedErr);
    }
  }

  const onData = (d) => {
    buf += d;
    let nl;
    while ((nl = buf.indexOf('\n')) >= 0) {
      lines.push(buf.slice(0, nl).replace(/\r$/, ''));
      buf = buf.slice(nl + 1);
    }
    flush();
  };
  const fail = (err) => { closedErr = closedErr || err; flush(); };
  const onTimeout = () => { socket.destroy(); fail(new Error('SMTP Zeitüberschreitung')); };
  const onClose = () => fail(new Error('SMTP-Verbindung unerwartet geschlossen'));

  socket.setEncoding('utf8');
  socket.on('data', onData);
  socket.on('error', fail);
  socket.on('timeout', onTimeout);
  socket.on('close', onClose);

  return {
    next() {
      return new Promise((resolve, reject) => {
        pending.push({ resolve, reject });
        flush();
      });
    },
    detach() {
      socket.off('data', onData);
      socket.off('error', fail);
      socket.off('timeout', onTimeout);
      socket.off('close', onClose);
    },
  };
}

/** Einzelne E-Mail direkt über SMTPS (Port 465, implizites TLS) oder STARTTLS (Port 587) versenden. */
export async function sendSmtp(mailCfg, { to, subject, text, html, inline }) {
  const { host, port, secure = port === 465, starttls = port === 587, user, pass, from } = mailCfg;
  if (!user || !pass) throw new Error('Mailversand nicht konfiguriert (GMAIL_APP_PASSWORD / SMTP_PASS fehlt)');
  const envelopeFrom = extractEmail(from || user);
  const envelopeTo = extractEmail(to);
  const mime = buildMimeMessage({ from: from || user, to: envelopeTo, subject, text, html, inline, host });
  // RFC 5321 Dot-Stuffing: jede Zeile, die mit "." beginnt, verdoppeln
  const stuffed = mime.replace(/(^|\r\n)\./g, '$1..');

  let socket = secure
    ? tls.connect({ host, port, servername: host, minVersion: 'TLSv1.2', rejectUnauthorized: true })
    : net.connect({ host, port });
  socket.setTimeout(TIMEOUT_MS);

  let reader = createSmtpReader(socket);
  const send = (line) => new Promise((ok, fail) => socket.write(`${line}\r\n`, (e) => (e ? fail(e) : ok())));
  const expect = async (codes, step) => {
    const res = await reader.next();
    if (!codes.includes(res.code)) throw new Error(`SMTP ${step} fehlgeschlagen (${res.code})`);
    return res;
  };

  try {
    await expect([220], 'greeting');
    await send('EHLO localhost');
    await expect([250], 'EHLO');

    if (!secure && starttls) {
      await send('STARTTLS');
      await expect([220], 'STARTTLS');
      reader.detach();
      socket = await new Promise((ok, fail) => {
        const t = tls.connect({ socket, servername: host, minVersion: 'TLSv1.2', rejectUnauthorized: true }, () => ok(t));
        t.once('error', fail);
      });
      socket.setTimeout(TIMEOUT_MS);
      reader = createSmtpReader(socket);
      await send('EHLO localhost');
      await expect([250], 'EHLO-TLS');
    }

    await send('AUTH LOGIN');
    await expect([334], 'AUTH LOGIN');
    await send(Buffer.from(user, 'utf8').toString('base64'));
    await expect([334], 'AUTH user');
    await send(Buffer.from(pass, 'utf8').toString('base64'));
    await expect([235], 'AUTH pass');
    await send(`MAIL FROM:<${envelopeFrom}>`);
    await expect([250], 'MAIL FROM');
    await send(`RCPT TO:<${envelopeTo}>`);
    await expect([250, 251], 'RCPT TO');
    await send('DATA');
    await expect([354], 'DATA');
    await new Promise((ok, fail) => socket.write(`${stuffed}\r\n.\r\n`, (e) => (e ? fail(e) : ok())));
    const done = await expect([250], 'DATA end');
    await send('QUIT').catch(() => {});
    return done;
  } finally {
    socket.end();
  }
}

export function createMailer(config) {
  if (typeof config.sendMail === 'function') return config.sendMail;
  return (msg) => sendSmtp(config.mail, msg);
}
