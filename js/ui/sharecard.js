/* Statistiken teilen: die wichtigsten Kennzahlen als Bild (1080 × 1350, Hochformat für Instagram/WhatsApp) im DartVader-Look.
   Teilen über das System-Teilen-Menü (Datei), sonst Download des PNG. Reine Darstellung auf <canvas>, keine Fremdbibliothek. */
const STAR = 'M12 1C12.48 9.28 14.72 11.52 23 12C14.72 12.48 12.48 14.72 12 23C11.52 14.72 9.28 12.48 1 12C9.28 11.52 11.52 9.28 12 1Z';
const fmt = (v, d = 1) => (v === null || v === undefined || !Number.isFinite(v) ? '–' : v.toFixed(d).replace('.', ','));
const pct = (r) => (r === null || r === undefined ? '–' : `${String(Math.round(r * 1000) / 10).replace('.', ',')} %`);

/** Zeichnet die Karte und gibt einen PNG-Blob zurück. st = fullStats(...), name = Spielername */
export async function statsImage(st, name, en = false) {
  const W = 1080, H = 1350, c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');
  try { await Promise.all(["800 120px 'League Gothic'", "500 60px 'Playfair Display'", "700 40px 'Cinzel'"].map((f) => document.fonts.load(f))); } catch (e) { /* Systemschrift */ }
  const SYS = "-apple-system, BlinkMacSystemFont, 'Helvetica Neue', Arial, sans-serif";
  // Hintergrund: Obsidian mit weichem Licht oben
  g.fillStyle = '#08080a'; g.fillRect(0, 0, W, H);
  const glow = g.createRadialGradient(W / 2, 120, 40, W / 2, 120, 900);
  glow.addColorStop(0, 'rgba(179,36,63,.28)'); glow.addColorStop(1, 'rgba(179,36,63,0)');
  g.fillStyle = glow; g.fillRect(0, 0, W, H);
  // Kopf: Stern + DARTVADER, darunter der Name
  g.save(); g.translate(W / 2 - 15, 70); g.scale(30 / 24, 30 / 24); g.fillStyle = '#f5f5f7'; g.fill(new Path2D(STAR)); g.restore();
  g.textAlign = 'center'; g.fillStyle = '#c9ced5'; g.font = `600 26px ${SYS}`;
  g.fillText('D A R T V A D E R', W / 2, 150);
  g.fillStyle = '#f5f5f7'; g.font = "500 64px 'Playfair Display', Georgia, serif";
  g.fillText(name || '', W / 2, 250);
  // Hauptzahl: Average
  g.fillStyle = '#9da3ab'; g.font = `600 28px ${SYS}`; g.fillText(en ? '3-DART AVERAGE' : 'AVERAGE', W / 2, 360);
  g.fillStyle = '#ffffff'; g.font = "400 260px 'League Gothic', Impact, sans-serif";
  g.fillText(fmt(st.avg, 2), W / 2, 600);
  // Spiegelung unter der Zahl
  g.save(); g.translate(0, 1220); g.scale(1, -1); g.globalAlpha = 0.08; g.filter = 'blur(6px)'; g.fillText(fmt(st.avg, 2), W / 2, 600); g.restore();
  // Raster 2 × 3 mit Haarlinien
  const cells = [
    [en ? 'Checkout %' : 'Doppelquote', pct(st.doubles?.rate)], [en ? 'Highest checkout' : 'Höchstes Checkout', st.highestCo ?? '–'],
    ['First 9', fmt(st.f9, 2)], ['180', String(st.counts?.t180 ?? 0)],
    [en ? 'Best leg' : 'Bestes Leg', st.bestLeg ? `${st.bestLeg} ${en ? 'darts' : 'Darts'}` : '–'], [en ? 'Matches' : 'Spiele', String(st.matches ?? 0)],
  ];
  const x0 = 90, y0 = 720, cw = (W - 2 * x0) / 2, ch = 160;
  g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = 2;
  g.beginPath(); g.roundRect ? g.roundRect(x0, y0, W - 2 * x0, ch * 3, 28) : g.rect(x0, y0, W - 2 * x0, ch * 3); g.stroke();
  g.beginPath(); g.moveTo(x0 + cw, y0); g.lineTo(x0 + cw, y0 + ch * 3); g.moveTo(x0, y0 + ch); g.lineTo(W - x0, y0 + ch); g.moveTo(x0, y0 + 2 * ch); g.lineTo(W - x0, y0 + 2 * ch); g.stroke();
  g.textAlign = 'left';
  cells.forEach(([k, v], i) => {
    const x = x0 + (i % 2) * cw + 36, y = y0 + Math.floor(i / 2) * ch;
    g.fillStyle = '#9da3ab'; g.font = `600 24px ${SYS}`; g.fillText(String(k).toUpperCase(), x, y + 52);
    g.fillStyle = '#f5f5f7'; g.font = "400 76px 'League Gothic', Impact, sans-serif"; g.fillText(String(v), x, y + 128);
  });
  // Fuß
  g.textAlign = 'center'; g.fillStyle = '#6f757e'; g.font = `500 26px ${SYS}`;
  g.fillText('dartvader.pro', W / 2, H - 60);
  return new Promise((res) => c.toBlob((b) => res(b), 'image/png'));
}

/** Bild erzeugen und teilen (Teilen-Menü mit Datei), sonst herunterladen. Gibt 'shared' | 'downloaded' | 'cancel' zurück. */
export async function shareStats(st, name, en = false) {
  const blob = await statsImage(st, name, en);
  if (!blob) throw new Error('Bild konnte nicht erzeugt werden');
  const file = new File([blob], 'dartvader-statistik.png', { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: 'DartVader', text: en ? 'My darts stats · dartvader.pro' : 'Meine Darts-Statistik · dartvader.pro' }); return 'shared'; }
    catch (e) { if (e?.name === 'AbortError') return 'cancel'; }
  }
  const url = URL.createObjectURL(blob), a = document.createElement('a');
  a.href = url; a.download = 'dartvader-statistik.png'; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  return 'downloaded';
}
