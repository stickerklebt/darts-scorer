/* Diff-basiertes DOM-Rendering ohne Framework: gleicht nur geänderte Texte/Attribute/Kinder ab,
   sodass Elemente stehen bleiben und laufende Animationen nicht neu starten. */

export function morph(parent, html) {
  const t = document.createElement('template');
  t.innerHTML = html;
  patchChildren(parent, t.content);
}

export function patchChildren(a, b) {
  const an = [...a.childNodes], bn = [...b.childNodes];
  for (let i = 0; i < bn.length; i++) {
    if (i < an.length) patchNode(an[i], bn[i]);
    else a.appendChild(bn[i]);
  }
  for (let i = an.length - 1; i >= bn.length; i--) an[i].remove();
}

export function patchNode(x, y) {
  if (
    x.nodeType !== y.nodeType ||
    x.nodeName !== y.nodeName ||
    (x.nodeType === 1 && (x.namespaceURI !== y.namespaceURI || x.getAttribute('data-key') !== y.getAttribute('data-key')))
  ) {
    x.replaceWith(y);
    return;
  }
  if (x.nodeType !== 1) {
    if (x.nodeValue !== y.nodeValue) x.nodeValue = y.nodeValue;
    return;
  }
  // Vom Nutzer eingeblendete Zahlen (reveal.js) überleben ein Neuzeichnen
  if (x.classList.contains('rv-on') && (y.classList.contains('has-tg') || y.classList.contains('has-rv'))) y.classList.add('rv-on');
  if (x.classList.contains('end') && (y.classList.contains('dbl-scroll') || y.classList.contains('fl-scroll'))) y.classList.add('end');
  if (x.dataset?.crop && x.dataset.crop === y.getAttribute('data-crop')) y.setAttribute('viewBox', x.getAttribute('viewBox'));
  // data-live: Attribute setzt JS laufend selbst (Licht der 501, Klassen der Kachel) – beim Neuzeichnen nicht zurücksetzen
  // Nur wenn auch das neue Element data-live trägt: sonst übernähme z. B. der Spielende-Kasten Klassen und data-act der 501-Kachel
  if (x.hasAttribute('data-live') && y.hasAttribute('data-live')) { patchChildren(x, y); return; }
  for (const at of [...x.attributes]) if (!y.hasAttribute(at.name)) x.removeAttribute(at.name);
  for (const at of [...y.attributes]) if (x.getAttribute(at.name) !== at.value) x.setAttribute(at.name, at.value);
  if (x.tagName === 'INPUT' && y.hasAttribute('value') && x !== document.activeElement) x.value = y.getAttribute('value');
  patchChildren(x, y);
}
