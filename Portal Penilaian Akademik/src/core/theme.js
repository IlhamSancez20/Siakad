import { clearSession, getSession } from './api.js';
import { toast } from './utils.js';

let clockInterval = null;
let idleTimer = null;
let idleBound = false;

export function getThemePrefs() {
  return {
    themeMode: localStorage.getItem('siakad_theme_mode') || 'auto',
    fontScale: localStorage.getItem('siakad_font_scale') || '1', 
    fontFamily: localStorage.getItem('siakad_font_family') || 'sans', 
    displayMode: localStorage.getItem('siakad_display_mode') || 'standard' 
  };
}

export function applyThemeNow() {
  const prefs = getThemePrefs();
  const hour = new Date().getHours();
  const resolved = prefs.themeMode === 'auto' ? (hour >= 6 && hour < 18 ? 'light' : 'dark') : prefs.themeMode;
  const html = document.documentElement;
  html.dataset.theme = resolved;
  html.dataset.display = prefs.displayMode;
  html.style.setProperty('--font-scale', prefs.fontScale);
  html.style.setProperty(
    '--font-ui',
    prefs.fontFamily === 'serif' ? '"Newsreader", Georgia, serif' : '"Inter", system-ui, sans-serif'
  );
  html.style.setProperty('--letter-space', prefs.fontFamily === 'wide' ? '0.03em' : '0em');
  return resolved;
}

export function setThemePref(key, value) {
  const map = {
    themeMode: 'siakad_theme_mode',
    fontScale: 'siakad_font_scale',
    fontFamily: 'siakad_font_family',
    displayMode: 'siakad_display_mode'
  };
  if (map[key]) localStorage.setItem(map[key], String(value));
  return applyThemeNow();
}

export function initThemeEngine() {
  applyThemeNow();
  if (clockInterval) clearInterval(clockInterval);
  clockInterval = setInterval(() => {
    if (getThemePrefs().themeMode === 'auto') applyThemeNow();
  }, 60000);
}

function resetIdleTimer() {
  if (idleTimer) clearTimeout(idleTimer);
  const session = getSession();
  if (!session || !session.user) return;
  const minutes = session.user.role === 'superadmin' ? 15 : 30;
  idleTimer = setTimeout(() => {
    clearSession();
    toast('Sesi berakhir otomatis karena tidak ada aktivitas.', 'warning');
    window.location.hash = '#/login?expired=1';
  }, minutes * 60 * 1000);
}

export function startIdleWatcher() {
  resetIdleTimer();
  if (idleBound) return;
  ['click', 'keydown', 'touchstart', 'scroll'].forEach((ev) => {
    window.addEventListener(ev, resetIdleTimer, { passive: true });
  });
  idleBound = true;
}

export function stopIdleWatcher() {
  if (idleTimer) clearTimeout(idleTimer);
}