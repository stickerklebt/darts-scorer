import assert from 'node:assert/strict';
import { html, raw, noTr } from '../js/ui/html.js';
import { translate, t } from '../js/i18n.js';

test('html-Template: Auto-Escaping gegen XSS, raw(), Arrays und Verschachtelung', () => {
  const evil = '<img src=x onerror="alert(1)">';
  const rendered = String(html`<p>Hallo ${evil}</p>`);
  assert.equal(rendered, '<p>Hallo &lt;img src=x onerror=&quot;alert(1)&quot;&gt;</p>');

  const nested = html`<ul>${['A', '<B>'].map((x) => html`<li>${x}</li>`)}</ul>`;
  assert.equal(String(nested), '<ul><li>A</li><li>&lt;B&gt;</li></ul>');

  const withRaw = html`<div>${false}${null}${undefined}${raw('<b>OK</b>')}</div>`;
  assert.equal(String(withRaw), '<div><b>OK</b></div>');
});

test('i18n: translate="no" schützt Spielernamen vor versehentlicher Übersetzung', () => {
  // „Start“, „Ziel“, „Tor“, „Fertig“ stehen im DICT – als Spielername in noTr() dürfen sie NICHT übersetzt werden
  const markup = String(html`<div><h2>Partyspiele</h2><p>Gegner: ${noTr('Tor')}</p><span translate="no" title="Fertig"><b>Ziel</b></span></div>`);
  const en = translate(markup, 'en');
  assert.match(en, /<h2>Party games<\/h2>/);
  assert.match(en, /<span translate="no">Tor<\/span>/);
  assert.match(en, /<span translate="no" title="Fertig"><b>Ziel<\/b><\/span>/);
  assert.equal(t('Partyspiele', 'en'), 'Party games');
  assert.equal(t('Partyspiele', 'de'), 'Partyspiele');
});
