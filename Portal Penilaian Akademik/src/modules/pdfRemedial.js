import { toast } from '../core/utils.js';

export async function downloadRemedialPdf(siswa, mapelItem, publicConfig = {}) {
  toast('Menyiapkan dokumen PDF Bukti Remedial...', 'info');
  const { jsPDF } = await import('jspdf');

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const schoolName = publicConfig.school_name || 'PORTAL PENILAIAN AKADEMIK';
  const schoolAddress = publicConfig.school_address || '';
  const signerLabel = publicConfig.pdf_signer_label || 'Guru Mata Pelajaran';
  const verifyCode = `REM-${String(siswa.nis).slice(-4)}-${String(mapelItem.id_nilai || '000').slice(-4)}-${Date.now().toString(36).toUpperCase()}`;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text(schoolName.toUpperCase(), 105, 18, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  if (schoolAddress) doc.text(schoolAddress, 105, 24, { align: 'center' });
  doc.setLineWidth(0.6);
  doc.line(18, 28, 192, 28);
  doc.setLineWidth(0.2);
  doc.line(18, 29.2, 192, 29.2);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12.5);
  doc.text('LEMBAR BUKTI & PENGAJUAN REMEDIAL SISWA', 105, 40, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(`Tahun Ajaran: ${siswa.tahun_ajaran || publicConfig.academic_year || '-'}`, 105, 46, { align: 'center' });

  let y = 58;
  const rows = [
    ['Nama Siswa', siswa.nama_lengkap],
    ['NIS', siswa.nis],
    ['Kelas', siswa.nama_kelas],
    ['Mata Pelajaran', `${mapelItem.nama_mapel} (${mapelItem.jenis_ujian || 'Penilaian'})`],
    ['Guru Pengampu', mapelItem.nama_guru || '-'],
    ['Nilai KKM', String(mapelItem.kkm)],
    ['Nilai Diperoleh', `${mapelItem.nilai_akhir} (Status: ${mapelItem.status_kkm})`]
  ];
  if (mapelItem.nilai_remedial !== null && mapelItem.nilai_remedial !== undefined && mapelItem.nilai_remedial !== '') {
    rows.push(['Nilai Setelah Remedial', String(mapelItem.nilai_remedial)]);
  }

  rows.forEach(([label, val]) => {
    doc.setFont('helvetica', 'bold');
    doc.text(label, 22, y);
    doc.setFont('helvetica', 'normal');
    doc.text(`:  ${val}`, 70, y);
    y += 7.5;
  });

  const detailEntries = Object.entries(mapelItem.detail_komponen || {});
  if (detailEntries.length > 0) {
    y += 4;
    doc.setFont('helvetica', 'bold');
    doc.text('Rincian Komponen Penilaian:', 22, y);
    y += 6;
    doc.setFont('helvetica', 'normal');
    detailEntries.forEach(([k, v]) => {
      doc.text(`- ${k}`, 26, y);
      doc.text(String(v), 120, y);
      y += 6;
    });
  }

  y += 6;
  doc.setDrawColor(180);
  doc.rect(20, y, 170, 34);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('Pernyataan Perbaikan Nilai / Catatan Pelaksanaan Remedial:', 24, y + 7);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  const statement =
    'Saya yang bertanda tangan di bawah ini mengajukan perbaikan nilai (remedial) sesuai arahan guru mata pelajaran. ' +
    (mapelItem.catatan ? `Catatan Guru: ${mapelItem.catatan}` : 'Bukti pengerjaan remedial dilampirkan bersama dokumen ini.');
  doc.text(doc.splitTextToSize(statement, 162), 24, y + 14);

  y += 48;
  const tgl = new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
  doc.text(`Dicetak pada: ${tgl}`, 130, y);
  y += 8;
  doc.text('Siswa Yang Bersangkutan,', 28, y);
  doc.text(signerLabel + ',', 130, y);
  y += 24;
  doc.setFont('helvetica', 'bold');
  doc.text(siswa.nama_lengkap, 28, y);
  doc.text(mapelItem.nama_guru || '_______________________', 130, y);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(110);
  doc.text(`Kode Verifikasi Dokumen: ${verifyCode} | Lampirkan PDF ini saat menghubungi guru via WhatsApp.`, 105, 284, { align: 'center' });

  const safeNama = String(siswa.nama_lengkap).replace(/[^a-zA-Z0-9]/g, '_');
  const safeMapel = String(mapelItem.nama_mapel).replace(/[^a-zA-Z0-9]/g, '_');
  doc.save(`Bukti_Remedial_${safeNama}_${safeMapel}.pdf`);
  toast('PDF tersimpan! Silakan lampirkan saat mengirim pesan WhatsApp ke guru.', 'success');
}