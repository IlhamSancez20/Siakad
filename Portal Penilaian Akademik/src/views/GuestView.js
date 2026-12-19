import { callApi } from '../core/api.js';
import { renderScoreCardHtml } from '../components/ScoreCard.js';
import { downloadRemedialPdf } from '../modules/pdfRemedial.js';
import { copyText, esc, getClientId, toast } from '../core/utils.js';

let autoClearTimer = null;

export function renderGuestView(container, publicConfig = {}) {
  let currentResult = null;
  let selectedMapelId = null;

  container.innerHTML = `
    <section class="max-w-4xl mx-auto w-full px-4 sm:px-6 py-8 sm:py-12 space-y-6 animate-enter">
      <div class="text-center space-y-2 max-w-2xl mx-auto">
        <p class="text-xs font-semibold uppercase tracking-widest text-accent">${esc(publicConfig.school_subtitle || 'Portal Penilaian Akademik')}</p>
        <h1 class="text-2xl sm:text-4xl font-bold tracking-tight text-ink">Cek Hasil Penilaian Akademik</h1>
        <p class="text-sm text-muted">Masukkan <strong>NIS</strong> atau <strong>Nama Lengkap</strong> Anda secara lengkap untuk menampilkan hasil mata pelajaran.</p>
      </div>

      <form id="guest-search-form" class="card-shell p-4 sm:p-5 flex flex-col sm:flex-row gap-3" autocomplete="off">
        <input id="guest-query" type="text" class="input-base flex-1"
               placeholder="Ketik NIS atau Nama Lengkap secara lengkap..."
               autocomplete="off" spellcheck="false" required />
        <button id="guest-submit" type="submit" class="btn-base btn-primary sm:px-7 shrink-0" disabled>
          Pencarian
        </button>
      </form>

      <div id="guest-feedback"></div>
      <div id="guest-result"></div>
    </section>
  `;

  const form = container.querySelector('#guest-search-form');
  const input = container.querySelector('#guest-query');
  const btn = container.querySelector('#guest-submit');
  const feedback = container.querySelector('#guest-feedback');
  const resultBox = container.querySelector('#guest-result');

  input.addEventListener('input', () => {
    btn.disabled = input.value.trim().length < 3;
  });

  function schedulePublicClear() {
    if (autoClearTimer) clearTimeout(autoClearTimer);
    const dm = document.documentElement.dataset.display;
    if (dm === 'whiteboard' || dm === 'tv') {
      autoClearTimer = setTimeout(() => {
        resultBox.innerHTML = '';
        input.value = '';
        btn.disabled = true;
        toast('Tampilan nilai dibersihkan otomatis demi privasi layar kelas.', 'info');
      }, 120000);
    }
  }

  function renderSelectedMapel() {
    const slot = resultBox.querySelector('#guest-mapel-detail');
    if (!slot || !currentResult) return;

    const item = currentResult.daftar_mapel.find((m) => m.id_mapel === selectedMapelId);
    if (!item) {
      slot.innerHTML = `<div class="card-shell p-6 text-center text-sm text-muted">Pilih salah satu mata pelajaran di atas untuk melihat rincian nilai.</div>`;
      return;
    }

    const waUrl = item.no_wa_guru
      ? `https://wa.me/${encodeURIComponent(item.no_wa_guru)}?text=${encodeURIComponent(item.wa_template || '')}`
      : null;

    slot.innerHTML = `
      <div class="space-y-4">
        ${renderScoreCardHtml(item)}

        ${item.is_remedial ? `
          <div class="card-shell p-5 border-red-500/35 bg-red-500/[0.04] space-y-4 animate-enter">
            <div class="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h4 class="font-bold text-red-700 dark:text-red-300 text-sm sm:text-base">Nilai di Bawah KKM (${esc(item.kkm)}) — Perlu Perbaikan (Remedial)</h4>
                <p class="text-xs text-muted mt-0.5">Salin template pesan di bawah untuk menghubungi <strong>${esc(item.nama_guru)}</strong> melalui WhatsApp, lalu lampirkan PDF Bukti Remedial.</p>
              </div>
            </div>

            <pre id="wa-template-text" class="rounded-xl border border-line bg-surface p-3.5 text-xs sm:text-sm font-sans whitespace-pre-wrap text-ink leading-relaxed select-all">${esc(item.wa_template)}</pre>

            <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <button type="button" id="btn-copy-wa" class="btn-base btn-outline w-full">
                Salin Pesan WA
              </button>
              <button type="button" id="btn-dl-pdf" class="btn-base btn-outline w-full">
                Unduh PDF Remedial
              </button>
              ${waUrl ? `
                <a href="${esc(waUrl)}" target="_blank" rel="noopener noreferrer" class="btn-base btn-primary w-full text-center">
                  Chat Guru via WhatsApp
                </a>
              ` : `
                <button type="button" class="btn-base btn-outline w-full" disabled>No. WA Guru Belum Diatur</button>
              `}
            </div>
          </div>
        ` : ''}
      </div>
    `;

    slot.querySelector('#btn-copy-wa')?.addEventListener('click', () => {
      copyText(item.wa_template || '', 'Template pesan WhatsApp berhasil disalin!');
    });

    slot.querySelector('#btn-dl-pdf')?.addEventListener('click', async (ev) => {
      const b = ev.currentTarget;
      b.disabled = true;
      try {
        await downloadRemedialPdf(currentResult.siswa, item, publicConfig);
      } catch (err) {
        toast('Gagal membuat PDF: ' + err.message, 'error');
      } finally {
        b.disabled = false;
      }
    });
  }

  function renderStudentCard(data) {
    currentResult = data;
    const { siswa, ringkasan, daftar_mapel } = data;
    selectedMapelId = daftar_mapel.length > 0 ? daftar_mapel[0].id_mapel : null;

    resultBox.innerHTML = `
      <div class="space-y-5 animate-enter">
        <div class="card-shell p-5">
          <div class="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-line">
            <div>
              <span class="text-xs font-mono text-muted">NIS: ${esc(siswa.nis_masked)}</span>
              <h2 class="text-xl sm:text-2xl font-bold text-ink mt-0.5">${esc(siswa.nama_lengkap)}</h2>
              <p class="text-sm text-muted">Kelas ${esc(siswa.nama_kelas)} &bull; ${esc(siswa.tahun_ajaran || '-')}</p>
            </div>
            <div class="flex items-center gap-2">
              <span class="text-xs font-semibold px-3 py-1 rounded-full badge-aman">${esc(ringkasan.jumlah_aman)} Aman</span>
              ${ringkasan.jumlah_remedial > 0
                ? `<span class="text-xs font-semibold px-3 py-1 rounded-full badge-remedial">${esc(ringkasan.jumlah_remedial)} Remedial</span>`
                : ''}
              <button type="button" id="btn-clear-guest" class="btn-base btn-outline !min-h-[34px] text-xs px-3">Reset</button>
            </div>
          </div>

          <div class="pt-4">
            <p class="text-xs font-semibold uppercase tracking-wider text-muted mb-2.5">
              Pilihan Mata Pelajaran Tersedia (${esc(daftar_mapel.length)})
            </p>
            ${daftar_mapel.length === 0 ? `
              <div class="rounded-xl bg-subtle p-4 text-sm text-muted">
                Belum ada mata pelajaran yang nilainya diinputkan oleh guru untuk siswa ini.
              </div>
            ` : `
              <div class="flex gap-2 overflow-x-auto pb-2 sm:flex-wrap" id="guest-mapel-buttons">
                ${daftar_mapel.map((m) => `
                  <button type="button" data-mapel-id="${esc(m.id_mapel)}"
                    class="mapel-chip btn-base shrink-0 !min-h-[40px] text-xs sm:text-sm ${m.id_mapel === selectedMapelId ? 'btn-primary' : 'btn-outline'}">
                    ${m.is_remedial ? '<span class="w-2 h-2 rounded-full bg-red-500 shrink-0" title="Perlu Remedial"></span>' : ''}
                    <span>${esc(m.nama_mapel)}</span>
                    <span class="opacity-75 text-[11px]">(${esc(m.jenis_ujian)})</span>
                  </button>
                `).join('')}
              </div>
            `}
          </div>
        </div>

        <div id="guest-mapel-detail"></div>
      </div>
    `;

    resultBox.querySelector('#btn-clear-guest')?.addEventListener('click', () => {
      currentResult = null;
      resultBox.innerHTML = '';
      feedback.innerHTML = '';
      input.value = '';
      btn.disabled = true;
      input.focus();
    });

    resultBox.querySelectorAll('.mapel-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        selectedMapelId = chip.dataset.mapelId;
        resultBox.querySelectorAll('.mapel-chip').forEach((b) => {
          b.classList.toggle('btn-primary', b.dataset.mapelId === selectedMapelId);
          b.classList.toggle('btn-outline', b.dataset.mapelId !== selectedMapelId);
        });
        renderSelectedMapel();
      });
    });

    renderSelectedMapel();
    schedulePublicClear();
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const q = input.value.trim();
    if (q.length < 3) return;

    btn.disabled = true;
    btn.textContent = 'Memverifikasi...';
    feedback.innerHTML = '';
    resultBox.innerHTML = '';

    try {
      const data = await callApi(
        'guest.searchStudent',
        { query: q, client_id: getClientId() },
        { cacheKey: 'guest_last_' + q.toLowerCase() }
      );

      if (data.status === 'FOUND') {
        renderStudentCard(data);
      } else {
        feedback.innerHTML = `
          <div class="card-shell p-4 border-amber-500/40 bg-amber-500/10 text-sm text-amber-800 dark:text-amber-200 animate-enter">
            ${esc(data.message)}
          </div>
        `;
      }
    } catch (err) {
      feedback.innerHTML = `
        <div class="card-shell p-4 border-red-500/35 bg-red-500/10 text-sm text-red-700 dark:text-red-300 animate-enter">
          ${esc(err.message)}
        </div>
      `;
    } finally {
      btn.disabled = input.value.trim().length < 3;
      btn.textContent = 'Pencarian';
    }
  });
}