import { toast } from '../core/utils.js';

export const TEMPLATE_SPEC = {
  akun: {
    filename: 'Template_Master_Akun.xlsx',
    headers: ['username', 'password', 'role', 'nama_guru', 'pin_pemulihan'],
    sample: ['guru.contoh', 'Rahasia123', 'guru', 'Budi Santoso, S.Kom', '123456']
  },
  guru_mapel: {
    filename: 'Template_Master_Guru_Mapel.xlsx',
    headers: ['nip', 'nama_lengkap', 'sapaan', 'no_wa'],
    sample: ['198801012015011001', 'Budi Santoso, S.Kom', 'Pak', '6281234567890']
  },
  kelas: {
    filename: 'Template_Master_Kelas.xlsx',
    headers: ['nama_kelas', 'tingkat', 'tahun_ajaran'],
    sample: ['VIII-A', 'VIII', '2026/2027 - Ganjil']
  },
  siswa: {
    filename: 'Template_Master_Siswa.xlsx',
    headers: ['nis', 'nama_lengkap', 'nama_kelas'],
    sample: ['2026001', 'Alya Ramadhani', 'VIII-A']
  },
  mata_pelajaran: {
    filename: 'Template_Master_Mata_Pelajaran.xlsx',
    headers: ['nama_mapel', 'jenis_ujian', 'nama_guru', 'kkm', 'tipe_card', 'mode_nilai', 'komponen'],
    sample: ['Informatika', 'Ujian Akhir Semester', 'Budi Santoso, S.Kom', '75', 'detail', 'kelompok', 'Pembuatan Slide|Slide|Presentasi']
  }
};

export async function downloadTemplateExcel(modul, dynamicConfig = null) {
  const XLSX = await import('xlsx');
  let aoa = [];
  let filename = `Template_${modul}.xlsx`;

  if (modul === 'nilai' && dynamicConfig) {
    const { mapel, siswaList, namaKelas } = dynamicConfig;
    const komponen = Array.isArray(mapel.komponen_list) && mapel.komponen_list.length ? mapel.komponen_list : ['Nilai Utama'];
    const headers = ['nis', 'nama_siswa', 'nama_kelompok', ...komponen, 'nilai_remedial', 'catatan'];
    aoa.push(headers);
    (siswaList || []).forEach((s) => {
      aoa.push([s.nis, s.nama_lengkap, '', ...komponen.map(() => ''), '', '']);
    });
    if (aoa.length === 1) {
      aoa.push(['2026001', 'Contoh Siswa', 'Kelompok 1', ...komponen.map(() => 85), '', 'Baik']);
    }
    const safeM = String(mapel.nama_mapel || 'Mapel').replace(/[^a-zA-Z0-9]/g, '_');
    const safeK = String(namaKelas || 'SemuaKelas').replace(/[^a-zA-Z0-9]/g, '_');
    filename = `Template_Nilai_${safeM}_${safeK}.xlsx`;
  } else {
    const spec = TEMPLATE_SPEC[modul];
    if (!spec) throw new Error('Spesifikasi template tidak ditemukan.');
    aoa = [spec.headers, spec.sample];
    filename = spec.filename;
  }

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet(aoa);
  XLSX.utils.book_append_sheet(wb, ws, 'Template');
  XLSX.writeFile(wb, filename);
  toast(`Template berhasil diunduh: ${filename}`, 'success');
}

export async function downloadRekapExcel(modul, rows) {
  if (!rows || rows.length === 0) {
    toast('Belum ada data untuk diunduh.', 'warning');
    return;
  }
  const XLSX = await import('xlsx');
  const cleanRows = rows.map((r) => {
    const copy = {};
    Object.entries(r).forEach(([k, v]) => {
      if (k.startsWith('_')) return;
      if (v && typeof v === 'object') copy[k] = JSON.stringify(v);
      else copy[k] = v;
    });
    return copy;
  });

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(cleanRows);
  XLSX.utils.book_append_sheet(wb, ws, 'Rekap');
  const stamp = new Date().toISOString().slice(0, 10);
  const filename = `Rekap_${modul}_${stamp}.xlsx`;
  XLSX.writeFile(wb, filename);
  toast(`Rekap berhasil diunduh (${rows.length} baris).`, 'success');
}

export async function parseExcelFile(file) {
  const XLSX = await import('xlsx');
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { type: 'array', raw: false });
  const firstSheet = wb.Sheets[wb.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json(firstSheet, { defval: '' });
  return rows.filter((r) => Object.values(r).some((v) => String(v).trim() !== ''));
}