/* Grafiken im Titan der 501 (gleicher Verlauf, gebürstete Struktur, Kanten, Glanzlicht wie metal501.js):
   Cricket-Zeichen, Turnierbaum, Mikrofon. Genutzt auf der Startseite (site/site.js), auf Play (Kästen Partyspiele/Turniere)
   und in der Turnier-Auswahl. Jede Grafik hat eigene ids (Parameter id) – nie #mtlF/#mtlLight, die steuert das Licht der 501. */
import { METAL_STOPS } from './metal501.js';

export const STAR_D = 'M100 8 C103 70 130 97 192 100 C130 103 103 130 100 192 C97 130 70 103 8 100 C70 97 97 70 100 8Z';

/** Titan wie die 501 (metal501.js): derselbe Verlauf, gebürstete Struktur, helle Kante oben, dunkle unten, Glanzlicht.
    Eigene ids je Grafik (nie #mtlF/#mtlLight – die steuert das Licht der 501). k skaliert Kanten/Glanz auf die Strichstärke,
    (y0, y1) = Höhe, über die der Verlauf läuft, (lx, ly, lz) = festes Licht oben in der Mitte wie bei der 501. */
export function titanDefs(id, { k = 1, y0, y1, lx, ly, lz }) {
  return `<linearGradient id="${id}G" gradientUnits="userSpaceOnUse" x1="0" y1="${y0}" x2="${((y1 - y0) * 0.2).toFixed(1)}" y2="${y1}">${METAL_STOPS}</linearGradient>
  <filter id="${id}F" x="-10%" y="-10%" width="120%" height="120%" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency="0.002 0.9" numOctaves="2" seed="7" result="n"/>
    <feColorMatrix in="n" type="matrix" values="1 0 0 0 0  1 0 0 0 0  1 0 0 0 0  0 0 0 0 1" result="ng"/>
    <feComposite in="ng" in2="SourceGraphic" operator="arithmetic" k1="0.55" k2="0" k3="0.78" k4="-0.03" result="br"/>
    <feComposite in="br" in2="SourceAlpha" operator="in" result="brushed"/>
    <feOffset in="SourceAlpha" dy="${(-2.4 * k).toFixed(2)}" result="up"/><feComposite in="SourceAlpha" in2="up" operator="out" result="botE"/>
    <feFlood flood-color="#160a0d" flood-opacity=".8"/><feComposite in2="botE" operator="in" result="dark"/>
    <feOffset in="SourceAlpha" dy="${(1.6 * k).toFixed(2)}" result="dn"/><feComposite in="SourceAlpha" in2="dn" operator="out" result="topE"/>
    <feFlood flood-color="#ffffff" flood-opacity=".9"/><feComposite in2="topE" operator="in" result="lite"/>
    <feGaussianBlur in="SourceAlpha" stdDeviation="${(2 * k).toFixed(2)}" result="bl"/>
    <feSpecularLighting in="bl" surfaceScale="4.5" specularConstant="1.15" specularExponent="24" lighting-color="#ffffff" result="spec">
      <fePointLight x="${lx}" y="${ly}" z="${lz}"/></feSpecularLighting>
    <feComposite in="spec" in2="SourceAlpha" operator="in" result="specIn"/>
    <feMerge result="base"><feMergeNode in="brushed"/><feMergeNode in="dark"/><feMergeNode in="lite"/></feMerge>
    <feComposite in="specIn" in2="base" operator="arithmetic" k2=".85" k3="1"/>
  </filter>`;
}
const ti = (id) => `fill="url(#${id}G)" filter="url(#${id}F)"`;
const tiStroke = (id) => `stroke="url(#${id}G)" filter="url(#${id}F)"`;

/** Cricket-Zeichen (X mit Kreis) in Titan wie die 501 */
export function cricketArt(id = 'tiCr') {
  return `<svg viewBox="0 0 240 240" aria-hidden="true"><defs>${titanDefs(id, { k: 1.1, y0: 30, y1: 210, lx: 120, ly: -30, lz: 90 })}</defs>
    <g ${tiStroke(id)} fill="none" stroke-width="24" stroke-linecap="butt"><path d="M52 40L188 200M188 40L52 200"/></g>
    <circle cx="120" cy="120" r="44" fill="none" stroke="#050505" stroke-width="32"/>
    <g ${tiStroke(id)} fill="none" stroke-width="20"><circle cx="120" cy="120" r="44"/></g></svg>`;
}

/** Symmetrischer Turnierbaum in Titan wie die 501, Sieger = Stern */
export function bracketArt(id = 'tiBr') {
  const ys = [52, 100, 140, 188];
  const side = (m) => {
    const X = (x) => (m === 1 ? x : 240 - x);
    let d = '';
    ys.forEach((y, i) => {
      if (i % 2 === 0) {
        const y2 = ys[i + 1];
        const ym = (y + y2) / 2;
        d += `M${X(14)} ${y}H${X(40)}Q${X(52)} ${y} ${X(52)} ${y + 12}V${y2 - 12}Q${X(52)} ${y2} ${X(40)} ${y2}H${X(14)}M${X(52)} ${ym}H${X(72)}`;
      }
    });
    d += `M${X(72)} 76V164M${X(72)} 120H${X(92)}`;
    return d;
  };
  return `<svg viewBox="0 0 240 240" aria-hidden="true"><defs>${titanDefs(id, { k: 0.55, y0: 40, y1: 200, lx: 120, ly: -30, lz: 90 })}</defs>
    <g ${ti(id)}>
      <path d="${side(1)}${side(-1)}" fill="none" stroke="url(#${id}G)" stroke-width="10" stroke-linejoin="round" stroke-linecap="round"/>
      ${ys.map((y) => `<circle cx="14" cy="${y}" r="9"/><circle cx="226" cy="${y}" r="9"/>`).join('')}
      <path d="${STAR_D}" transform="translate(120 120) scale(.2) translate(-100 -100)"/>
    </g></svg>`;
}

/** Mikrofon in Titan wie die 501 – ohne Kasten, nur das Mikro selbst */
export function micArt(id = 'tiMic') {
  const slots = [];
  for (let y = 24; y <= 62; y += 9) slots.push(y);
  for (let y = 92; y <= 122; y += 9) slots.push(y);
  return `<svg viewBox="0 0 160 240" aria-hidden="true"><defs>${titanDefs(id, { k: 0.8, y0: 8, y1: 222, lx: 80, ly: -30, lz: 80 })}
      <clipPath id="${id}C"><rect x="46" y="12" width="68" height="122" rx="34"/></clipPath></defs>
    <path d="M24 98 V112 a56 56 0 0 0 112 0 V98" fill="none" stroke-width="11" stroke-linecap="round" ${tiStroke(id)}/>
    <path d="M80 170 V208 M48 214 H112" fill="none" stroke-width="12" stroke-linecap="round" ${tiStroke(id)}/>
    <rect x="44" y="10" width="72" height="126" rx="36" ${ti(id)}/>
    <g clip-path="url(#${id}C)">
      ${slots.map((y) => `<path d="M44 ${y}H116" stroke="#121317" stroke-opacity=".78" stroke-width="3"/><path d="M44 ${y + 2.4}H116" stroke="#ffffff" stroke-opacity=".35" stroke-width="1"/>`).join('')}
    </g>
    <rect x="40" y="70" width="80" height="14" rx="4" ${ti(id)}/></svg>`;
}

/** Zielscheibe (Ringe + Bull + Fadenkreuz) in Titan wie die 501 – Symbol für Training */
export function targetArt(id = 'tiTg') {
  return `<svg viewBox="0 0 240 240" aria-hidden="true"><defs>${titanDefs(id, { k: 0.7, y0: 20, y1: 220, lx: 120, ly: -30, lz: 90 })}</defs>
    <g ${tiStroke(id)} fill="none" stroke-width="13"><circle cx="120" cy="120" r="92"/><circle cx="120" cy="120" r="54"/></g>
    <g ${tiStroke(id)} fill="none" stroke-width="9" stroke-linecap="round"><path d="M120 6V44M120 196V234M6 120H44M196 120H234"/></g>
    <circle cx="120" cy="120" r="19" ${ti(id)}/></svg>`;
}

/** Person ohne Profilbild (Kopf + Schultern im Kreis, wie ein Standard-Avatar) in Titan wie die 501 */
export function personArt(id = 'tiPs') {
  return `<svg viewBox="0 0 64 64" aria-hidden="true"><defs>${titanDefs(id, { k: 0.35, y0: 4, y1: 60, lx: 32, ly: -10, lz: 40 })}
      <clipPath id="${id}C"><circle cx="32" cy="32" r="27.5"/></clipPath></defs>
    <circle cx="32" cy="32" r="28.5" fill="#0b0b0c"/>
    <g clip-path="url(#${id}C)" ${ti(id)}><circle cx="32" cy="25.5" r="12"/><path d="M7 64 C7 47 18 41 32 41 C46 41 57 47 57 64 Z"/></g>
    <circle cx="32" cy="32" r="29.5" fill="none" stroke-width="2.6" ${tiStroke(id)}/></svg>`;
}

/** Heatmap-Scheibe wie ein Instrument (Startseite und Statistik): Titan-Rahmen, Doppel/Bull als Metall, Zahlenring gebürstet,
    Innenfelder fast schwarz, Zahlen entlang des Rings geprägt. Nimmt das SVG von heatBoard (board.js) und ergänzt es. */
export function metalBoard(svg) {
  const DARKER = { '#151515': '#010101', '#1c1c1c': '#030303', '#222222': '#040404', '#282828': '#060606', '#0c0c0c': '#000000' };
  svg = svg.replace(/fill="(#151515|#1c1c1c|#222222|#282828|#0c0c0c)"/g, (m, c) => `fill="${DARKER[c]}"`);
  const E = 136, D = 114;
  const defs = `<defs>${titanDefs('hbT', { k: 0.6, y0: -E, y1: E, lx: -40, ly: -260, lz: 160 })}
    <radialGradient id="hbV" r=".5" cx=".5" cy=".5"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset=".86" stop-color="#000" stop-opacity=".25"/><stop offset="1" stop-color="#000" stop-opacity=".5"/></radialGradient>
    <linearGradient id="hbR" gradientUnits="userSpaceOnUse" x1="-${E}" y1="-${E}" x2="${E}" y2="${E}"><stop offset="0" stop-color="#3a3d43"/><stop offset=".18" stop-color="#121316"/><stop offset=".34" stop-color="#2c2f35"/><stop offset=".5" stop-color="#0b0c0e"/><stop offset=".66" stop-color="#26292e"/><stop offset=".82" stop-color="#0e0f11"/><stop offset="1" stop-color="#303339"/></linearGradient>
    <linearGradient id="hbN" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".45" stop-color="#e3e6ea"/><stop offset=".55" stop-color="#9aa0a8"/><stop offset="1" stop-color="#dfe2e6"/></linearGradient>
    <linearGradient id="hbW" gradientUnits="userSpaceOnUse" x1="-${D}" y1="-${D}" x2="${D}" y2="${D}"><stop offset="0" stop-color="#ffffff"/><stop offset=".45" stop-color="#8d939b"/><stop offset=".7" stop-color="#e9ecf0"/><stop offset="1" stop-color="#5c6068"/></linearGradient>
    <linearGradient id="hbM" gradientUnits="userSpaceOnUse" x1="-${D}" y1="-${D}" x2="${D}" y2="${D}"><stop offset="0" stop-color="#fff" stop-opacity=".85"/><stop offset=".16" stop-color="#000" stop-opacity=".7"/><stop offset=".3" stop-color="#fff" stop-opacity=".55"/><stop offset=".44" stop-color="#000" stop-opacity=".8"/><stop offset=".55" stop-color="#fff" stop-opacity=".35"/><stop offset=".7" stop-color="#000" stop-opacity=".75"/><stop offset=".84" stop-color="#fff" stop-opacity=".5"/><stop offset="1" stop-color="#000" stop-opacity=".8"/></linearGradient></defs>`;
  // Doppel + Bull wie eloxiertes Metall: Licht/Schatten-Bänder und feine Drehrillen, per overlay über die Farbe gelegt
  const ringR = (D + 98) / 2, grooves = [], bullGrooves = [];
  for (let r = 98.8, k = 0; r < D; r += 1.1, k++) grooves.push(`<circle r="${r.toFixed(1)}" stroke="${k % 2 ? '#000' : '#fff'}" stroke-opacity="${k % 2 ? '.35' : '.22'}" stroke-width=".5"/>`);
  for (let r = 1.6, k = 0; r < 11.4; r += 1.1, k++) bullGrooves.push(`<circle r="${r.toFixed(1)}" stroke="${k % 2 ? '#000' : '#fff'}" stroke-opacity="${k % 2 ? '.35' : '.22'}" stroke-width=".5"/>`);
  const metal = `<g class="hmetal" pointer-events="none">
    <circle r="${ringR}" fill="none" stroke-width="${D - 98}" stroke="url(#hbM)" style="mix-blend-mode:soft-light"/>
    <circle r="${ringR}" fill="none" stroke-width="${D - 98}" stroke="url(#hbM)" style="mix-blend-mode:overlay" opacity=".7"/>
    <g fill="none" style="mix-blend-mode:overlay">${grooves.join('')}</g>
    <circle r="98.6" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width=".6"/><circle r="${D - .6}" fill="none" stroke="#000" stroke-opacity=".55" stroke-width=".8"/>
    <circle r="12" fill="url(#hbM)" style="mix-blend-mode:soft-light"/>
    <circle r="12" fill="url(#hbM)" style="mix-blend-mode:overlay" opacity=".7"/>
    <g fill="none" style="mix-blend-mode:overlay">${bullGrooves.join('')}</g>
    <circle r="11.6" fill="none" stroke="#000" stroke-opacity=".55" stroke-width=".7"/></g>`;
  const bezel = `<circle r="${E - 2.5}" fill="none" stroke-width="5" stroke="url(#hbTG)" filter="url(#hbTF)"/>
    <circle r="${D + .4}" fill="none" stroke-width=".8" stroke="url(#hbW)" stroke-opacity=".7"/>`; // äußerer Draht wie die anderen – kein zweiter Rahmen
  // Zahlenring: dasselbe Schwarz wie die Scheibe (ein Stück wie bei einer echten Scheibe), nur feine Drehrillen
  const ringGrooves = [];
  for (let r = D + 3.6, k = 0; r < E - 6; r += 0.9, k++) ringGrooves.push(`<circle r="${r.toFixed(1)}" stroke="${k % 2 ? '#000' : '#fff'}" stroke-opacity="${k % 2 ? '.4' : '.03'}" stroke-width=".45"/>`);
  const numRing = `<g pointer-events="none"><circle r="${(E - 6 + D) / 2}" fill="none" stroke-width="${E - 6 - D}" stroke="#030303"/>
    <g fill="none">${ringGrooves.join('')}</g></g>`;
  const glass = `<g class="hglass" pointer-events="none"><circle r="${D}" fill="url(#hbV)"/></g>`;
  // Zahlen: entlang des Rings ausgerichtet (oben Kopf nach außen, unten lesbar gedreht), geprägt in Titan mit dunkler Kante
  const fixNums = (str) => str.replace(/<text x="([-\d.]+)" y="([-\d.]+)" class="hn"([^>]*)>(\d+)<\/text>/g, (m, x, y, rest, n) => {
    const a = (Math.atan2(+y, +x) * 180) / Math.PI;
    const rot = (+y > 0.5 ? a - 90 : a + 90).toFixed(1);
    // Drehung an einer Gruppe: die Einfall-Animation der Statistik setzt transform am <text> selbst
    return `<g transform="rotate(${rot} ${x} ${y})"><text x="${x}" y="${(+y + 0.7).toFixed(2)}" class="hn hn-sh"${rest}>${n}</text><text x="${x}" y="${y}" class="hn hn-m" fill="url(#hbN)"${rest}>${n}</text></g>`;
  });
  return fixNums(svg.replace(/(<svg class="heatboard"[^>]*>)/, `$1${defs}`)
    .replace('<g filter="url(#hGlow)">', `${metal}${numRing}${bezel}${glass}<g filter="url(#hGlow)">`) // Metall + Rahmen unter Bestwert-Leuchten und Zahlen
    .replace('<g class="hwire">', '<g class="hwire" stroke="url(#hbW)">'));
}
