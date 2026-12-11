/* Lazy-Loader für die schweren Kamera-CV-Module (camera, calibration, calib-refine, detector, detect-core, camsetup, camfuse):
   Werden erst per nativem import() geladen, wenn der Nutzer wirklich eine Kamera öffnet oder verbindet. */
import { link } from './camera-link.js';

let stationMod = null;
let setupMod = null;
let fuseMod = null;

const loadStation = () => (stationMod ? Promise.resolve(stationMod) : import('./ui/camstation.js').then((m) => (stationMod = m)));
const loadSetup = () => (setupMod ? Promise.resolve(setupMod) : import('./ui/camsetup.js').then((m) => (setupMod = m)));
const loadFuse = () => (fuseMod ? Promise.resolve(fuseMod) : import('./camfuse.js').then((m) => (fuseMod = m)));

/** Ohne geladenes camstation-Modul reicht der Status aus camera-link.js (null CV-Overhead beim Start). */
export function camReady() {
  if (stationMod) return stationMod.camReady();
  if (link.role === 'ctl') {
    const connected = link.status === 'connected';
    return { connected, calibrated: link.calibrated, ready: connected && link.calibrated && !link.moved };
  }
  return { connected: false, calibrated: false, ready: false };
}

export const stationMode = () => (stationMod ? stationMod.stationMode() : null);
export const openStation = (mode, hooks) => loadStation().then((m) => m.openStation(mode, hooks));
export const closeStation = (quiet) => stationMod?.closeStation(quiet);
export const stationMessage = (msg) => stationMod?.stationMessage(msg);
export const stationTakeout = () => stationMod?.stationTakeout();
export const stationLinkChanged = () => stationMod?.stationLinkChanged();
export const stationDebug = (on) => stationMod?.stationDebug(on);

export const openRemoteSetup = (opts) => loadSetup().then((m) => m.openRemoteSetup(opts));
export const setupMessage = (msg, code) => (setupMod ? setupMod.setupMessage(msg, code) : false);
export const setupOpen = () => (setupMod ? setupMod.setupOpen() : false);

export const fuseThrowsLazy = (list) => loadFuse().then((m) => m.fuseThrows(list));
