import { esc } from '../core/utils.js';

export function openModal({ title, bodyHtml, maxWidth = 'max-w-xl', onMount = null }) {
  const root = document.getElementById('modal-root');
  if (!root) return;

  root.innerHTML = `
    <div id="active-modal-backdrop" class="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-[2px] p-4 overflow-y-auto">
      <div class="card-shell w-full ${maxWidth} max-h-[90vh] flex flex-col overflow-hidden animate-enter shadow-2xl" role="dialog" aria-modal="true">
        <div class="flex items-center justify-between gap-3 px-5 py-4 border-b border-line">
          <h2 class="text-base font-bold text-ink">${esc(title)}</h2>
          <button type="button" id="modal-close-btn" class="btn-outline !min-h-[34px] !px-2.5 text-xs" aria-label="Tutup">Tutup</button>
        </div>
        <div id="modal-body-slot" class="p-5 overflow-y-auto space-y-4">
          ${bodyHtml}
        </div>
      </div>
    </div>
  `;

  const closeHandler = () => closeModal();
  document.getElementById('modal-close-btn')?.addEventListener('click', closeHandler);
  document.getElementById('active-modal-backdrop')?.addEventListener('click', (e) => {
    if (e.target.id === 'active-modal-backdrop') closeHandler();
  });

  if (typeof onMount === 'function') {
    onMount(document.getElementById('modal-body-slot'), closeHandler);
  }
}

export function closeModal() {
  const root = document.getElementById('modal-root');
  if (root) root.innerHTML = '';
}

export function openPurgeModal({ labelModul, expectedPhrase, onConfirm }) {
  openModal({
    title: `Konfirmasi Hapus Semua (${labelModul})`,
    maxWidth: 'max-w-md',
    bodyHtml: `
      <div class="rounded-xl border border-red-500/30 bg-red-500/10 p-3.5 text-sm text-red-700 dark:text-red-300">
        Tindakan ini akan mengosongkan seluruh data <strong>${esc(labelModul)}</strong>.
        Sistem akan otomatis membuat <strong>Backup Google Drive</strong> sebelum menghapus.
      </div>
      <div>
        <label class="block text-xs font-medium text-muted mb-1.5">
          Ketik persis kalimat berikut untuk melanjutkan: <code class="font-mono font-bold text-ink">${esc(expectedPhrase)}</code>
        </label>
        <input id="purge-confirm-input" class="input-base font-mono" autocomplete="off" placeholder="${esc(expectedPhrase)}" />
      </div>
      <div class="flex justify-end gap-2 pt-2">
        <button type="button" id="purge-cancel" class="btn-base btn-outline">Batal</button>
        <button type="button" id="purge-submit" class="btn-base btn-danger" disabled>Hapus Semua &amp; Backup</button>
      </div>
    `,
    onMount(el, close) {
      const inp = el.querySelector('#purge-confirm-input');
      const btn = el.querySelector('#purge-submit');
      el.querySelector('#purge-cancel').addEventListener('click', close);
      inp.addEventListener('input', () => {
        btn.disabled = inp.value.trim() !== expectedPhrase;
      });
      btn.addEventListener('click', async () => {
        btn.disabled = true;
        btn.textContent = 'Memproses backup & hapus...';
        try {
          await onConfirm(inp.value.trim());
          close();
        } catch {
          btn.disabled = false;
          btn.textContent = 'Hapus Semua & Backup';
        }
      });
    }
  });
}