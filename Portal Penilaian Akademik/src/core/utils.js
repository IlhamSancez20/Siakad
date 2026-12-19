export function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function getClientId() {
  let id = localStorage.getItem('siakad_client_id');
  if (!id) {
    id = (crypto.randomUUID ? crypto.randomUUID() : 'cid-' + Date.now() + '-' + Math.random().toString(36).slice(2));
    localStorage.setItem('siakad_client_id', id);
  }
  return id;
}

export function toast(message, type = 'info') {
  const root = document.getElementById('toast-root');
  if (!root) return;
  const styles = {
    success: 'border-emerald-500/40 bg-surface text-ink',
    error: 'border-red-500/40 bg-surface text-red-600 dark:text-red-400',
    warning: 'border-amber-500/40 bg-surface text-amber-700 dark:text-amber-300',
    info: 'border-line bg-surface text-ink'
  };
  const node = document.createElement('div');
  node.className = `pointer-events-auto animate-enter rounded-xl border px-4 py-3 text-sm shadow-lg ${styles[type] || styles.info}`;
  node.textContent = String(message || '');
  root.appendChild(node);
  setTimeout(() => {
    node.style.opacity = '0';
    node.style.transform = 'translateY(6px)';
    node.style.transition = 'all 0.25s ease';
    setTimeout(() => node.remove(), 260);
  }, 3800);
}

export async function copyText(text, successMsg = 'Berhasil disalin ke clipboard') {
  try {
    await navigator.clipboard.writeText(text);
    toast(successMsg, 'success');
    return true;
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
    toast(successMsg, 'success');
    return true;
  }
}

export function formatDate(iso) {
  if (!iso) return '-';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return String(iso);
  return d.toLocaleString('id-ID', {
    day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
  });
}

export function withViewTransition(renderFn) {
  if (typeof document.startViewTransition === 'function') {
    document.startViewTransition(() => renderFn());
  } else {
    renderFn();
  }
}

export function renderPasswordInput({
  id = '',
  name = '',
  placeholder = '',
  autocomplete = 'off',
  required = false,
  minlength = '',
  value = ''
} = {}) {
  const attrs = [
    id ? `id="${esc(id)}"` : '',
    name ? `name="${esc(name)}"` : '',
    placeholder ? `placeholder="${esc(placeholder)}"` : '',
    autocomplete ? `autocomplete="${esc(autocomplete)}"` : '',
    minlength ? `minlength="${esc(minlength)}"` : '',
    value ? `value="${esc(value)}"` : '',
    required ? 'required' : ''
  ].filter(Boolean).join(' ');

  return `
    <div class="relative" data-pw-wrap>
      <input type="password" class="input-base pr-20" ${attrs} />
      <button type="button" data-pw-toggle
              aria-label="Tampilkan password"
              aria-pressed="false"
              class="absolute right-2 top-1/2 -translate-y-1/2 text-xs font-semibold px-2.5 py-1.5 rounded-lg bg-subtle text-muted hover:text-ink transition-colors">
        Show
      </button>
    </div>
  `;
}

let pwToggleBound = false;

export function initPasswordToggles() {
  if (pwToggleBound) return;
  pwToggleBound = true;

  document.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-pw-toggle]');
    if (!btn) return;

    const wrap = btn.closest('[data-pw-wrap]');
    const input = wrap ? wrap.querySelector('input') : null;
    if (!input) return;

    const willShow = input.type === 'password';
    input.type = willShow ? 'text' : 'password';
    btn.textContent = willShow ? 'Hide' : 'Show';
    btn.setAttribute('aria-pressed', String(willShow));
    btn.setAttribute('aria-label', willShow ? 'Sembunyikan password' : 'Tampilkan password');
  });
}