import { callApi, getSession } from '../core/api.js';
import { openModal, openPurgeModal } from '../components/Modal.js';
import { renderScoreCardHtml } from '../components/ScoreCard.js';
import { downloadRekapExcel, downloadTemplateExcel, parseExcelFile } from '../modules/excelHandler.js';
import { copyText, esc, formatDate, renderPasswordInput, toast } from '../core/utils.js';

const MASTER_TABS = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'akun', label: 'Master Akun' },
  { id: 'guru_mapel', label: 'Master Guru Mapel' },
  { id: 'kelas', label: 'Master Kelas' },
  { id: 'siswa', label: 'Master Siswa' },
  { id: 'mata_pelajaran', label: 'Master Mapel' },
  { id: 'nilai', label: 'Master Nilai' },
  { id: 'pengajuan_perbaikan', label: 'Tiket Pengajuan' },
  { id: 'pengaturan_web', label: 'Teks Website' },
  { id: 'log_sistem', label: 'Log Sistem' }
];

export async function renderSuperadminView(container) {
  const session = getSession();
  if (!session || session.user?.role !== 'superadmin') {
    window.location.hash = '#/login';
    return;
  }

  let activeTab = 'dashboard';
  let queryState = { search: '', sort: 'az', filters: {} };
  let refCache = { kelas: [], guru: [], mapel: [], siswa: [] };

  async function ensureRefs() {
    const [k, g, m, s] = await Promise.all([
      callApi('admin.masterList', { modul: 'kelas' }),
      callApi('admin.masterList', { modul: 'guru_mapel' }),
      callApi('admin.masterList', { modul: 'mata_pelajaran' }),
      callApi('admin.masterList', { modul: 'siswa' })
    ]);
    refCache = { kelas: k.items, guru: g.items, mapel: m.items, siswa: s.items };
  }

  function renderShell() {
    container.innerHTML = `
      <div class="max-w-[1560px] mx-auto w-full px-4 sm:px-6 py-6 grid grid-cols-1 lg:grid-cols-[240px_1fr] gap-6 animate-enter">
        <aside class="card-shell p-3 h-fit flex lg:flex-col gap-1.5 overflow-x-auto">
          <div class="hidden lg:block px-3 py-2 mb-1 border-b border-line">
            <div class="text-xs text-muted">Superadmin (Akun Tunggal)</div>
            <div class="font-bold text-sm text-ink truncate">${esc(session.user.username)}</div>
          </div>
          ${MASTER_TABS.map((t) => `
            <button type="button" data-tab="${t.id}"
              class="adm-nav btn-base !justify-start shrink-0 text-xs sm:text-sm ${activeTab === t.id ? 'btn-primary' : 'btn-outline'}">
              ${esc(t.label)}
            </button>
          `).join('')}
        </aside>

        <section id="admin-content" class="min-w-0 space-y-5"></section>
      </div>
    `;

    container.querySelectorAll('.adm-nav').forEach((b) => {
      b.addEventListener('click', () => {
        activeTab = b.dataset.tab;
        queryState = { search: '', sort: 'az', filters: {} };
        renderShell();
      });
    });

    const slot = container.querySelector('#admin-content');
    if (activeTab === 'dashboard') renderDashboard(slot);
    else if (activeTab === 'log_sistem') renderLogs(slot);
    else if (activeTab === 'pengajuan_perbaikan') renderTickets(slot);
    else renderMasterModule(slot, activeTab);
  }

  async function renderDashboard(slot) {
    slot.innerHTML = `<div class="card-shell p-6 text-sm text-muted">Memuat Dashboard Superadmin...</div>`;
    try {
      const data = await callApi('admin.dashboard', {}, { cacheKey: 'admin_dash' });
      const m = data.metrik;
      slot.innerHTML = `
        <div class="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
          ${mCard('Akun Aktif', m.jumlah_akun_aktif)}
          ${mCard('Siswa Aktif', m.jumlah_siswa_aktif)}
          ${mCard('Mapel Aktif', m.jumlah_mapel_aktif)}
          ${mCard('Kelas Aktif', m.jumlah_kelas_aktif)}
          ${mCard('Nilai Masuk', m.jumlah_nilai_masuk, 'text-accent')}
          ${mCard('Tiket Pending', m.tiket_pengajuan_pending, m.tiket_pengajuan_pending > 0 ? 'text-amber-600' : 'text-ink')}
        </div>

        <div class="card-shell p-5 space-y-4">
          <div class="flex flex-wrap justify-between items-center gap-2">
            <h2 class="font-bold text-ink">Realtime Bar Nilai per Kelas</h2>
            <span class="text-xs text-muted">Status Aman vs Remedial per Rombel</span>
          </div>
          ${data.bar_per_kelas.length === 0 ? `<p class="text-sm text-muted">Belum ada kelas aktif.</p>` : `
            <div class="space-y-3.5">
              ${data.bar_per_kelas.map((k) => `
                <div class="space-y-1.5">
                  <div class="flex flex-wrap justify-between text-xs gap-2">
                    <span class="font-semibold text-ink">${esc(k.nama_kelas)} <span class="text-muted font-normal">(Tingkat ${esc(k.tingkat)} • ${esc(k.jumlah_siswa)} siswa • ${esc(k.nilai_masuk)} nilai)</span></span>
                    <span class="font-mono tabular-nums">
                      <span class="text-emerald-600 dark:text-emerald-400">${esc(k.jumlah_aman)} Aman (${esc(k.persen_aman)}%)</span> &bull;
                      <span class="text-red-600 dark:text-red-400">${esc(k.jumlah_remedial)} Remedial (${esc(k.persen_remedial)}%)</span>
                    </span>
                  </div>
                  <div class="h-3 w-full rounded-full bg-subtle overflow-hidden flex">
                    <div class="h-full bg-emerald-600" style="width:${k.persen_aman}%"></div>
                    <div class="h-full bg-red-500" style="width:${k.persen_remedial}%"></div>
                  </div>
                </div>
              `).join('')}
            </div>
          `}
        </div>
      `;
    } catch (err) {
      slot.innerHTML = `<div class="card-shell p-5 text-red-600 text-sm">${esc(err.message)}</div>`;
    }
  }

  async function renderMasterModule(slot, modul) {
    slot.innerHTML = `<div class="card-shell p-6 text-sm text-muted">Memuat ${esc(modul)}...</div>`;
    try {
      const [res] = await Promise.all([
        callApi('admin.masterList', { modul, search: queryState.search, sort: queryState.sort, filters: queryState.filters }),
        ['akun', 'siswa', 'mata_pelajaran', 'nilai'].includes(modul) ? ensureRefs() : Promise.resolve()
      ]);

      const items = res.items || [];
      const tabLabel = MASTER_TABS.find((t) => t.id === modul)?.label || modul;
      const supportsBatch = modul !== 'pengaturan_web';

      slot.innerHTML = `
        <div class="card-shell p-4 sm:p-5 space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 class="text-lg font-bold text-ink">${esc(tabLabel)}</h2>
              <p class="text-xs text-muted">Total ${esc(items.length)} data${modul === 'nilai' ? ' • Pengisian wajib oleh Guru Mapel (Superadmin mode supervisi/audit).' : '.'}</p>
            </div>
            <div class="flex flex-wrap gap-2">
              <button type="button" id="adm-add" class="btn-base btn-primary text-xs">+ Tambah</button>
              ${supportsBatch ? `
                <button type="button" id="adm-tpl" class="btn-base btn-outline text-xs">Template</button>
                <button type="button" id="adm-up" class="btn-base btn-outline text-xs">Upload</button>
                <button type="button" id="adm-rekap" class="btn-base btn-outline text-xs">Download Rekap</button>
                <button type="button" id="adm-purge" class="btn-base btn-danger text-xs">Hapus Semua</button>
              ` : ''}
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            <input id="adm-search" class="input-base text-xs" placeholder="Cari data..." value="${esc(queryState.search)}" />
            ${buildFilterControls(modul)}
            <select id="adm-sort" class="input-base text-xs">
              <option value="az" ${queryState.sort === 'az' ? 'selected' : ''}>Urut A - Z</option>
              <option value="za" ${queryState.sort === 'za' ? 'selected' : ''}>Urut Z - A</option>
            </select>
          </div>

          <div class="overflow-x-auto border border-line rounded-xl">
            ${buildTableHtml(modul, items)}
          </div>
        </div>
      `;

      let db;
      slot.querySelector('#adm-search').addEventListener('input', (e) => {
        clearTimeout(db);
        db = setTimeout(() => { queryState.search = e.target.value; renderMasterModule(slot, modul); }, 350);
      });
      slot.querySelector('#adm-sort').addEventListener('change', (e) => {
        queryState.sort = e.target.value;
        renderMasterModule(slot, modul);
      });
      slot.querySelectorAll('.adm-filter').forEach((sel) => {
        sel.addEventListener('change', () => {
          queryState.filters[sel.dataset.fkey] = sel.value;
          renderMasterModule(slot, modul);
        });
      });

      slot.querySelector('#adm-add').addEventListener('click', () => openMasterFormModal(modul, null, () => renderMasterModule(slot, modul)));
      slot.querySelector('#adm-tpl')?.addEventListener('click', async () => {
        if (modul === 'nilai') {
          const m = refCache.mapel[0];
          if (!m) return toast('Buat Master Mata Pelajaran terlebih dahulu.', 'warning');
          await downloadTemplateExcel('nilai', { mapel: m, siswaList: refCache.siswa.slice(0, 5), namaKelas: 'Contoh' });
        } else {
          await downloadTemplateExcel(modul);
        }
      });
      slot.querySelector('#adm-rekap')?.addEventListener('click', () => downloadRekapExcel(modul, items));
      slot.querySelector('#adm-up')?.addEventListener('click', () => openAdminUploadModal(modul, () => renderMasterModule(slot, modul)));
      slot.querySelector('#adm-purge')?.addEventListener('click', () => {
        openPurgeModal({
          labelModul: tabLabel,
          expectedPhrase: 'HAPUS SEMUA ' + modul.toUpperCase(),
          onConfirm: async (confirm_text) => {
            await callApi('admin.masterPurge', { modul, confirm_text });
            toast(`Data ${tabLabel} dikosongkan. Backup tersimpan di Google Drive.`, 'success');
            renderMasterModule(slot, modul);
          }
        });
      });

      slot.querySelectorAll('[data-edit-id]').forEach((b) => {
        b.addEventListener('click', () => {
          const pk = getPkField(modul);
          const item = items.find((x) => String(x[pk]) === b.dataset.editId);
          if (item) openMasterFormModal(modul, item, () => renderMasterModule(slot, modul));
        });
      });
      slot.querySelectorAll('[data-del-id]').forEach((b) => {
        b.addEventListener('click', async () => {
          if (!confirm('Hapus data ini secara permanen?')) return;
          try {
            await callApi('admin.masterDelete', { modul, id: b.dataset.delId });
            toast('Data berhasil dihapus.', 'success');
            renderMasterModule(slot, modul);
          } catch (err) { toast(err.message, 'error'); }
        });
      });
    } catch (err) {
      slot.innerHTML = `<div class="card-shell p-5 text-red-600 text-sm">${esc(err.message)}</div>`;
    }
  }

  function getPkField(modul) {
    return { akun: 'id_akun', guru_mapel: 'id_guru', kelas: 'id_kelas', siswa: 'id_siswa', mata_pelajaran: 'id_mapel', nilai: 'id_nilai', pengaturan_web: 'key' }[modul];
  }

  function buildFilterControls(modul) {
    const f = queryState.filters;
    if (modul === 'akun') {
      return `<select data-fkey="role" class="adm-filter input-base text-xs">
        <option value="">Semua Role</option>
        <option value="superadmin" ${f.role === 'superadmin' ? 'selected' : ''}>Superadmin</option>
        <option value="guru" ${f.role === 'guru' ? 'selected' : ''}>Guru Mapel</option>
      </select>`;
    }
    if (modul === 'kelas') {
      return `<select data-fkey="tingkat" class="adm-filter input-base text-xs">
        <option value="">Semua Tingkat</option>
        ${['VII', 'VIII', 'IX', 'X', 'XI', 'XII'].map((t) => `<option value="${t}" ${f.tingkat === t ? 'selected' : ''}>Tingkat ${t}</option>`).join('')}
      </select>`;
    }
    if (modul === 'siswa') {
      return `<select data-fkey="id_kelas" class="adm-filter input-base text-xs">
        <option value="">Semua Kelas</option>
        ${refCache.kelas.map((k) => `<option value="${esc(k.id_kelas)}" ${f.id_kelas === k.id_kelas ? 'selected' : ''}>${esc(k.nama_kelas)}</option>`).join('')}
      </select>`;
    }
    if (modul === 'mata_pelajaran') {
      return `<select data-fkey="tipe_card" class="adm-filter input-base text-xs">
        <option value="">Semua Tipe Card</option>
        <option value="singkat" ${f.tipe_card === 'singkat' ? 'selected' : ''}>Singkat</option>
        <option value="lengkap" ${f.tipe_card === 'lengkap' ? 'selected' : ''}>Lengkap</option>
        <option value="detail" ${f.tipe_card === 'detail' ? 'selected' : ''}>Detail</option>
      </select>`;
    }
    if (modul === 'nilai') {
      return `<select data-fkey="status_kkm" class="adm-filter input-base text-xs">
        <option value="">Semua Status</option>
        <option value="Aman" ${f.status_kkm === 'Aman' ? 'selected' : ''}>Aman</option>
        <option value="Remedial" ${f.status_kkm === 'Remedial' ? 'selected' : ''}>Remedial</option>
      </select>`;
    }
    return `<div></div>`;
  }

  function buildTableHtml(modul, items) {
    const pk = getPkField(modul);
    if (items.length === 0) {
      return `<div class="p-8 text-center text-sm text-muted">Belum ada data pada tabel ini.</div>`;
    }
    const colsByModul = {
      akun: [['username', 'Username'], ['nama_lengkap', 'Pemilik'], ['role', 'Role'], ['status_aktif', 'Aktif']],
      guru_mapel: [['nama_lengkap', 'Nama Guru'], ['nip', 'NIP'], ['sapaan', 'Sapaan'], ['no_wa', 'No. WA']],
      kelas: [['nama_kelas', 'Kelas'], ['tingkat', 'Tingkat'], ['tahun_ajaran', 'Tahun Ajaran']],
      siswa: [['nis', 'NIS'], ['nama_lengkap', 'Nama Lengkap'], ['nama_kelas', 'Kelas']],
      mata_pelajaran: [['nama_mapel', 'Mapel'], ['jenis_ujian', 'Jenis Ujian'], ['nama_guru', 'Guru'], ['kkm', 'KKM'], ['tipe_card', 'Tipe Card']],
      nilai: [['nama_siswa', 'Siswa'], ['nama_kelas', 'Kelas'], ['nama_mapel', 'Mapel'], ['nilai_akhir', 'Akhir'], ['status_kkm', 'Status'], ['updated_by', 'Penginput']],
      pengaturan_web: [['key', 'Kunci'], ['value', 'Isi Teks'], ['kategori', 'Kategori']]
    };
    const cols = colsByModul[modul] || [];

    return `
      <table class="w-full text-left text-xs sm:text-sm">
        <thead class="bg-subtle text-muted text-xs uppercase">
          <tr>
            ${cols.map(([, l]) => `<th class="px-3.5 py-3">${esc(l)}</th>`).join('')}
            <th class="px-3.5 py-3 text-right">Aksi</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-line">
          ${items.map((row) => {
            const isSuperRow = modul === 'akun' && row.role === 'superadmin';
            return `
              <tr class="hover:bg-subtle/50">
                ${cols.map(([k]) => `<td class="px-3.5 py-3 text-ink">${esc(typeof row[k] === 'boolean' ? (row[k] ? 'Aktif' : 'Nonaktif') : row[k])}</td>`).join('')}
                <td class="px-3.5 py-3 text-right whitespace-nowrap space-x-1">
                  <button type="button" data-edit-id="${esc(row[pk])}" class="btn-outline px-2.5 py-1 rounded-lg text-xs">Ubah</button>
                  ${modul !== 'pengaturan_web' && !isSuperRow
                    ? `<button type="button" data-del-id="${esc(row[pk])}" class="btn-danger px-2.5 py-1 rounded-lg text-xs">Hapus</button>`
                    : ''}
                </td>
              </tr>
            `;
          }).join('')}
        </tbody>
      </table>
    `;
  }

  function openMasterFormModal(modul, existing, onSaved) {
    const isEdit = Boolean(existing);
    let fieldsHtml = '';

    if (modul === 'guru_mapel') {
      fieldsHtml = `
        <input name="nip" class="input-base" placeholder="NIP (Opsional)" value="${esc(existing?.nip || '')}" />
        <input name="nama_lengkap" class="input-base" placeholder="Nama Lengkap Guru *" value="${esc(existing?.nama_lengkap || '')}" required />
        <div class="grid grid-cols-2 gap-2.5">
          <select name="sapaan" class="input-base"><option value="Pak" ${existing?.sapaan === 'Pak' ? 'selected' : ''}>Pak</option><option value="Bu" ${existing?.sapaan === 'Bu' ? 'selected' : ''}>Bu</option></select>
          <input name="no_wa" class="input-base font-mono" placeholder="No. WA (628xxxx)" value="${esc(existing?.no_wa || '')}" />
        </div>
      `;
    } else if (modul === 'akun') {
      const isSuper = existing?.role === 'superadmin';
      fieldsHtml = `
        <input name="username" class="input-base" placeholder="Username *" value="${esc(existing?.username || '')}" required />
        ${renderPasswordInput({
          name: 'password',
          autocomplete: 'new-password',
          placeholder: isEdit
            ? 'Password Baru (kosongkan jika tidak diubah)'
            : 'Password (kosongkan untuk auto-generate)'
        })}
        <input name="pin_pemulihan" class="input-base font-mono" placeholder="PIN Pemulihan 6 Digit (Opsional)" />
        ${isSuper ? `<input type="hidden" name="role" value="superadmin" /><p class="text-xs text-muted">Role Superadmin tunggal terkunci.</p>` : `
          <input type="hidden" name="role" value="guru" />
          <select name="ref_id_guru" class="input-base" required>
            <option value="">-- Pilih Profil Guru Mapel --</option>
            ${refCache.guru.map((g) => `<option value="${esc(g.id_guru)}" ${existing?.ref_id_guru === g.id_guru ? 'selected' : ''}>${esc(g.nama_lengkap)}</option>`).join('')}
          </select>
        `}
      `;
    } else if (modul === 'kelas') {
      fieldsHtml = `
        <input name="nama_kelas" class="input-base" placeholder="Nama Kelas (cth: VIII-A) *" value="${esc(existing?.nama_kelas || '')}" required />
        <input name="tingkat" class="input-base" placeholder="Tingkat (VII / VIII / IX / X / XI / XII) *" value="${esc(existing?.tingkat || '')}" required />
        <input name="tahun_ajaran" class="input-base" placeholder="Tahun Ajaran" value="${esc(existing?.tahun_ajaran || '2026/2027 - Ganjil')}" />
      `;
    } else if (modul === 'siswa') {
      fieldsHtml = `
        <input name="nis" class="input-base font-mono" placeholder="NIS *" value="${esc(existing?.nis || '')}" required />
        <input name="nama_lengkap" class="input-base" placeholder="Nama Lengkap Siswa *" value="${esc(existing?.nama_lengkap || '')}" required />
        <select name="id_kelas" class="input-base" required>
          <option value="">-- Pilih Kelas --</option>
          ${refCache.kelas.map((k) => `<option value="${esc(k.id_kelas)}" ${existing?.id_kelas === k.id_kelas ? 'selected' : ''}>${esc(k.nama_kelas)}</option>`).join('')}
        </select>
      `;
    } else if (modul === 'mata_pelajaran') {
      const kompStr = (existing?.komponen_list || ['Nilai Utama']).join(', ');
      fieldsHtml = `
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <input name="nama_mapel" class="input-base" placeholder="Nama Mapel (cth: Informatika) *" value="${esc(existing?.nama_mapel || '')}" required />
          <input name="jenis_ujian" class="input-base" placeholder="Jenis Ujian (UH / UAS / TKA / Rapor) *" value="${esc(existing?.jenis_ujian || 'Ujian Akhir Semester')}" required />
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <select name="id_guru" class="input-base" required>
            <option value="">-- Pilih Guru Pengampu --</option>
            ${refCache.guru.map((g) => `<option value="${esc(g.id_guru)}" ${existing?.id_guru === g.id_guru ? 'selected' : ''}>${esc(g.nama_lengkap)}</option>`).join('')}
          </select>
          <input name="kkm" type="number" min="0" max="100" class="input-base font-mono" placeholder="KKM (0-100)" value="${esc(existing?.kkm ?? 75)}" required />
        </div>
        <div class="grid grid-cols-2 gap-2.5">
          <select name="tipe_card" id="mp-tipe-card" class="input-base">
            <option value="singkat" ${existing?.tipe_card === 'singkat' ? 'selected' : ''}>Tipe Card: Singkat</option>
            <option value="lengkap" ${(existing?.tipe_card || 'lengkap') === 'lengkap' ? 'selected' : ''}>Tipe Card: Lengkap</option>
            <option value="detail" ${existing?.tipe_card === 'detail' ? 'selected' : ''}>Tipe Card: Detail</option>
          </select>
          <select name="mode_nilai" id="mp-mode" class="input-base">
            <option value="individu" ${(existing?.mode_nilai || 'individu') === 'individu' ? 'selected' : ''}>Mode: Individu</option>
            <option value="kelompok" ${existing?.mode_nilai === 'kelompok' ? 'selected' : ''}>Mode: Kelompok</option>
          </select>
        </div>
        <div>
          <label class="block text-xs font-semibold text-muted mb-1">Komponen Penilaian (pisahkan dengan koma)</label>
          <input name="komponen_csv" id="mp-komp" class="input-base" value="${esc(kompStr)}" placeholder="Pembuatan Slide, Slide, Presentasi" />
        </div>
        <div class="pt-2">
          <p class="text-xs font-semibold uppercase tracking-wider text-muted mb-2">Live Preview Card di Halaman Siswa</p>
          <div id="mp-live-preview"></div>
        </div>
      `;
    } else if (modul === 'pengaturan_web') {
      fieldsHtml = `
        <input name="key" class="input-base font-mono" placeholder="Key (cth: school_name)" value="${esc(existing?.key || '')}" ${isEdit ? 'readonly' : 'required'} />
        <textarea name="value" rows="3" class="input-base" placeholder="Isi teks yang tampil di website">${esc(existing?.value || '')}</textarea>
      `;
    } else if (modul === 'nilai') {
      fieldsHtml = `
        <p class="text-xs text-muted">Superadmin hanya disarankan mengoreksi nilai darurat. Pengisian utama tetap oleh Guru Mapel.</p>
        <select name="id_siswa" class="input-base" required>
          ${refCache.siswa.map((s) => `<option value="${esc(s.id_siswa)}" ${existing?.id_siswa === s.id_siswa ? 'selected' : ''}>${esc(s.nama_lengkap)} (${esc(s.nama_kelas)})</option>`).join('')}
        </select>
        <select name="id_mapel" class="input-base" required>
          ${refCache.mapel.map((m) => `<option value="${esc(m.id_mapel)}" ${existing?.id_mapel === m.id_mapel ? 'selected' : ''}>${esc(m.nama_mapel)} (${esc(m.jenis_ujian)})</option>`).join('')}
        </select>
        <input name="nilai_utama" type="number" min="0" max="100" class="input-base font-mono" placeholder="Nilai Utama (0-100)" value="${esc(existing?.nilai_akhir ?? '')}" required />
        <input name="catatan" class="input-base" placeholder="Catatan" value="${esc(existing?.catatan || '')}" />
      `;
    }

    openModal({
      title: `${isEdit ? 'Ubah' : 'Tambah'} Data (${modul})`,
      maxWidth: modul === 'mata_pelajaran' ? 'max-w-2xl' : 'max-w-lg',
      bodyHtml: `
        <form id="adm-item-form" class="space-y-3">
          ${fieldsHtml}
          <button type="submit" id="adm-save-btn" class="btn-base btn-primary w-full">Simpan ke Google Sheets</button>
        </form>
      `,
      onMount(el, close) {
        if (modul === 'mata_pelajaran') {
          const previewSlot = el.querySelector('#mp-live-preview');
          const updatePreview = () => {
            const fd = new FormData(el.querySelector('#adm-item-form'));
            const kompList = String(fd.get('komponen_csv') || 'Nilai Utama').split(',').map((s) => s.trim()).filter(Boolean);
            const detailObj = {};
            kompList.forEach((k, i) => { detailObj[k] = Math.min(100, 82 + i * 4); });
            const avg = Math.round(Object.values(detailObj).reduce((a, b) => a + b, 0) / Object.values(detailObj).length);
            previewSlot.innerHTML = renderScoreCardHtml({
              nama_mapel: fd.get('nama_mapel') || 'Informatika',
              jenis_ujian: fd.get('jenis_ujian') || 'Ujian Akhir Semester',
              nama_guru: refCache.guru.find((g) => g.id_guru === fd.get('id_guru'))?.nama_lengkap || 'Nama Guru Pengampu',
              kkm: Number(fd.get('kkm') || 75),
              tipe_card: fd.get('tipe_card') || 'lengkap',
              mode_nilai: fd.get('mode_nilai') || 'individu',
              nama_kelompok: fd.get('mode_nilai') === 'kelompok' ? 'Kelompok 1' : '',
              detail_komponen: detailObj,
              nilai_akhir: avg,
              status_kkm: avg < Number(fd.get('kkm') || 75) ? 'Remedial' : 'Aman',
              catatan: 'Presentasi sistematis dan desain slide rapi.'
            }, { isPreview: true });
          };
          el.querySelector('#adm-item-form').addEventListener('input', updatePreview);
          el.querySelector('#adm-item-form').addEventListener('change', updatePreview);
          updatePreview();
        }

        el.querySelector('#adm-item-form').addEventListener('submit', async (ev) => {
          ev.preventDefault();
          const btn = el.querySelector('#adm-save-btn');
          btn.disabled = true;
          btn.textContent = 'Menyimpan...';
          try {
            const fd = new FormData(ev.currentTarget);
            const item = Object.fromEntries(fd.entries());
            const pk = getPkField(modul);
            if (existing) item[pk] = existing[pk];

            if (modul === 'mata_pelajaran') {
              item.komponen_list = String(item.komponen_csv || 'Nilai Utama').split(',').map((s) => s.trim()).filter(Boolean);
            }
            if (modul === 'nilai') {
              const m = refCache.mapel.find((x) => x.id_mapel === item.id_mapel);
              const keys = m?.komponen_list || ['Nilai Utama'];
              item.detail_komponen = {};
              keys.forEach((k) => { item.detail_komponen[k] = Number(item.nilai_utama); });
            }

            const res = await callApi('admin.masterSave', { modul, item });
            toast('Data berhasil disimpan.', 'success');
            close();
            if (res.generated_password || res.generated_pin) {
              openModal({
                title: 'Kredensial Akun Guru Baru',
                maxWidth: 'max-w-md',
                bodyHtml: `
                  <p class="text-xs text-muted">Catat dan serahkan kredensial berikut kepada guru yang bersangkutan:</p>
                  <div class="rounded-xl bg-subtle p-3.5 font-mono text-xs space-y-1.5">
                    <div>Username: <strong>${esc(res.username)}</strong></div>
                    ${res.generated_password ? `<div>Password Awal: <strong>${esc(res.generated_password)}</strong></div>` : ''}
                    ${res.generated_pin ? `<div>PIN Pemulihan: <strong>${esc(res.generated_pin)}</strong></div>` : ''}
                  </div>
                  <button type="button" id="cp-cred" class="btn-base btn-primary w-full text-xs">Salin Kredensial</button>
                `,
                onMount(mEl) {
                  mEl.querySelector('#cp-cred').addEventListener('click', () => {
                    copyText(`Username: ${res.username}\nPassword: ${res.generated_password || '-'}\nPIN Pemulihan: ${res.generated_pin || '-'}`, 'Kredensial disalin!');
                  });
                }
              });
            }
            onSaved();
          } catch (err) {
            toast(err.message, 'error');
            btn.disabled = false;
            btn.textContent = 'Simpan ke Google Sheets';
          }
        });
      }
    });
  }

  function openAdminUploadModal(modul, onDone) {
    let parsedRows = [];
    openModal({
      title: `Upload Massal (${modul})`,
      maxWidth: 'max-w-xl',
      bodyHtml: `
        <div class="space-y-3">
          <input id="adm-up-file" type="file" accept=".xlsx,.xls,.csv" class="input-base" />
          <div id="adm-up-prev" class="text-xs text-muted">Pilih file template Excel/CSV yang sudah diisi.</div>
          <button type="button" id="adm-up-go" class="btn-base btn-primary w-full" disabled>Unggah ke Google Sheets</button>
        </div>
      `,
      onMount(el, close) {
        const prev = el.querySelector('#adm-up-prev');
        const go = el.querySelector('#adm-up-go');
        el.querySelector('#adm-up-file').addEventListener('change', async (e) => {
          const file = e.target.files[0];
          if (!file) return;
          parsedRows = await parseExcelFile(file);
          prev.innerHTML = `<div class="rounded-lg bg-subtle p-3">Terbaca <strong>${parsedRows.length} baris</strong>. Klik unggah untuk validasi server &amp; simpan.</div>`;
          go.disabled = parsedRows.length === 0;
        });
        go.addEventListener('click', async () => {
          go.disabled = true;
          go.textContent = 'Memproses...';
          try {
            const res = await callApi('admin.masterUpload', { modul, rows: parsedRows });
            toast(`Upload berhasil (${res.inserted || 0} ditambahkan).`, 'success');
            close();
            onDone();
          } catch (err) {
            toast(err.message, 'error');
            go.disabled = false;
            go.textContent = 'Unggah ke Google Sheets';
          }
        });
      }
    });
  }

  async function renderTickets(slot) {
    slot.innerHTML = `<div class="card-shell p-6 text-sm text-muted">Memuat tiket pengajuan...</div>`;
    try {
      const res = await callApi('admin.masterList', { modul: 'pengajuan_perbaikan', sort: 'za' });
      slot.innerHTML = `
        <div class="card-shell p-5 space-y-4">
          <h2 class="text-lg font-bold text-ink">Tiket Pengajuan Perbaikan &amp; Reset Akun Guru</h2>
          ${res.items.length === 0 ? `<p class="text-sm text-muted">Tidak ada tiket pengajuan.</p>` : `
            <div class="space-y-3">
              ${res.items.map((t) => `
                <div class="rounded-xl border border-line p-4 flex flex-wrap justify-between gap-3 text-xs sm:text-sm">
                  <div class="space-y-1">
                    <div class="font-bold text-ink">${esc(t.jenis_masalah)} <span class="font-normal text-muted">oleh ${esc(t.nama_guru)}</span></div>
                    <div class="text-xs text-muted">Target: ${esc(t.nama_siswa)} (${esc(t.nis)}) &bull; Lama: ${esc(t.data_lama)} &rarr; Usulan: <strong class="text-ink">${esc(t.data_usulan)}</strong></div>
                    ${t.catatan_guru ? `<div class="text-xs text-muted">Catatan: ${esc(t.catatan_guru)}</div>` : ''}
                  </div>
                  <div class="flex items-center gap-2">
                    ${t.status === 'Pending' ? `
                      <button type="button" data-res="${esc(t.id_tiket)}" data-st="Disetujui" class="btn-base btn-primary !min-h-[34px] text-xs">Setujui &amp; Terapkan</button>
                      <button type="button" data-res="${esc(t.id_tiket)}" data-st="Ditolak" class="btn-base btn-danger !min-h-[34px] text-xs">Tolak</button>
                    ` : `<span class="px-2.5 py-1 rounded-full text-xs font-semibold ${t.status === 'Disetujui' ? 'badge-aman' : 'badge-remedial'}">${esc(t.status)}</span>`}
                  </div>
                </div>
              `).join('')}
            </div>
          `}
        </div>
      `;

      slot.querySelectorAll('[data-res]').forEach((b) => {
        b.addEventListener('click', async () => {
          const respon = prompt(`Catatan untuk keputusan "${b.dataset.st}" (opsional):`) || '';
          try {
            const out = await callApi('admin.resolveTicket', {
              id_tiket: b.dataset.res,
              status: b.dataset.st,
              respon_admin: respon
            });
            toast(`Tiket ${b.dataset.st}.`, 'success');
            if (out.temp_password) {
              copyText(`Username: ${out.username}\nPassword Sementara: ${out.temp_password}`, `Password sementara (${out.temp_password}) disalin!`);
            }
            renderTickets(slot);
          } catch (err) { toast(err.message, 'error'); }
        });
      });
    } catch (err) {
      slot.innerHTML = `<div class="card-shell p-5 text-red-600 text-sm">${esc(err.message)}</div>`;
    }
  }

  async function renderLogs(slot) {
    slot.innerHTML = `<div class="card-shell p-6 text-sm text-muted">Memuat Log Sistem (Read-Only)...</div>`;
    try {
      const res = await callApi('admin.logs', { limit: 250 });
      slot.innerHTML = `
        <div class="card-shell p-5 space-y-4">
          <div class="flex flex-wrap justify-between items-center gap-2">
            <div>
              <h2 class="text-lg font-bold text-ink">Log Audit Sistem (Read-Only)</h2>
              <p class="text-xs text-muted">Rekam jejak keamanan permanen, tidak dapat dimodifikasi atau dihapus dari aplikasi.</p>
            </div>
            <button type="button" id="log-rekap" class="btn-base btn-outline text-xs">Download Rekap Log</button>
          </div>
          <div class="overflow-x-auto border border-line rounded-xl max-h-[65vh]">
            <table class="w-full text-left text-xs">
              <thead class="bg-subtle text-muted uppercase sticky top-0">
                <tr><th class="px-3 py-2.5">Waktu</th><th class="px-3 py-2.5">Role</th><th class="px-3 py-2.5">Aksi</th><th class="px-3 py-2.5">Modul</th><th class="px-3 py-2.5">Detail</th></tr>
              </thead>
              <tbody class="divide-y divide-line">
                ${res.items.map((l) => `
                  <tr>
                    <td class="px-3 py-2 font-mono whitespace-nowrap text-muted">${esc(formatDate(l.timestamp))}</td>
                    <td class="px-3 py-2 uppercase font-semibold">${esc(l.role)}</td>
                    <td class="px-3 py-2 font-mono">${esc(l.aksi)}</td>
                    <td class="px-3 py-2">${esc(l.modul)}</td>
                    <td class="px-3 py-2 text-ink">${esc(l.detail)}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;
      slot.querySelector('#log-rekap').addEventListener('click', () => downloadRekapExcel('Log_Sistem', res.items));
    } catch (err) {
      slot.innerHTML = `<div class="card-shell p-5 text-red-600 text-sm">${esc(err.message)}</div>`;
    }
  }

  renderShell();
}

function mCard(label, val, cls = 'text-ink') {
  return `<div class="card-shell p-4"><div class="text-xs text-muted">${esc(label)}</div><div class="text-2xl font-bold tabular-nums mt-1 ${cls}">${esc(val)}</div></div>`;
}