import { esc } from '../core/utils.js';

export function renderScoreCardHtml(item, { isPreview = false } = {}) {
  const tipe = item.tipe_card || 'lengkap';
  const isRem = Boolean(item.is_remedial || String(item.status_kkm).toLowerCase() === 'remedial');
  const badgeCls = isRem ? 'badge-remedial' : 'badge-aman';
  const scoreColor = isRem ? 'text-red-600 dark:text-red-400' : 'text-accent';
  const kkm = Number(item.kkm) || 75;
  const nilaiAkhir = Number(item.nilai_akhir || 0);
  const nilaiRem = item.nilai_remedial !== null && item.nilai_remedial !== undefined && item.nilai_remedial !== ''
    ? Number(item.nilai_remedial) : null;
  const nilaiEfektif = nilaiRem !== null ? Math.max(nilaiAkhir, nilaiRem) : nilaiAkhir;
  const detailObj = item.detail_komponen || {};
  const detailEntries = Object.entries(detailObj);

  const headerHtml = `
    <div class="flex flex-wrap items-start justify-between gap-3">
      <div>
        <div class="flex flex-wrap items-center gap-2">
          <span class="text-xs font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-subtle text-muted">${esc(item.jenis_ujian || 'Penilaian')}</span>
          ${item.mode_nilai === 'kelompok'
            ? `<span class="text-xs px-2.5 py-0.5 rounded-full bg-subtle text-muted">Kelompok${item.nama_kelompok ? ': ' + esc(item.nama_kelompok) : ''}</span>`
            : `<span class="text-xs px-2.5 py-0.5 rounded-full bg-subtle text-muted">Individu</span>`}
        </div>
        <h3 class="mt-2 text-lg font-bold text-ink">${esc(item.nama_mapel)}</h3>
        ${tipe !== 'singkat' ? `<p class="text-xs text-muted mt-0.5">Guru: ${esc(item.nama_guru || '-')}</p>` : ''}
      </div>
      <div class="text-right">
        <div class="text-4xl font-bold tabular-nums leading-none ${scoreColor}">${esc(nilaiEfektif)}</div>
        <div class="mt-1.5 flex items-center justify-end gap-2">
          <span class="text-xs text-muted tabular-nums">KKM ${esc(kkm)}</span>
          <span class="text-xs font-semibold px-2.5 py-0.5 rounded-full ${badgeCls}">${isRem ? 'Remedial' : 'Aman'}</span>
        </div>
      </div>
    </div>
  `;

  if (tipe === 'singkat') {
    return `
      <div class="card-shell p-5 animate-enter">
        ${headerHtml}
      </div>
    `;
  }

  const komponenHtml = detailEntries.length > 0 ? `
    <div class="mt-4 pt-4 border-t border-line">
      <p class="text-xs font-semibold uppercase tracking-wider text-muted mb-2.5">Rincian Komponen Nilai (Rata-rata Maks 100)</p>
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
        ${detailEntries.map(([label, val]) => `
          <div class="rounded-lg bg-subtle px-3 py-2 flex items-center justify-between gap-2">
            <span class="text-xs text-muted truncate">${esc(label)}</span>
            <span class="font-mono font-semibold text-sm tabular-nums text-ink">${esc(val)}</span>
          </div>
        `).join('')}
      </div>
    </div>
  ` : '';

  if (tipe === 'lengkap') {
    return `
      <div class="card-shell p-5 animate-enter">
        ${headerHtml}
        ${komponenHtml}
      </div>
    `;
  }

  const pct = Math.max(0, Math.min(100, nilaiEfektif));
  const kkmPct = Math.max(0, Math.min(100, kkm));

  return `
    <div class="card-shell p-5 animate-enter space-y-4">
      ${headerHtml}

      <div class="pt-3 border-t border-line">
        <div class="flex items-center justify-between text-xs text-muted mb-1.5">
          <span>Perbandingan Capaian terhadap KKM</span>
          <span class="font-mono tabular-nums">${esc(nilaiEfektif)} / 100 (KKM ${esc(kkm)})</span>
        </div>
        <div class="relative h-3 w-full rounded-full bg-subtle overflow-hidden">
          <div class="h-full rounded-full transition-all duration-500 ${isRem ? 'bg-red-500' : 'bg-accent'}" style="width:${pct}%"></div>
          <div class="absolute top-0 bottom-0 w-0.5 bg-ink/70" style="left:${kkmPct}%" title="Batas KKM ${esc(kkm)}"></div>
        </div>
      </div>

      ${komponenHtml}

      ${nilaiRem !== null ? `
        <div class="rounded-lg bg-subtle px-3.5 py-2.5 text-xs flex flex-wrap justify-between gap-2">
          <span class="text-muted">Riwayat Perbaikan Nilai:</span>
          <span class="font-mono tabular-nums text-ink">Nilai Awal <strong>${esc(nilaiAkhir)}</strong> &rarr; Remedial <strong>${esc(nilaiRem)}</strong></span>
        </div>
      ` : ''}

      ${item.catatan ? `
        <div class="rounded-lg border border-line bg-canvas px-3.5 py-2.5 text-sm text-ink">
          <span class="block text-xs font-semibold text-muted mb-0.5">Catatan Guru</span>
          ${esc(item.catatan)}
        </div>
      ` : ''}

      ${isPreview ? `<p class="text-[11px] text-muted italic">* Tampilan di atas adalah pratinjau langsung Tipe Card Detail di halaman siswa.</p>` : ''}
    </div>
  `;
}