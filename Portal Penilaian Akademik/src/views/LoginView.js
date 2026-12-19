import { callApi, setSession } from '../core/api.js';
import { openModal } from '../components/Modal.js';
import { startIdleWatcher } from '../core/theme.js';
import { copyText, esc, getClientId, renderPasswordInput, toast } from '../core/utils.js';
export function renderLoginView(container) {
  const isExpired = window.location.hash.includes('expired=1');

  container.innerHTML = `
    <section class="max-w-md mx-auto w-full px-4 py-10 sm:py-16 animate-enter">
      <div class="card-shell p-6 sm:p-7 space-y-5">
        <div>
          <a href="#/" class="text-xs text-accent font-medium hover:underline">&larr; Kembali ke Pencarian Siswa</a>
          <h1 class="text-2xl font-bold text-ink mt-2">Masuk Akun Pendidik</h1>
          <p class="text-xs text-muted mt-1">Khusus <strong>Superadmin</strong> dan <strong>Guru Mata Pelajaran</strong>.</p>
        </div>

        ${isExpired ? `
          <div class="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-200">
            Sesi login Anda telah berakhir. Silakan masuk kembali.
          </div>
        ` : ''}

        <form id="login-form" class="space-y-4">
          <div>
            <label for="login-user" class="block text-xs font-semibold text-muted mb-1.5">Username</label>
            <input id="login-user" type="text" class="input-base" autocomplete="username" required />
          </div>

          <div>
            <label for="login-pass" class="block text-xs font-semibold text-muted mb-1.5">Password</label>
            ${renderPasswordInput({
              id: 'login-pass',
              autocomplete: 'current-password',
              required: true
            })}
          </div>

          <div class="flex items-center justify-end">
            <button type="button" id="btn-forget" class="text-xs font-medium text-accent hover:underline">
              Forget Password?
            </button>
          </div>

          <button type="submit" id="login-submit" class="btn-base btn-primary w-full">
            Masuk
          </button>
        </form>
      </div>
    </section>
  `;

  const passInput = container.querySelector('#login-pass');
  const toggleBtn = container.querySelector('#toggle-pass');

  container.querySelector('#btn-forget').addEventListener('click', openForgetPasswordTicket);

  container.querySelector('#login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = container.querySelector('#login-submit');
    const username = container.querySelector('#login-user').value.trim();
    const password = passInput.value;

    btn.disabled = true;
    btn.textContent = 'Memverifikasi...';
    try {
      const data = await callApi('auth.login', { username, password });
      setSession(data);
      startIdleWatcher();
      toast(`Selamat datang, ${data.user.nama_lengkap}!`, 'success');

      if (data.user.wajib_ganti_pw) {
        openForceChangePwModal(password, () => {
          window.location.hash = data.user.role === 'superadmin' ? '#/superadmin' : '#/guru';
        });
      } else {
        window.location.hash = data.user.role === 'superadmin' ? '#/superadmin' : '#/guru';
      }
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      btn.disabled = false;
      btn.textContent = 'Masuk';
    }
  });
}

export function openForceChangePwModal(currentPw, onDone) {
  openModal({
    title: 'Wajib Ganti Password Baru',
    maxWidth: 'max-w-md',
    bodyHtml: `
      <p class="text-xs text-muted">Anda masuk menggunakan password sementara/awal. Demi keamanan, segera buat password baru minimal 6 karakter.</p>
      <form id="force-pw-form" class="space-y-3">
        <div>
          <label for="new-pw-1" class="block text-xs font-semibold text-muted mb-1">Password Baru</label>
          ${renderPasswordInput({
            id: 'new-pw-1',
            autocomplete: 'new-password',
            placeholder: 'Minimal 6 karakter',
            minlength: 6,
            required: true
          })}
        </div>
        <div>
          <label for="new-pw-2" class="block text-xs font-semibold text-muted mb-1">Konfirmasi Password Baru</label>
          ${renderPasswordInput({
            id: 'new-pw-2',
            autocomplete: 'new-password',
            placeholder: 'Ulangi password baru',
            minlength: 6,
            required: true
          })}
        </div>
        <button type="submit" id="save-new-pw" class="btn-base btn-primary w-full">Simpan Password Baru</button>
      </form>
    `,
    onMount(el, close) {
      el.querySelector('#force-pw-form').addEventListener('submit', async (ev) => {
        ev.preventDefault();
        const p1 = el.querySelector('#new-pw-1').value;
        const p2 = el.querySelector('#new-pw-2').value;
        if (p1 !== p2) {
          toast('Konfirmasi password baru tidak cocok.', 'error');
          return;
        }
        const btn = el.querySelector('#save-new-pw');
        btn.disabled = true;
        try {
          await callApi('auth.changePassword', { old_password: currentPw, new_password: p1 });
          toast('Password baru berhasil disimpan.', 'success');
          close();
          if (onDone) onDone();
        } catch (err) {
          toast(err.message, 'error');
          btn.disabled = false;
        }
      });
    }
  });
}

function openForgetPasswordTicket() {
  openModal({
    title: 'Tiket Pemulihan Akun (Forget Password)',
    maxWidth: 'max-w-lg',
    bodyHtml: `
      <div id="rec-step-1" class="space-y-3">
        <p class="text-xs text-muted">Masukkan <strong>Nama Lengkap</strong> Anda sesuai data sekolah untuk verifikasi tahap pertama. <em>(Pemulihan Superadmin terkunci dari web publik).</em></p>
        <div>
          <label class="block text-xs font-semibold text-muted mb-1">Nama Lengkap</label>
          <input id="rec-nama" type="text" class="input-base" placeholder="Contoh: Budi Santoso, S.Kom" required />
        </div>
        <button type="button" id="rec-verify-name" class="btn-base btn-primary w-full">Verifikasi Nama Lengkap</button>
      </div>

      <div id="rec-step-2" class="hidden space-y-4"></div>
      <div id="rec-step-3" class="hidden space-y-4"></div>
    `,
    onMount(el) {
      let verifiedGuru = null;

      el.querySelector('#rec-verify-name').addEventListener('click', async (ev) => {
        const nama = el.querySelector('#rec-nama').value.trim();
        if (nama.length < 3) return toast('Isi nama lengkap minimal 3 karakter.', 'warning');
        const btn = ev.currentTarget;
        btn.disabled = true;
        btn.textContent = 'Memverifikasi...';
        try {
          verifiedGuru = await callApi('auth.recoverStep1', { nama_lengkap: nama, client_id: getClientId() });
          el.querySelector('#rec-step-1').classList.add('hidden');
          renderStep2();
        } catch (err) {
          toast(err.message, 'error');
          btn.disabled = false;
          btn.textContent = 'Verifikasi Nama Lengkap';
        }
      });

      function renderStep2() {
        const s2 = el.querySelector('#rec-step-2');
        s2.classList.remove('hidden');
        s2.innerHTML = `
          <div class="rounded-xl bg-accent-soft text-accent px-3.5 py-2.5 text-xs font-medium">
            Terverifikasi: <strong>${esc(verifiedGuru.nama_lengkap)}</strong>
          </div>

          <div>
            <label class="block text-xs font-semibold text-muted mb-1.5">Pilih yang Masih Anda Ingat</label>
            <select id="rec-opsi" class="input-base">
              <option value="username">Saya ingat Username</option>
              <option value="password">Saya ingat Password</option>
              <option value="lupa">Lupa Keduanya</option>
            </select>
          </div>

          <div id="rec-dynamic-field">
            <label class="block text-xs font-semibold text-muted mb-1">Masukkan Username Anda</label>
            <input id="rec-val" type="text" class="input-base" placeholder="Ketik username sesuai database" />
          </div>

          <div>
            <label class="block text-xs font-semibold text-muted mb-1">Verifikasi Kepemilikan (PIN 6 Digit atau 4 Digit Terakhir No. WA)</label>
            <input id="rec-second" type="text" class="input-base font-mono" placeholder="Contoh: 7890 atau PIN 6 digit (kosongkan jika lupa total)" />
            <p class="text-[11px] text-muted mt-1">Jika Anda memilih "Lupa Keduanya" tanpa PIN/WA, tiket reset otomatis diteruskan ke Superadmin.</p>
          </div>

          <button type="button" id="rec-finish" class="btn-base btn-primary w-full">Selesai</button>
        `;

        const opsiSel = s2.querySelector('#rec-opsi');
        const dyn = s2.querySelector('#rec-dynamic-field');
        opsiSel.addEventListener('change', () => {
          const v = opsiSel.value;
          if (v === 'username') {
            dyn.innerHTML = `<label class="block text-xs font-semibold text-muted mb-1">Masukkan Username Anda</label><input id="rec-val" type="text" class="input-base" placeholder="Ketik username sesuai database" />`;
          } else if (v === 'password') {
            dyn.innerHTML = `
              <label for="rec-val" class="block text-xs font-semibold text-muted mb-1">Masukkan Password Anda</label>
              ${renderPasswordInput({
                id: 'rec-val',
                autocomplete: 'current-password',
                placeholder: 'Ketik password sesuai database'
              })}
            `;
          } else {
            dyn.innerHTML = '';
          }
        });

        s2.querySelector('#rec-finish').addEventListener('click', async (ev) => {
          const b = ev.currentTarget;
          const opsi = opsiSel.value;
          const val = s2.querySelector('#rec-val')?.value || '';
          const sec = s2.querySelector('#rec-second').value.trim();

          b.disabled = true;
          b.textContent = 'Memproses...';
          try {
            const res = await callApi('auth.recoverStep2', {
              id_guru: verifiedGuru.id_guru,
              nama_lengkap: verifiedGuru.nama_lengkap,
              ingat_opsi: opsi,
              input_username: opsi === 'username' ? val.trim() : '',
              input_password: opsi === 'password' ? val : '',
              verifikasi_kedua: sec
            });

            s2.classList.add('hidden');
            const s3 = el.querySelector('#rec-step-3');
            s3.classList.remove('hidden');

            if (res.mode === 'TEMP_PASSWORD') {
              s3.innerHTML = `
                <div class="rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-4 space-y-3">
                  <p class="text-xs font-semibold text-emerald-700 dark:text-emerald-300">${esc(res.message)}</p>
                  <div class="rounded-lg bg-surface border border-line p-3 space-y-2 font-mono text-sm">
                    <div class="flex justify-between gap-2"><span class="text-muted">Username:</span><strong id="cp-u">${esc(res.username)}</strong></div>
                    <div class="flex justify-between gap-2"><span class="text-muted">Password Sementara:</span><strong id="cp-p">${esc(res.temp_password)}</strong></div>
                  </div>
                  <div class="grid grid-cols-2 gap-2">
                    <button type="button" id="btn-cp-u" class="btn-base btn-outline text-xs">Salin Username</button>
                    <button type="button" id="btn-cp-p" class="btn-base btn-primary text-xs">Salin Password</button>
                  </div>
                </div>
              `;
              s3.querySelector('#btn-cp-u').addEventListener('click', () => copyText(res.username, 'Username disalin'));
              s3.querySelector('#btn-cp-p').addEventListener('click', () => copyText(res.temp_password, 'Password sementara disalin'));
            } else {
              s3.innerHTML = `
                <div class="rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm text-amber-800 dark:text-amber-200 space-y-1">
                  <div class="font-bold">Tiket Reset Terkirim (${esc(res.id_tiket)})</div>
                  <p class="text-xs">${esc(res.message)}</p>
                </div>
              `;
            }
          } catch (err) {
            toast(err.message, 'error');
            b.disabled = false;
            b.textContent = 'Selesai';
          }
        });
      }
    }
  });
}