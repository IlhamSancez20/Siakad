import { cacheGet, cacheSet, enqueueOffline, getOfflineQueue, removeOfflineItem } from './idb.js';
import { toast } from './utils.js';

const GAS_URL = (import.meta.env.VITE_GAS_URL || '').trim();
const SESSION_KEY = 'siakad_session_v1';

export function getSession() {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setSession(sessionObj) {
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(sessionObj));
}

export function clearSession() {
  sessionStorage.removeItem(SESSION_KEY);
}

export function isLoggedIn() {
  const s = getSession();
  return Boolean(s && s.token && s.user);
}

export async function callApi(action, payload = {}, opts = {}) {
  const { cacheKey = null, allowOfflineQueue = false } = opts;

  if (!GAS_URL) {
    throw new Error('VITE_GAS_URL belum dikonfigurasi pada file .env atau GitHub Secrets.');
  }

  const session = getSession();
  const token = session ? session.token : '';

  if (!navigator.onLine) {
    if (allowOfflineQueue) {
      await enqueueOffline({
        id: 'Q-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7),
        action,
        payload,
        createdAt: Date.now()
      });
      toast('Offline: Data disimpan di perangkat & akan disinkronkan saat online.', 'warning');
      return { queued: true };
    }
    if (cacheKey) {
      const cached = await cacheGet(cacheKey);
      if (cached) {
        toast('Mode Offline: Menampilkan data terakhir yang tersimpan.', 'warning');
        return cached;
      }
    }
    throw new Error('Tidak ada koneksi internet dan belum ada data cache untuk halaman ini.');
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 30000);

  try {
    const res = await fetch(GAS_URL, {
      method: 'POST',
      redirect: 'follow',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' }, 
      body: JSON.stringify({ action, token, payload }),
      signal: controller.signal
    });

    if (!res.ok) throw new Error(`Gagal menghubungi server (HTTP ${res.status}).`);
    const json = await res.json();

    if (!json.ok) {
      const errMsg = String(json.error || 'Terjadi kesalahan server.');
      if (errMsg.startsWith('AUTH_EXPIRED') || errMsg.startsWith('AUTH_INVALID') || errMsg.startsWith('AUTH_REQUIRED')) {
        clearSession();
        window.location.hash = '#/login?expired=1';
      }
      throw new Error(errMsg.replace(/^[A-Z_]+:\s*/, ''));
    }

    if (cacheKey) await cacheSet(cacheKey, json.data);
    return json.data;
  } catch (err) {
    if (err.name === 'AbortError') {
      throw new Error('Waktu tunggu server habis (timeout). Periksa koneksi lalu coba lagi.');
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

export async function syncOfflineQueue() {
  if (!navigator.onLine || !isLoggedIn()) return 0;
  const jobs = await getOfflineQueue();
  if (!jobs.length) return 0;

  let synced = 0;
  for (const job of jobs) {
    try {
      await callApi(job.action, job.payload);
      await removeOfflineItem(job.id);
      synced++;
    } catch (err) {
      toast(`Sinkronisasi tertunda (${job.action}): ${err.message}`, 'warning');
      break;
    }
  }
  if (synced > 0) {
    toast(`${synced} data nilai offline berhasil disinkronkan ke Google Sheets.`, 'success');
  }
  return synced;
}