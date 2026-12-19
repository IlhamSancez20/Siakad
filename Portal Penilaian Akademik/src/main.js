import './styles/main.css';
import { callApi, getSession, syncOfflineQueue } from './core/api.js';
import { initThemeEngine, startIdleWatcher } from './core/theme.js';
import { bindNavbarEvents, renderNavbar } from './components/Navbar.js';
import { renderGuestView } from './views/GuestView.js';
import { renderLoginView } from './views/LoginView.js';
import { renderGuruView } from './views/GuruView.js';
import { renderSuperadminView } from './views/SuperadminView.js';
import { initPasswordToggles, toast, withViewTransition } from './core/utils.js';

let publicConfig = {};

async function loadPublicConfig() {
  try {
    publicConfig = await callApi('public.config', {}, { cacheKey: 'public_config' });
    if (publicConfig.school_name) {
      document.title = `${publicConfig.school_name} — Penilaian Akademik`;
    }
  } catch {
    publicConfig = {};
  }
}

function renderRoute() {
  const hash = (window.location.hash || '#/').split('?')[0];
  const app = document.getElementById('app');

  const draw = () => {
    app.innerHTML = `
      ${renderNavbar(publicConfig)}
      <main id="page-slot" class="flex-1 flex flex-col"></main>
    `;
    bindNavbarEvents();

    const slot = document.getElementById('page-slot');
    if (hash === '#/login') {
      renderLoginView(slot);
    } else if (hash.startsWith('#/guru')) {
      renderGuruView(slot);
    } else if (hash.startsWith('#/superadmin')) {
      renderSuperadminView(slot);
    } else {
      renderGuestView(slot, publicConfig);
    }
  };

  withViewTransition(draw);
}

function registerServiceWorker() {
  if ('serviceWorker' in navigator && import.meta.env.PROD) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
}

window.addEventListener('hashchange', renderRoute);

window.addEventListener('online', () => {
  toast('Koneksi internet kembali aktif.', 'success');
  syncOfflineQueue();
  renderRoute();
});

window.addEventListener('offline', () => {
  toast('Anda berada dalam Mode Offline. Data lokal tetap dapat diakses.', 'warning');
  renderRoute();
});

(async function bootstrap() {
  initThemeEngine();
  initPasswordToggles();
  registerServiceWorker();
  if (getSession()) startIdleWatcher();
  await loadPublicConfig();
  renderRoute();
  syncOfflineQueue();
})();