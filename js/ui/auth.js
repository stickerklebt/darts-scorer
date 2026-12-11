/* Anmeldung beim Start: minimalistischer, aufgeräumter 2-Tab-Screen (Anmelden | Registrieren) im App-Stil.
   Keine E-Mail-Vorabprüfung (kein Account-Enumeration-Orakel). Link aus der Mail (?reset=TOKEN) → „Neues Passwort“. */
import { ui } from '../store.js';
import { html, raw, noTr } from './html.js';
import { crestLine } from './svg.js';
import { legalFoot } from './legal.js';

export function authView() {
  const a = ui.auth || (ui.auth = { step: 'login', email: '' });
  const step = a.step === 'email' ? 'login' : a.step;
  const err = a.error ? html`<p class="auth-err" role="alert">${a.error}</p>` : '';
  const busy = raw(a.busy ? 'disabled' : '');
  const type = a.show ? 'text' : 'password';
  const showBtn = html`<button class="auth-eye" data-act="pwShow" type="button" aria-label="${a.show ? 'Passwort verbergen' : 'Passwort zeigen'}">${a.show ? 'Verbergen' : 'Zeigen'}</button>`;
  const tabs = html`<div class="auth-tabs" role="tablist" aria-label="Anmeldung">
    <button type="button" role="tab" aria-selected="${step === 'login' ? 'true' : 'false'}" class="${step === 'login' ? 'on' : ''}" data-act="authMode" data-v="login" ${busy}>Anmelden</button>
    <button type="button" role="tab" aria-selected="${step === 'register' ? 'true' : 'false'}" class="${step === 'register' ? 'on' : ''}" data-act="authMode" data-v="register" ${busy}>Registrieren</button>
  </div>`;

  let body;
  if (step === 'sent') {
    body = html`<div class="auth-form" data-key="auth-sent">
      <h1 class="display">Postfach prüfen</h1>
      <p class="auth-lead">Falls ein Konto existiert, ist ein Einmal-Link unterwegs (60 Min. gültig).</p>
      <button class="btn red big" data-act="authBack">Zurück</button>
    </div>`;
  } else if (step === 'forgot') {
    body = html`<div class="auth-form" data-key="auth-forgot">
      <h1 class="display">Passwort vergessen</h1>
      <input id="authEmail" class="field plain" type="text" placeholder="E-Mail oder Name" aria-label="E-Mail oder Name" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="send" value="${a.email || ''}">
      ${err}
      <button class="btn red big" data-act="authForgot" ${busy}>${a.busy ? 'Moment …' : 'Link senden'}</button>
      <button class="auth-sublink" data-act="authBack" type="button" ${busy}>Zurück zur Anmeldung</button>
    </div>`;
  } else if (step === 'reset') {
    body = html`<div class="auth-form" data-key="auth-reset">
      <h1 class="display">Neues Passwort</h1>
      <div class="auth-pw-wrap">
        <input id="authPw" class="field plain" type="${type}" placeholder="Neues Passwort (mind. 8 Zeichen)" aria-label="Neues Passwort" autocomplete="new-password" enterkeyhint="next">
        ${showBtn}
      </div>
      <input id="authPw2" class="field plain" type="${type}" placeholder="Passwort wiederholen" aria-label="Passwort wiederholen" autocomplete="new-password" enterkeyhint="go">
      ${err}
      <button class="btn red big" data-act="authReset" ${busy}>${a.busy ? 'Moment …' : 'Speichern'}</button>
    </div>`;
  } else if (step === 'register') {
    body = html`<div class="auth-form" data-key="auth-register">
      ${tabs}
      <input id="authEmail" class="field plain" type="email" placeholder="E-Mail" aria-label="E-Mail" autocomplete="email" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="next" value="${a.email || ''}">
      <input id="authName" class="field name" placeholder="Spielername" aria-label="Spielername" maxlength="40" autocomplete="username" autocorrect="off" autocapitalize="none" spellcheck="false" enterkeyhint="next">
      <p id="authNameHint" class="name-hint ${a.nameOk ? 'ok' : ''}" aria-live="polite">${a.nameHint || ''}</p>
      <div class="auth-pw-wrap">
        <input id="authPw" class="field plain" type="${type}" placeholder="Passwort (mind. 8 Zeichen)" aria-label="Passwort" autocomplete="new-password" enterkeyhint="next">
        ${showBtn}
      </div>
      <input id="authPw2" class="field plain" type="${type}" placeholder="Passwort wiederholen" aria-label="Passwort wiederholen" autocomplete="new-password" enterkeyhint="go">
      ${err}
      <button class="btn red big" data-act="authRegister" ${busy}>${a.busy ? 'Moment …' : 'Konto anlegen'}</button>
      <p class="auth-legal"><span>Mit „Konto anlegen“ akzeptierst du die</span> <button type="button" data-act="legal" data-v="terms">Nutzungsbedingungen</button> <span>und unsere</span> <button type="button" data-act="legal" data-v="privacy">Datenschutzerklärung</button><span>.</span></p>
    </div>`;
  } else {
    body = html`<div class="auth-form" data-key="auth-login">
      ${tabs}
      <input id="authEmail" class="field plain" type="text" placeholder="E-Mail oder Name" aria-label="E-Mail oder Name" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="next" value="${a.email || ''}">
      <div class="auth-pw-wrap">
        <input id="authPw" class="field plain" type="${type}" placeholder="Passwort" aria-label="Passwort" autocomplete="current-password" enterkeyhint="go">
        ${showBtn}
      </div>
      ${err}
      <button class="btn red big" data-act="authLogin" ${busy}>${a.busy ? 'Moment …' : 'Anmelden'}</button>
      <button class="auth-sublink" data-act="authMode" data-v="forgot" type="button" ${busy}>Passwort vergessen?</button>
      <div class="auth-sep" aria-hidden="true"><span></span></div>
      <button class="auth-try" data-act="simUser" type="button" ${busy}><b>Erst mal reinschauen</b><small>Ohne Konto · Demo mit Beispielspielen</small></button>
    </div>`;
  }

  return String(html`<div class="stage auth auth-min">
    <div class="auth-top">
      <a class="auth-back" href="/" aria-label="Zurück zur Startseite"><svg width="18" height="18" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.5 3.5L6 8l4.5 4.5"/></svg></a>
    </div>
    <a class="auth-crest" href="/" aria-label="Dartvader – Zurück zur Startseite">${raw(crestLine({ size: 140 }))}</a>
    <section class="auth-card">${body}</section>
    <div class="auth-bottom">${raw(legalFoot())}</div>
  </div>`);
}

/** Startseite als eigene Seite (ganz unten im Browser-Verlauf): angemeldet nur Logo, Name und „Weiter“. */
export function landingView(name) {
  return String(html`<div class="stage auth auth-min landing">
    <div class="auth-crest">${raw(crestLine({ size: 140 }))}</div>
    <section class="auth-card"><div class="auth-form">
      <h1 class="display">Hallo ${noTr(name || '')}</h1>
      <p class="auth-lead">Schön, dass du da bist.</p>
      <button class="btn red big" data-act="landingGo">Weiter</button>
    </div></section>
  </div>`);
}
