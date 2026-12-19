import { callApi, clearSession, getSession } from '../core/api.js';
import { getThemePrefs, setThemePref, stopIdleWatcher } from '../core/theme.js';
import { esc, toast } from '../core/utils.js';
import { openModal } from './Modal.js';

export function renderNavbar(publicConfig = {}) {
  const session = getSession();
  const schoolName = publicConfig.school_name || 'Portal Penilaian Akademik';
  const online = navigator.onLine;

  return `
    <header id="top-navbar" class="sticky top-0 z-30 border-b border-line bg-surface/90 backdrop-blur-md">
      <div class="max-w-[1560px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        <a href="#/" class="flex items-center gap-2.5 min-w-0">
          <span class="w-8 h-8 rounded-lg bg-accent text-white dark:text-slate-950 font-bold text-sm flex items-center justify-center shrink-0">SA</span>
          <div class="truncate">
            <div class="font-bold text-sm sm:text-base text-ink truncate">${esc(schoolName)}</div>
            <div class="text-[11px] text-muted hidden sm:block truncate">${esc(publicConfig.academic_year || 'Sistem Penilaian Akademik')}</div>
          </div>
        </a>

        <div class="flex items-center gap-2">
          <span id="net-pill" class="hidden md:inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full border border-line bg-canvas text-muted">
            <span class="w-2 h-2 rounded-full ${online ? 'bg-emerald-500' : 'bg-amber-500'}"></span>
            ${online ? 'Online' : 'Offline'}
          </span>

          <button type="button" id="btn-appearance" class="btn-base btn-outline !min-h-[38px] text-xs px-3">
            Teks &amp; Layar
          </button>

          ${session && session.user ? `
            <a href="${session.user.role === 'superadmin' ? '#/superadmin' : '#/guru'}"
               class="btn-base btn-outline !min-h-[38px] text-xs px-3 hidden sm:inline-flex">
              Panel ${session.user.role === 'superadmin' ? 'Superadmin' : 'Guru'}
            </a>
            <button type="button" id="btn-logout" class="btn-base btn-danger !min-h-[38px] text-xs px-3">
              Keluar
            </button>
          ` : `
            <a href="#/login" class="btn-base btn-primary !min-h-[38px] text-xs px-4">
              Login
            </a>
          `}
        </div>
      </div>
    </header>
  `;
}

export function bindNavbarEvents() {
  document.getElementById('btn-appearance')?.addEventListener('click', openAppearanceModal);

  document.getElementById('btn-logout')?.addEventListener('click', async () => {
    try {
      await callApi('auth.logout');
    } catch { }
    clearSession();
    stopIdleWatcher();
    toast('Anda telah keluar dari sesi.', 'info');
    window.location.hash = '#/';
  });
}

function openAppearanceModal() {
  const prefs = getThemePrefs();
  const chip = (name, val, current, label) => `
    <button type="button" data-pref="${name}" data-val="${val}"
      class="pref-chip btn-base !min-h-[38px] text-xs ${current === val ? 'btn-primary' : 'btn-outline'}">
      ${label}
    </button>
  `;

  openModal({
    title: 'Pengaturan Teks, Tema Realtime & Mode Layar',
    maxWidth: 'max-w-lg',
    bodyHtml: `
      <div class="space-y-4">
        <div>
          <p class="text-xs font-semibold uppercase tracking-wider text-muted mb-2">Mode Tema (Auto: Terang 06.00-17.59, Gelap 18.00-05.59)</p>
          <div class="grid grid-cols-3 gap-2">
            ${chip('themeMode', 'auto', prefs.themeMode, 'Auto Waktu')}
            ${chip('themeMode', 'light', prefs.themeMode, 'Terang')}
            ${chip('themeMode', 'dark', prefs.themeMode, 'Gelap')}
          </div>
        </div>

        <div>
          <p class="text-xs font-semibold uppercase tracking-wider text-muted mb-2">Ukuran Tulisan</p>
          <div class="grid grid-cols-4 gap-2">
            ${chip('fontScale', '0.9', prefs.fontScale, '90%')}
            ${chip('fontScale', '1', prefs.fontScale, '100%')}
            ${chip('fontScale', '1.15', prefs.fontScale, '115%')}
            ${chip('fontScale', '1.3', prefs.fontScale, '130%')}
          </div>
        </div>

        <div>
          <p class="text-xs font-semibold uppercase tracking-wider text-muted mb-2">Gaya Teks / Keterbacaan</p>
          <div class="grid grid-cols-3 gap-2">
            ${chip('fontFamily', 'sans', prefs.fontFamily, 'Modern Sans')}
            ${chip('fontFamily', 'serif', prefs.fontFamily, 'Serif Baca')}
            ${chip('fontFamily', 'wide', prefs.fontFamily, 'Spasi Lebar')}
          </div>
        </div>

        <div>
          <p class="text-xs font-semibold uppercase tracking-wider text-muted mb-2">Adaptasi Perangkat</p>
          <div class="grid grid-cols-3 gap-2">
            ${chip('displayMode', 'standard', prefs.displayMode, 'Standar')}
            ${chip('displayMode', 'whiteboard', prefs.displayMode, 'Whiteboard')}
            ${chip('displayMode', 'tv', prefs.displayMode, 'SmartTV')}
          </div>
          <p class="text-xs text-muted mt-1.5">Mode Whiteboard memindahkan navigasi ke bawah &amp; memperbesar tombol sentuh. Mode SmartTV memperbesar teks &amp; fokus remote.</p>
        </div>
      </div>
    `,
    onMount(el) {
      el.querySelectorAll('.pref-chip').forEach((btn) => {
        btn.addEventListener('click', () => {
          const key = btn.dataset.pref;
          const val = btn.dataset.val;
          setThemePref(key, val);
          el.querySelectorAll(`.pref-chip[data-pref="${key}"]`).forEach((b) => {
            b.classList.toggle('btn-primary', b.dataset.val === val);
            b.classList.toggle('btn-outline', b.dataset.val !== val);
          });
        });
      });
    }
  });
}