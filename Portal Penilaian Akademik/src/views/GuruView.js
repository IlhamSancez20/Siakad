import { callApi, getSession } from '../core/api.js';
import { openModal, openPurgeModal } from '../components/Modal.js';
import { downloadRekapExcel, downloadTemplateExcel, parseExcelFile } from '../modules/excelHandler.js';
import { esc, formatDate, toast } from '../core/utils.js';

export async function renderGuruView(container) {
  const session = getSession();
  if (!session || session.user?.role !== 'guru') {
    window.location.hash = '#/login';
    return;
  }

  container.innerHTML = `<div class="max-w-[1560px] mx-auto w-full px-4 sm:px-6 py-8 text-sm text-muted">Memuat ruang kerja Guru Mapel...</div>`;

  let onboard;
  try {
    onboard = await callApi('guru.checkOnboarding', {}, { cacheKey: 'guru_onboard_' + session.user.ref_id_guru });
  } catch (err) {
    container.innerHTML = `<div class="max-w-xl mx-auto p-6 text-red-600 text-sm">${esc(err.message)}</div>`;
    return;
  }

  if (onboard.needs_onboarding) {
    renderOnboardingScreen(container, onboard.all_kelas, () => renderGuruView(container));
    return;
  }

  let activeTab = 'dashboard';
  let stateNilai = { items: [], referensi: { kelas: [], mapel: [], siswa: [] }, search: '', id_kelas: '', id_mapel: '', status_kkm: '', sort: 'az' };

  function renderShell() {
    container.innerHTML = `
      <div class="max-w-[1560px] mx-auto w-full px-4 sm:px-6 py-6 grid grid-cols-1 lg:grid-cols-[240px_1fr] gap-6 animate-enter">
        <aside class="card-shell p-3 h-fit flex lg:flex-col gap-1.5 overflow-x-auto">
          <div class="hidden lg:block px-3 py-2 mb-1 border-b border-line">
            <div class="text-xs text-muted">Guru Mata Pelajaran</div>
            <div class="font-bold text-sm text-ink truncate">${esc(session.user.nama_lengkap)}</div>
          </div>
          ${navBtn('dashboard', 'Dashboard')}
          ${navBtn('nilai', 'Master Nilai')}
          ${navBtn('pengajuan', 'Pengajuan Data')}
          <button type="button" id="btn-atur-kelas" class="btn-base btn-outline lg:mt-4 !justify-start text-xs shrink-0">
            Ubah Kelas Ampuan
          </button>
        </aside>

        <section id="guru-content" class="min-w-0 space-y-5"></section>
      </div>
    `;

    container.querySelectorAll('.guru-nav').forEach((b) => {
      b.addEventListener('click', () => {
        activeTab = b.dataset.tab;
        renderShell();
      });
    });

    container.querySelector('#btn-atur-kelas').addEventListener('click', () => {
      renderOnboardingScreen(container, onboard.all_kelas, () => renderGuruView(container), onboard.assigned_kelas_ids);
    });

    const slot = container.querySelector('#guru-content');
    if (activeTab === 'dashboard') loadDashboard(slot);
    else if (activeTab === 'nilai') loadMasterNilai(slot);
    else loadTickets(slot);
  }

  function navBtn(tab, label) {
    return `<button type="button" data-tab="${tab}" class="guru-nav btn-base !justify-start shrink-0 text-xs sm:text-sm ${activeTab === tab ? 'btn-primary' : 'btn-outline'}">${label}</button>`;
  }

  async function loadDashboard(slot) {
    slot.innerHTML = `<div class="card-shell p-6 text-sm text-muted">Memuat statistik kelas ampuan...</div>`;
    try {
      const data = await callApi('guru.dashboard', {}, { cacheKey: 'guru_dash_' + session.user.ref_id_guru });
      const m = data.metrik;
      slot.innerHTML = `
        <div class="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
          ${metricCard('Kelas Aktif', m.jumlah_kelas_aktif)}
          ${metricCard('Siswa Aktif', m.jumlah_siswa_aktif)}
          ${metricCard('Sudah Diinput', m.jumlah_sudah_diinput, 'text-accent')}
          ${metricCard('Belum Diinput', m.jumlah_belum_diinput)}
          ${metricCard('Siswa Aman', m.jumlah_aman, 'text-emerald-600 dark:text-emerald-400')}
          ${metricCard('Perlu Remedial', m.jumlah_remedial, 'text-red-600 dark:text-red-400')}
        </div>

        <div class="card-shell p-5 space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <h2 class="font-bold text-ink">Realtime Bar Aman &amp; Remedial per Kelas</h2>
            <span class="text-xs text-muted">Diperbarui otomatis setiap penyimpanan nilai</span>
          </div>
          ${data.bar_per_kelas.length === 0 ? `<p class="text-sm text-muted">Belum ada data kelas.</p>` : `
            <div class="space-y-3.5">
              ${data.bar_per_kelas.map((k) => `
                <div class="space-y-1.5">
                  <div class="flex flex-wrap justify-between text-xs gap-2">
                    <span class="font-semibold text-ink">${esc(k.nama_kelas)} <span class="text-muted font-normal">(${esc(k.jumlah_siswa)} siswa • ${esc(k.sudah_diinput)} nilai masuk)</span></span>
                    <span class="font-mono tabular-nums">
                      <span class="text-emerald-600 dark:text-emerald-400">${esc(k.jumlah_aman)} Aman (${esc(k.persen_aman)}%)</span> &bull;
                      <span class="text-red-600 dark:text-red-400">${esc(k.jumlah_remedial)} Remedial (${esc(k.persen_remedial)}%)</span>
                    </span>
                  </div>
                  <div class="h-3 w-full rounded-full bg-subtle overflow-hidden flex">
                    <div class="h-full bg-emerald-600 transition-all duration-500" style="width:${k.persen_aman}%"></div>
                    <div class="h-full bg-red-500 transition-all duration-500" style="width:${k.persen_remedial}%"></div>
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

  async function loadMasterNilai(slot) {
    slot.innerHTML = `<div class="card-shell p-6 text-sm text-muted">Memuat Master Nilai...</div>`;
    try {
      const res = await callApi(
        'guru.nilaiList',
        {
          search: stateNilai.search,
          sort: stateNilai.sort,
          filters: { id_kelas: stateNilai.id_kelas, id_mapel: stateNilai.id_mapel, status_kkm: stateNilai.status_kkm }
        },
        { cacheKey: 'guru_nilai_' + session.user.ref_id_guru }
      );
      stateNilai.items = res.items;
      stateNilai.referensi = res.referensi;
      renderNilaiTable(slot);
    } catch (err) {
      slot.innerHTML = `<div class="card-shell p-5 text-red-600 text-sm">${esc(err.message)}</div>`;
    }
  }

  function renderNilaiTable(slot) {
    const { kelas, mapel } = stateNilai.referensi;
    slot.innerHTML = `
      <div class="card-shell p-4 sm:p-5 space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 class="text-lg font-bold text-ink">Master Nilai Kelas Ampuan</h2>
            <p class="text-xs text-muted">Daftar siswa, kelas, &amp; komponen nilai ditarik otomatis dari database.</p>
          </div>
          <div class="flex flex-wrap gap-2">
            <button type="button" id="g-add-nilai" class="btn-base btn-primary text-xs">+ Input Nilai</button>
            <button type="button" id="g-dl-tpl" class="btn-base btn-outline text-xs">Template Nilai</button>
            <button type="button" id="g-upload" class="btn-base btn-outline text-xs">Upload Excel</button>
            <button type="button" id="g-rekap" class="btn-base btn-outline text-xs">Download Rekap</button>
            <button type="button" id="g-purge" class="btn-base btn-danger text-xs">Hapus Semua</button>
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          <input id="g-search" class="input-base text-xs" placeholder="Cari Nama / NIS / Kelas / Nilai..." value="${esc(stateNilai.search)}" />
          <select id="g-f-kelas" class="input-base text-xs">
            <option value="">Semua Kelas Ampuan</option>
            ${kelas.map((k) => `<option value="${esc(k.id_kelas)}" ${stateNilai.id_kelas === k.id_kelas ? 'selected' : ''}>${esc(k.nama_kelas)}</option>`).join('')}
          </select>
          <select id="g-f-mapel" class="input-base text-xs">
            <option value="">Semua Mapel Ampuan</option>
            ${mapel.map((m) => `<option value="${esc(m.id_mapel)}" ${stateNilai.id_mapel === m.id_mapel ? 'selected' : ''}>${esc(m.nama_mapel)} (${esc(m.jenis_ujian)})</option>`).join('')}
          </select>
          <select id="g-f-status" class="input-base text-xs">
            <option value="">Semua Status</option>
            <option value="Aman" ${stateNilai.status_kkm === 'Aman' ? 'selected' : ''}>Aman</option>
            <option value="Remedial" ${stateNilai.status_kkm === 'Remedial' ? 'selected' : ''}>Remedial</option>
          </select>
          <select id="g-sort" class="input-base text-xs">
            <option value="az" ${stateNilai.sort === 'az' ? 'selected' : ''}>Urut A - Z</option>
            <option value="za" ${stateNilai.sort === 'za' ? 'selected' : ''}>Urut Z - A</option>
          </select>
        </div>

        <div class="overflow-x-auto border border-line rounded-xl">
          <table class="w-full text-left text-xs sm:text-sm">
            <thead class="bg-subtle text-muted text-xs uppercase">
              <tr>
                <th class="px-3.5 py-3">Siswa &amp; Kelas</th>
                <th class="px-3.5 py-3">Mata Pelajaran</th>
                <th class="px-3.5 py-3">Komponen</th>
                <th class="px-3.5 py-3 text-right">Akhir / KKM</th>
                <th class="px-3.5 py-3">Status</th>
                <th class="px-3.5 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-line">
              ${stateNilai.items.length === 0 ? `
                <tr><td colspan="6" class="px-4 py-8 text-center text-muted">Belum ada nilai yang sesuai filter.</td></tr>
              ` : stateNilai.items.map((n) => `
                <tr class="hover:bg-subtle/50">
                  <td class="px-3.5 py-3">
                    <div class="font-semibold text-ink">${esc(n.nama_siswa)}</div>
                    <div class="text-xs text-muted font-mono">${esc(n.nis)} &bull; ${esc(n.nama_kelas)} ${n.nama_kelompok ? '&bull; ' + esc(n.nama_kelompok) : ''}</div>
                  </td>
                  <td class="px-3.5 py-3">
                    <div class="font-medium text-ink">${esc(n.nama_mapel)}</div>
                    <div class="text-xs text-muted">${esc(n.jenis_ujian)}</div>
                  </td>
                  <td class="px-3.5 py-3 text-xs text-muted">
                    ${Object.entries(n.detail_komponen || {}).map(([k, v]) => `<span class="inline-block mr-2">${esc(k)}: <strong class="text-ink font-mono">${esc(v)}</strong></span>`).join('')}
                  </td>
                  <td class="px-3.5 py-3 text-right font-mono tabular-nums">
                    <div class="font-bold text-ink">${esc(n.nilai_akhir)}${n.nilai_remedial !== '' ? ` &rarr; ${esc(n.nilai_remedial)}` : ''}</div>
                    <div class="text-[11px] text-muted">KKM ${esc(n.kkm)}</div>
                  </td>
                  <td class="px-3.5 py-3">
                    <span class="text-xs font-semibold px-2.5 py-0.5 rounded-full ${n.status_kkm === 'Remedial' ? 'badge-remedial' : 'badge-aman'}">${esc(n.status_kkm)}</span>
                  </td>
                  <td class="px-3.5 py-3 text-right whitespace-nowrap space-x-1">
                    <button type="button" data-edit="${esc(n.id_nilai)}" class="btn-outline px-2.5 py-1 rounded-lg text-xs">Ubah</button>
                    <button type="button" data-ticket="${esc(n.id_siswa)}" class="btn-outline px-2.5 py-1 rounded-lg text-xs" title="Ajukan koreksi nama/kelas ke Superadmin">Ajukan</button>
                    <button type="button" data-del="${esc(n.id_nilai)}" class="btn-danger px-2.5 py-1 rounded-lg text-xs">Hapus</button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    let debounce;
    slot.querySelector('#g-search').addEventListener('input', (e) => {
      clearTimeout(debounce);
      debounce = setTimeout(() => { stateNilai.search = e.target.value; loadMasterNilai(slot); }, 350);
    });
    slot.querySelector('#g-f-kelas').addEventListener('change', (e) => { stateNilai.id_kelas = e.target.value; loadMasterNilai(slot); });
    slot.querySelector('#g-f-mapel').addEventListener('change', (e) => { stateNilai.id_mapel = e.target.value; loadMasterNilai(slot); });
    slot.querySelector('#g-f-status').addEventListener('change', (e) => { stateNilai.status_kkm = e.target.value; loadMasterNilai(slot); });
    slot.querySelector('#g-sort').addEventListener('change', (e) => { stateNilai.sort = e.target.value; loadMasterNilai(slot); });

    slot.querySelector('#g-add-nilai').addEventListener('click', () => openNilaiFormModal(null, () => loadMasterNilai(slot)));
    slot.querySelector('#g-rekap').addEventListener('click', () => downloadRekapExcel('Nilai_Guru', stateNilai.items));
    slot.querySelector('#g-dl-tpl').addEventListener('click', () => openTemplatePickerModal());
    slot.querySelector('#g-upload').addEventListener('click', () => openUploadNilaiModal(() => loadMasterNilai(slot)));
    slot.querySelector('#g-purge').addEventListener('click', () => {
      openPurgeModal({
        labelModul: 'Nilai Ampuan Anda',
        expectedPhrase: 'HAPUS SEMUA NILAI',
        onConfirm: async (confirm_text) => {
          const res = await callApi('guru.nilaiDelete', { mode: 'all_mine', confirm_text, id_kelas: stateNilai.id_kelas, id_mapel: stateNilai.id_mapel });
          toast(`${res.deleted_count} nilai dihapus. Backup tersimpan di Google Drive.`, 'success');
          loadMasterNilai(slot);
        }
      });
    });

    slot.querySelectorAll('[data-edit]').forEach((b) => {
      b.addEventListener('click', () => {
        const found = stateNilai.items.find((x) => x.id_nilai === b.dataset.edit);
        if (found) openNilaiFormModal(found, () => loadMasterNilai(slot));
      });
    });

    slot.querySelectorAll('[data-del]').forEach((b) => {
      b.addEventListener('click', async () => {
        if (!confirm('Hapus data nilai ini?')) return;
        try {
          await callApi('guru.nilaiDelete', { mode: 'single', id_nilai: b.dataset.del });
          toast('Nilai dihapus.', 'success');
          loadMasterNilai(slot);
        } catch (err) { toast(err.message, 'error'); }
      });
    });

    slot.querySelectorAll('[data-ticket]').forEach((b) => {
      b.addEventListener('click', () => openTicketModal(b.dataset.ticket));
    });
  }

  function openNilaiFormModal(existing, onSaved) {
    const { kelas, mapel, siswa } = stateNilai.referensi;
    if (mapel.length === 0) return toast('Belum ada Mata Pelajaran yang ditugaskan ke Anda oleh Superadmin.', 'warning');

    const initMapel = existing ? (mapel.find((m) => m.id_mapel === existing.id_mapel) || mapel[0]) : mapel[0];
    const initKelasId = existing ? existing.id_kelas : (kelas[0]?.id_kelas || '');

    openModal({
      title: existing ? 'Ubah Nilai Siswa' : 'Input Nilai (Individu / Kelompok)',
      maxWidth: 'max-w-xl',
      bodyHtml: `
        <form id="nilai-form" class="space-y-4">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-semibold text-muted mb-1">Mata Pelajaran / Ujian</label>
              <select id="nf-mapel" class="input-base" ${existing ? 'disabled' : ''}>
                ${mapel.map((m) => `<option value="${esc(m.id_mapel)}" ${m.id_mapel === initMapel.id_mapel ? 'selected' : ''}>${esc(m.nama_mapel)} (${esc(m.jenis_ujian)} • ${esc(m.mode_nilai)})</option>`).join('')}
              </select>
            </div>
            <div>
              <label class="block text-xs font-semibold text-muted mb-1">Kelas</label>
              <select id="nf-kelas" class="input-base" ${existing ? 'disabled' : ''}>
                ${kelas.map((k) => `<option value="${esc(k.id_kelas)}" ${k.id_kelas === initKelasId ? 'selected' : ''}>${esc(k.nama_kelas)}</option>`).join('')}
              </select>
            </div>
          </div>

          <div id="nf-siswa-box"></div>
          <div id="nf-kelompok-box"></div>
          <div id="nf-komponen-box" class="space-y-2.5"></div>

          <div class="rounded-xl bg-subtle p-3 flex items-center justify-between text-xs">
            <span class="text-muted">Pratinjau Rata-rata Otomatis (Maks 100):</span>
            <span id="nf-avg-preview" class="font-mono text-base font-bold text-ink">0</span>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-semibold text-muted mb-1">Nilai Remedial (Opsional)</label>
              <input id="nf-rem" type="number" min="0" max="100" step="0.01" class="input-base font-mono" value="${esc(existing?.nilai_remedial ?? '')}" placeholder="Kosongkan jika belum remedial" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-muted mb-1">Catatan Guru (Opsional)</label>
              <input id="nf-catatan" type="text" class="input-base" value="${esc(existing?.catatan || '')}" placeholder="Masukan untuk siswa" />
            </div>
          </div>

          <button type="submit" id="nf-submit" class="btn-base btn-primary w-full">Simpan Nilai</button>
        </form>
      `,
      onMount(el, close) {
        const selMapel = el.querySelector('#nf-mapel');
        const selKelas = el.querySelector('#nf-kelas');
        const boxSiswa = el.querySelector('#nf-siswa-box');
        const boxKel = el.querySelector('#nf-kelompok-box');
        const boxKomp = el.querySelector('#nf-komponen-box');
        const avgOut = el.querySelector('#nf-avg-preview');

        function refreshFields() {
          const curMapel = mapel.find((m) => m.id_mapel === selMapel.value) || mapel[0];
          const siswaKelas = siswa.filter((s) => s.id_kelas === selKelas.value);
          const isGroup = !existing && curMapel.mode_nilai === 'kelompok';

          if (isGroup) {
            boxSiswa.innerHTML = `
              <label class="block text-xs font-semibold text-muted mb-1">Pilih Anggota Kelompok (Centang Beberapa Siswa)</label>
              <div class="max-h-36 overflow-y-auto border border-line rounded-xl p-2.5 grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                ${siswaKelas.map((s) => `
                  <label class="flex items-center gap-2 text-xs p-1.5 rounded hover:bg-subtle cursor-pointer">
                    <input type="checkbox" class="nf-grp-chk" value="${esc(s.id_siswa)}" />
                    <span>${esc(s.nama_lengkap)} (${esc(s.nis)})</span>
                  </label>
                `).join('')}
              </div>
            `;
            boxKel.innerHTML = `
              <label class="block text-xs font-semibold text-muted mb-1">Nama Kelompok</label>
              <input id="nf-nama-kel" type="text" class="input-base" placeholder="Contoh: Kelompok 1" />
            `;
          } else {
            boxSiswa.innerHTML = `
              <label class="block text-xs font-semibold text-muted mb-1">Siswa</label>
              <select id="nf-siswa" class="input-base" ${existing ? 'disabled' : ''}>
                ${siswaKelas.map((s) => `<option value="${esc(s.id_siswa)}" ${existing?.id_siswa === s.id_siswa ? 'selected' : ''}>${esc(s.nama_lengkap)} (${esc(s.nis)})</option>`).join('')}
              </select>
            `;
            boxKel.innerHTML = existing?.nama_kelompok
              ? `<label class="block text-xs font-semibold text-muted mb-1">Nama Kelompok</label><input id="nf-nama-kel" class="input-base" value="${esc(existing.nama_kelompok)}" />`
              : '';
          }

          const keys = curMapel.komponen_list || ['Nilai Utama'];
          boxKomp.innerHTML = `
            <p class="text-xs font-semibold text-muted">Komponen Nilai (${esc(curMapel.nama_mapel)} • KKM ${esc(curMapel.kkm)})</p>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              ${keys.map((k) => `
                <div>
                  <label class="block text-xs text-muted mb-1">${esc(k)}</label>
                  <input type="number" min="0" max="100" step="0.01" data-komp="${esc(k)}" required
                         class="nf-komp-inp input-base font-mono"
                         value="${esc(existing?.detail_komponen?.[k] ?? '')}" placeholder="0 - 100" />
                </div>
              `).join('')}
            </div>
          `;

          const updatePreview = () => {
            const vals = Array.from(boxKomp.querySelectorAll('.nf-komp-inp')).map((i) => Number(i.value)).filter((n) => !isNaN(n));
            const avg = vals.length ? Math.min(100, Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 100) / 100) : 0;
            avgOut.textContent = `${avg} (${avg < curMapel.kkm ? 'Remedial' : 'Aman'})`;
          };
          boxKomp.querySelectorAll('.nf-komp-inp').forEach((i) => i.addEventListener('input', updatePreview));
          updatePreview();
        }

        selMapel.addEventListener('change', refreshFields);
        selKelas.addEventListener('change', refreshFields);
        refreshFields();

        el.querySelector('#nilai-form').addEventListener('submit', async (ev) => {
          ev.preventDefault();
          const detail_komponen = {};
          boxKomp.querySelectorAll('.nf-komp-inp').forEach((inp) => {
            detail_komponen[inp.dataset.komp] = Number(inp.value);
          });

          const grpChecked = Array.from(el.querySelectorAll('.nf-grp-chk:checked')).map((c) => c.value);
          const singleSiswa = el.querySelector('#nf-siswa')?.value || existing?.id_siswa;
          if (!existing && grpChecked.length === 0 && !singleSiswa) {
            return toast('Pilih minimal satu siswa.', 'warning');
          }

          const btn = el.querySelector('#nf-submit');
          btn.disabled = true;
          btn.textContent = 'Menyimpan...';
          try {
            await callApi(
              'guru.nilaiSave',
              {
                id_nilai: existing?.id_nilai || '',
                id_mapel: selMapel.value,
                id_siswa: grpChecked.length ? '' : singleSiswa,
                student_ids: grpChecked.length ? grpChecked : undefined,
                nama_kelompok: el.querySelector('#nf-nama-kel')?.value.trim() || '',
                detail_komponen,
                nilai_remedial: el.querySelector('#nf-rem').value,
                catatan: el.querySelector('#nf-catatan').value.trim()
              },
              { allowOfflineQueue: true }
            );
            toast('Nilai berhasil disimpan.', 'success');
            close();
            onSaved();
          } catch (err) {
            toast(err.message, 'error');
            btn.disabled = false;
            btn.textContent = 'Simpan Nilai';
          }
        });
      }
    });
  }

  function openTemplatePickerModal() {
    const { kelas, mapel, siswa } = stateNilai.referensi;
    if (!mapel.length) return toast('Belum ada mata pelajaran ampuan.', 'warning');
    openModal({
      title: 'Download Template Nilai Dinamis',
      maxWidth: 'max-w-md',
      bodyHtml: `
        <p class="text-xs text-muted">Template Excel akan otomatis diisi seluruh siswa kelas terpilih beserta kolom komponen ujiannya.</p>
        <div class="space-y-3">
          <div>
            <label class="block text-xs font-semibold text-muted mb-1">Pilih Mata Pelajaran</label>
            <select id="tpl-mapel" class="input-base">${mapel.map((m) => `<option value="${esc(m.id_mapel)}">${esc(m.nama_mapel)} (${esc(m.jenis_ujian)})</option>`).join('')}</select>
          </div>
          <div>
            <label class="block text-xs font-semibold text-muted mb-1">Pilih Kelas</label>
            <select id="tpl-kelas" class="input-base">${kelas.map((k) => `<option value="${esc(k.id_kelas)}">${esc(k.nama_kelas)}</option>`).join('')}</select>
          </div>
          <button type="button" id="tpl-go" class="btn-base btn-primary w-full">Unduh Template (.xlsx)</button>
        </div>
      `,
      onMount(el, close) {
        el.querySelector('#tpl-go').addEventListener('click', async () => {
          const m = mapel.find((x) => x.id_mapel === el.querySelector('#tpl-mapel').value);
          const k = kelas.find((x) => x.id_kelas === el.querySelector('#tpl-kelas').value);
          const list = siswa.filter((s) => s.id_kelas === k?.id_kelas);
          await downloadTemplateExcel('nilai', { mapel: m, siswaList: list, namaKelas: k?.nama_kelas });
          close();
        });
      }
    });
  }

  function openUploadNilaiModal(onDone) {
    const { mapel } = stateNilai.referensi;
    if (!mapel.length) return toast('Belum ada mapel ampuan.', 'warning');
    let parsedRows = [];

    openModal({
      title: 'Upload Template Nilai (.xlsx / .csv)',
      maxWidth: 'max-w-2xl',
      bodyHtml: `
        <div class="space-y-3">
          <div>
            <label class="block text-xs font-semibold text-muted mb-1">Target Mata Pelajaran</label>
            <select id="up-mapel" class="input-base">${mapel.map((m) => `<option value="${esc(m.id_mapel)}">${esc(m.nama_mapel)} (${esc(m.jenis_ujian)})</option>`).join('')}</select>
          </div>
          <div>
            <label class="block text-xs font-semibold text-muted mb-1">Pilih File Template Nilai</label>
            <input id="up-file" type="file" accept=".xlsx,.xls,.csv" class="input-base" />
          </div>
          <div id="up-preview" class="text-xs text-muted"></div>
          <button type="button" id="up-send" class="btn-base btn-primary w-full" disabled>Unggah ke Database</button>
        </div>
      `,
      onMount(el, close) {
        const preview = el.querySelector('#up-preview');
        const sendBtn = el.querySelector('#up-send');
        el.querySelector('#up-file').addEventListener('change', async (e) => {
          const file = e.target.files[0];
          if (!file) return;
          try {
            parsedRows = await parseExcelFile(file);
            preview.innerHTML = `<div class="rounded-lg bg-subtle p-3">Terbaca <strong>${parsedRows.length} baris</strong> siap divalidasi &amp; dikirim ke Google Sheets.</div>`;
            sendBtn.disabled = parsedRows.length === 0;
          } catch (err) {
            toast('Gagal membaca file Excel: ' + err.message, 'error');
          }
        });
        sendBtn.addEventListener('click', async () => {
          sendBtn.disabled = true;
          sendBtn.textContent = 'Mengunggah...';
          try {
            const res = await callApi('guru.nilaiUpload', {
              id_mapel: el.querySelector('#up-mapel').value,
              rows: parsedRows
            });
            toast(`Upload selesai: ${res.inserted} baru, ${res.updated} diperbarui.`, 'success');
            close();
            onDone();
          } catch (err) {
            toast(err.message, 'error');
            sendBtn.disabled = false;
            sendBtn.textContent = 'Unggah ke Database';
          }
        });
      }
    });
  }

  function openTicketModal(idSiswa) {
    const s = stateNilai.referensi.siswa.find((x) => x.id_siswa === idSiswa);
    if (!s) return;
    openModal({
      title: 'Ajukan Perbaikan Data Siswa ke Superadmin',
      maxWidth: 'max-w-md',
      bodyHtml: `
        <form id="tkt-form" class="space-y-3">
          <div class="rounded-xl bg-subtle p-3 text-xs">
            Siswa: <strong>${esc(s.nama_lengkap)}</strong> (NIS: ${esc(s.nis)} • Kelas: ${esc(s.nama_kelas)})
          </div>
          <div>
            <label class="block text-xs font-semibold text-muted mb-1">Jenis Kesalahan</label>
            <select id="tkt-jenis" class="input-base">
              <option value="Salah Nama Siswa">Salah Nama Siswa</option>
              <option value="Salah NIS">Salah NIS</option>
              <option value="Salah Kelas">Salah Kelas</option>
              <option value="Siswa Pindah/Keluar">Siswa Pindah/Keluar</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-semibold text-muted mb-1">Usulan Data yang Benar</label>
            <input id="tkt-usulan" class="input-base" placeholder="Ketik nama / NIS / nama kelas yang benar" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-muted mb-1">Catatan Tambahan</label>
            <input id="tkt-note" class="input-base" placeholder="Keterangan singkat untuk Superadmin" />
          </div>
          <button type="submit" id="tkt-send" class="btn-base btn-primary w-full">Kirim Pengajuan</button>
        </form>
      `,
      onMount(el, close) {
        el.querySelector('#tkt-form').addEventListener('submit', async (ev) => {
          ev.preventDefault();
          const btn = el.querySelector('#tkt-send');
          btn.disabled = true;
          try {
            await callApi('guru.submitTicket', {
              id_siswa: idSiswa,
              jenis_masalah: el.querySelector('#tkt-jenis').value,
              data_usulan: el.querySelector('#tkt-usulan').value.trim(),
              catatan_guru: el.querySelector('#tkt-note').value.trim()
            });
            toast('Pengajuan perbaikan berhasil dikirim ke Superadmin.', 'success');
            close();
          } catch (err) {
            toast(err.message, 'error');
            btn.disabled = false;
          }
        });
      }
    });
  }

  async function loadTickets(slot) {
    slot.innerHTML = `<div class="card-shell p-6 text-sm text-muted">Memuat riwayat pengajuan...</div>`;
    try {
      const res = await callApi('guru.listTickets');
      slot.innerHTML = `
        <div class="card-shell p-5 space-y-4">
          <h2 class="text-lg font-bold text-ink">Riwayat Pengajuan Perbaikan ke Superadmin</h2>
          ${res.items.length === 0 ? `<p class="text-sm text-muted">Belum ada pengajuan perbaikan.</p>` : `
            <div class="space-y-2.5">
              ${res.items.map((t) => `
                <div class="rounded-xl border border-line p-3.5 flex flex-wrap justify-between gap-2 text-xs sm:text-sm">
                  <div>
                    <div class="font-semibold text-ink">${esc(t.jenis_masalah)} &mdash; ${esc(t.nama_siswa)}</div>
                    <div class="text-xs text-muted mt-0.5">Lama: ${esc(t.data_lama)} &rarr; Usulan: <strong class="text-ink">${esc(t.data_usulan)}</strong></div>
                    ${t.respon_admin ? `<div class="text-xs text-accent mt-1">Respon Admin: ${esc(t.respon_admin)}</div>` : ''}
                  </div>
                  <div class="text-right">
                    <span class="px-2.5 py-0.5 rounded-full text-xs font-semibold ${t.status === 'Disetujui' ? 'badge-aman' : t.status === 'Ditolak' ? 'badge-remedial' : 'bg-subtle text-muted'}">${esc(t.status)}</span>
                    <div class="text-[11px] text-muted mt-1">${formatDate(t.created_at)}</div>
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

  renderShell();
}

function renderOnboardingScreen(container, allKelas, onSaved, preselected = []) {
  const selected = new Set(preselected);
  container.innerHTML = `
    <section class="max-w-2xl mx-auto w-full px-4 py-10 animate-enter">
      <div class="card-shell p-6 space-y-5">
        <div>
          <h1 class="text-xl font-bold text-ink">Pilih Kelas yang Anda Ampu</h1>
          <p class="text-xs text-muted mt-1">Pilihan ini tersimpan di database sehingga tidak akan diminta ulang pada login berikutnya.</p>
        </div>
        ${allKelas.length === 0 ? `<p class="text-sm text-amber-600">Belum ada data kelas aktif. Hubungi Superadmin untuk menambahkan Master Kelas.</p>` : `
          <div class="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            ${allKelas.map((k) => `
              <label class="flex items-center gap-2.5 p-3 rounded-xl border border-line hover:bg-subtle cursor-pointer text-sm">
                <input type="checkbox" class="ob-chk" value="${esc(k.id_kelas)}" ${selected.has(k.id_kelas) ? 'checked' : ''} />
                <div>
                  <div class="font-semibold text-ink">${esc(k.nama_kelas)}</div>
                  <div class="text-[11px] text-muted">Tingkat ${esc(k.tingkat)}</div>
                </div>
              </label>
            `).join('')}
          </div>
          <button type="button" id="ob-save" class="btn-base btn-primary w-full">Simpan Kelas Ampuan</button>
        `}
      </div>
    </section>
  `;

  container.querySelector('#ob-save')?.addEventListener('click', async (ev) => {
    const ids = Array.from(container.querySelectorAll('.ob-chk:checked')).map((c) => c.value);
    if (ids.length === 0) return toast('Pilih minimal 1 kelas.', 'warning');
    const btn = ev.currentTarget;
    btn.disabled = true;
    btn.textContent = 'Menyimpan...';
    try {
      await callApi('guru.saveClasses', { kelas_ids: ids });
      toast('Kelas ampuan berhasil disimpan!', 'success');
      onSaved();
    } catch (err) {
      toast(err.message, 'error');
      btn.disabled = false;
      btn.textContent = 'Simpan Kelas Ampuan';
    }
  });
}

function metricCard(label, value, colorCls = 'text-ink') {
  return `
    <div class="card-shell p-4">
      <div class="text-xs text-muted">${esc(label)}</div>
      <div class="text-2xl font-bold tabular-nums mt-1 ${colorCls}">${esc(value)}</div>
    </div>
  `;
}