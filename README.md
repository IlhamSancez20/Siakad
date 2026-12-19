<div align="center">

# SIAKAD — Portal Penilaian Akademik Siswa (SPA & PWA)

**Sistem Informasi Penilaian Akademik Modern, Cepat, Aman, Online & Offline**  
Berbasis **GitHub Pages (Frontend SPA/PWA)** dan **Google Sheets + Google Apps Script (Backend Relasional)**

[![Hosting](https://img.shields.io/badge/Hosting-GitHub%20Pages-181717?style=flat-square&logo=github)](https://pages.github.com/)
[![Backend](https://img.shields.io/badge/Backend-Google%20Apps%20Script-4285F4?style=flat-square&logo=google)](https://script.google.com/)
[![Database](https://img.shields.io/badge/Database-Google%20Sheets%20(10%20Relasional)-0F9D58?style=flat-square&logo=googlesheets)](https://sheets.google.com/)
[![Frontend](https://img.shields.io/badge/Frontend-Vite%20%2B%20Vanilla%20JS%20%2B%20Tailwind-0F6A52?style=flat-square&logo=vite)](https://vitejs.dev/)
[![PWA](https://img.shields.io/badge/Mode-Online%20%26%20Offline%20(PWA)-0F6A52?style=flat-square)](#)
[![PageSpeed](https://img.shields.io/badge/PageSpeed-Green%2095--100-10B981?style=flat-square)](#)

### Pilih Bahasa / Choose Language / 选择语言

**[Bahasa Indonesia](#lang-id)** &nbsp;|&nbsp; **[English](#lang-en)** &nbsp;|&nbsp; **[中文 (简体)](#lang-zh)**

</div>

---

<a id="lang-id"></a>

# Bahasa Indonesia

## 1. Latar Belakang, Masalah, dan Tujuan

### A. Latar Belakang
Di banyak satuan pendidikan, pengelolaan penilaian akademik siswa—mulai dari pencatatan nilai ujian harian, ujian akhir semester, proyek kelompok, hingga tindak lanjut remedial—masih berjalan secara manual, terpisah-pisah di berbagai berkas, atau bergantung pada sistem berbayar dengan biaya sewa server yang tinggi. Kondisi ini menyulitkan guru saat merekap nilai multi-komponen, memperlambat transparansi hasil belajar kepada siswa maupun orang tua, serta rawan menimbulkan kesalahan pengetikan dan kehilangan data.

Hadirnya **SIAKAD — Portal Penilaian Akademik** menjawab kebutuhan sekolah akan sistem digital modern yang **100% gratis infrastruktur** (memanfaatkan GitHub Pages dan Google Sheets), namun tetap dibangun dengan standar rekayasa perangkat lunak profesional: terstruktur relasional, aman berlapis, cepat diakses (PageSpeed hijau), dapat digunakan saat **online maupun offline**, serta adaptif di berbagai perangkat kelas modern.

### B. Identifikasi Masalah
1. **Pencatatan Manual & Terfragmentasi:** Data siswa, kelas, mata pelajaran, guru, dan nilai tidak saling terhubung; perubahan nama atau kelas siswa harus diedit ulang di banyak file.
2. **Kompleksitas Penilaian Modern:** Jenis ujian sangat beragam (Ujian Harian, UAS, TKA, Nilai Rapor, Proyek Individu maupun Kelompok) dengan banyak komponen penilaian (misalnya Pembuatan Slide, Slide, dan Presentasi) yang sulit direkap cepat secara manual.
3. **Alur Remedial Tidak Terdokumentasi:** Siswa sering tidak mengetahui nilai mana yang di bawah KKM, bingung menghubungi guru pengampu, dan tidak memiliki lembar bukti pengajuan remedial yang standar.
4. **Hambatan Infrastruktur & Koneksi:** Sekolah sering terkendala biaya server/hosting berbayar serta koneksi internet ruang kelas yang tidak selalu stabil.
5. **Keamanan & Privasi Data Rentan:** Berbagi Google Sheets secara langsung berisiko bocornya data nilai siswa lain, terhapus tidak sengaja, atau disusupi manipulasi rumus.
6. **Tampilan Kaku & Tidak Ramah Multi-Perangkat:** Banyak sistem akademik hanya nyaman di komputer biasa, tetapi sulit dibaca di Smartphone, Smartwhiteboard sentuh di kelas, maupun SmartTV.

### C. Tujuan Pengembangan
1. Mentransformasi seluruh proses penilaian akademik manual menjadi sistem digital yang terpusat, otomatis, dan saling berelasi.
2. Menyediakan akses cepat bagi **Siswa (Guest)** untuk mengecek nilai secara aman tanpa repot mengingat kata sandi, lengkap dengan alur tindak lanjut remedial otomatis.
3. Mempermudah **Guru Mata Pelajaran** mengelola kelas ampuan, menginput nilai individu maupun kelompok (satuan atau massal via Excel), serta memantau statistik ketuntasan secara realtime.
4. Memberikan kendali penuh kepada **Superadmin (Akun Tunggal)** untuk mengelola seluruh master data, mengaudit aktivitas sistem, dan menindaklanjuti pengajuan perbaikan data dari guru.
5. Menghadirkan antarmuka modern yang ringan, dapat disesuaikan teksnya, mendukung mode Terang/Gelap otomatis mengikuti waktu realtime, serta tetap beroperasi di mode offline (PWA).

---

## 2. Solusi Lengkap yang Diberikan

Sistem ini dirancang sebagai **Decoupled Static SPA + Serverless JSON API** yang menuntaskan seluruh permasalahan di atas secara terukur:

### A. Arsitektur Database Relasional (Google Sheets + Apps Script)
* **10 Tabel Terhubung via Primary Key & Foreign Key:** `akun`, `guru_mapel`, `kelas`, `siswa`, `mata_pelajaran`, `penugasan_kelas`, `nilai`, `pengajuan_perbaikan`, `pengaturan_web`, dan `log_sistem`.
* **Perubahan Terpusat Otomatis:** Mengubah nama siswa, kelas, atau mata pelajaran di tabel Master otomatis memperbarui tampilan di seluruh halaman tanpa input ulang.
* **Skema Penilaian Dinamis Multi-Komponen:** Mendukung berbagai jenis ujian (UH, UAS, TKA, Rapor, dll.), mode **Individu & Kelompok**, serta komponen nilai fleksibel (`komponen_json`) yang otomatis dihitung rata-ratanya (maksimal 100) dan dibandingkan dengan KKM.
* **Format Anti-Korup:** Seluruh kolom NIS, No. WhatsApp, ID, dan JSON diformat *Plain Text (`@`)* agar angka nol di depan tidak hilang.

### B. Solusi Terpadu Berdasarkan 3 Role

| Role | Solusi & Fitur Utama |
| :--- | :--- |
| **Guest (Siswa / Orang Tua)** | Pencarian instan menggunakan **NIS atau Nama Lengkap secara utuh (*exact match*, tanpa autocomplete)** dengan deteksi nama kembar. Menampilkan kartu siswa beserta tombol mata pelajaran dinamis (hanya mapel yang nilainya sudah masuk). Mendukung **3 Tipe Card (`Singkat`, `Lengkap`, `Detail`)**. Jika nilai di bawah KKM (merah), otomatis muncul **Template Pesan WhatsApp** siap salin/kirim ke guru pengampu serta tombol **Unduh PDF Bukti Hasil Remedial** instan di browser. |
| **Guru Mata Pelajaran** | Login terverifikasi + fitur **Tiket Card Forget Password** yang aman. Onboarding pemilihan kelas ampuan pertama kali (tidak muncul lagi setelah tersimpan). **Dashboard Realtime** (6 metrik & grafik bar Aman vs Remedial per kelas). **Master Nilai** lengkap (CRUD, input Individu/Kelompok, Search/Filter/Sort, Download Template Excel dinamis berisi siswa & komponen mapel otomatis, Upload Massal, Download Rekap, Hapus Satuan/Semua ber-backup). Fitur **Ajukan Perbaikan Data Siswa/Kelas** langsung ke Superadmin. |
| **Superadmin (Wajib 1 Akun)** | **Dashboard Sekolah Realtime** (5 metrik aktif, bar nilai per kelas, notifikasi tiket pengajuan). Pengelolaan penuh **6 Master Data** (`Akun`, `Guru Mapel`, `Kelas`, `Siswa`, `Mata Pelajaran` dengan **Live Preview 3 Tipe Card**, dan `Nilai` mode supervisi). Pengaturan **Teks Website** tanpa ubah kode, persetujuan **Tiket Pengajuan Guru** yang otomatis memperbarui database, dan **Log Sistem (Read-Only)**. |

### C. Arsitektur Keamanan Berlapis
1. **Kriptografi & Sesi:** Password dan PIN pemulihan di-hash menggunakan **Iterated SHA-256 + Salt unik** per akun (tidak pernah disimpan sebagai teks biasa). Sesi memakai **HMAC-SHA256 Signed Token** di `CacheService` (TTL 6 jam) + **Auto-Logout Idle** (15 menit Superadmin, 30 menit Guru).
2. **Aturan Mutlak Superadmin Tunggal:** Divalidasi di sisi server Apps Script; mustahil menambah Superadmin kedua, menghapus akun Superadmin, atau mereset password Superadmin dari halaman web publik (pemulihan darurat hanya melalui Konsol Google Apps Script pemilik).
3. **Row-Level Security & Privasi Guest:** Filtering data 100% di Apps Script. Guru hanya dapat membaca/mengubah nilai kelas & mapel ampuan sendiri. Nomor WhatsApp guru hanya dikirimkan ke Guest pada mapel berstatus Remedial.
4. **Proteksi Serangan Web & Spreadsheet:** Anti-XSS (*escaping* ketat), Content Security Policy (CSP), Rate Limiting anti *brute-force*, sanitasi **Anti-Formula Injection** (`=`, `+`, `-`, `@`), `LockService` pencegah tabrakan simpan bersamaan, serta **Auto-Backup Google Drive** otomatis sebelum aksi *Hapus Semua*.
5. **Spreadsheet Tertutup:** File Google Sheets tetap berstatus **Private (Restricted)** dan hanya diakses melalui gateway Web App Apps Script.

### D. Antarmuka Modern, Responsif 6 Perangkat, Online/Offline & PageSpeed Green
* **Desain Modern Non-Generik:** Gaya *Editorial Swiss Minimalism* yang bersih, tipografi presisi (*tabular numbers* untuk kolom angka nilai), dan warna semantik lembut.
* **Responsif 6 Perangkat:** Otomatis menyesuaikan untuk **Smartphone**, **Tablet**, **Laptop**, **Komputer Desktop**, **Smartwhiteboard** (toolbar berpindah ke bawah & tombol diperbesar untuk sentuhan tangan), serta **SmartTV** (skala teks jarak baca jauh & fokus navigasi remote).
* **Kustomisasi Teks & Auto Light/Dark Realtime:** Pengguna bebas mengatur ukuran teks (`90%–130%`) dan gaya baca (*Sans / Serif / Spasi Lebar*). Tema otomatis berganti sesuai jam perangkat (**06:00–17:59 Terang**, **18:00–05:59 Gelap**) dengan skrip **Anti-FOUC** (tanpa kedip putih) dan kontrol manual.
* **Performa PageSpeed Green & PWA Offline-First:** Bundel awal sangat ringan; modul `jsPDF` dan `SheetJS` dimuat *lazy-load* hanya saat diklik. Service Worker menyimpan *App Shell*, IndexedDB menyimpan cache baca & **antrean tulis offline** guru yang otomatis tersinkronisasi saat sinyal kembali.

---

## 3. Struktur Proyek & Ringkasan Deployment

```text
Siakad/
├── .github/workflows/deploy.yml     # CI/CD Otomatis ke GitHub Pages
├── backend-gas/                     # 9 File Modular Google Apps Script (01_Config.gs - 09_Router.gs)
├── assets/                          # Aset dokumentasi (termasuk QR Code donasi)
└── Portal Penilaian Akademik/       # Frontend SPA & PWA (Vite + Vanilla JS + Tailwind CSS)
```

1. **Backend:** Salin 9 file di `backend-gas/` ke Google Apps Script → atur Script Property `SPREADSHEET_ID` → jalankan `setupInitialDatabase()` sekali → Deploy Web App (*Execute as: Me*, *Who has access: Anyone*) → salin URL `/exec`.
2. **Frontend:** Tambahkan Secret `VITE_GAS_URL` di **Settings → Secrets and variables → Actions** → aktifkan **Settings → Pages → Source: GitHub Actions** → `git push origin main`.

---

## 4. Forum Dukungan & Donasi (Support Open & Free Development)

Proyek **SIAKAD — Portal Penilaian Akademik** dikembangkan dan dibagikan secara **gratis** untuk membantu sekolah, guru, dan siswa di mana pun. Jika sistem ini bermanfaat dan Anda ingin mendukung pengembangan fitur baru, pemeliharaan repositori, serta pembuatan proyek-proyek GitHub gratis bermanfaat lainnya di masa depan, Anda dapat menyalurkan dukungan secara sukarela melalui saluran resmi berikut:

| Metode Dukungan | Detail Tujuan | Atas Nama |
| :--- | :--- | :--- |
| **DANA** | `081807982673` | **Ilham Muhammad Furqon** |
| **Transfer Bank BRI** | `427401025594536` | **Ilham Muhammad Furqon** |
| **Scan QR Code (Bank BRI)** | Pindai QR Code resmi di bawah ini | **Ilham Muhammad Furqon** |

<div align="center">

![QR Code Bank BRI - Ilham Muhammad Furqon](./assets/QR%20Bank.png)

*Scan QR Code di atas untuk dukungan melalui Rekening Bank BRI (`427401025594536` — a.n. Ilham Muhammad Furqon)*

</div>

> **Forum Diskusi & Bantuan:** Jika menemukan kendala teknis, ingin mengajukan ide fitur, atau membutuhkan bantuan implementasi di sekolah Anda, silakan buka tab **[Issues](../../issues)** atau **[Discussions](../../discussions)** pada repositori ini.

---

## 5. Informasi Pembuat

| Informasi | Detail |
| :--- | :--- |
| **Nama Pembuat** | **Ilham Muhammad Furqon, S.Kom.** |
| **Tanggal Pembuatan** | **19 Desember 2026** |
| **Tujuan Awal** | **Membantu memudahkan semua proses manual menjadi digital.** |
| **Repositori** | `Siakad` — *Portal Penilaian Akademik* |

---

## 6. Penutup

Transformasi digital di dunia pendidikan tidak selalu harus dimulai dari infrastruktur mahal. Melalui kolaborasi teknologi web modern yang ringan dan pemanfaatan ekosistem gratis yang dirancang secara aman, diharapkan **SIAKAD — Portal Penilaian Akademik** ini dapat menjadi langkah nyata dalam memangkas beban administrasi manual, mempercepat transparansi penilaian, serta meningkatkan kualitas pendampingan belajar antara guru, siswa, dan orang tua.

Terima kasih telah menggunakan, mempelajari, dan mendukung proyek ini. Semoga membawa manfaat luas dan keberkahan bagi dunia pendidikan.

---

<a id="lang-en"></a>

# English

## 1. Background, Problems, and Objectives

### A. Background
In many educational institutions, managing student academic assessments—ranging from daily tests, semester final exams, and group projects to remedial follow-ups—still relies on manual workflows, scattered spreadsheets, or costly subscription-based servers. This slows down multi-component grade calculation for teachers, delays transparency for students and parents, and increases the risk of human error or data loss.

**SIAKAD — Academic Assessment Portal** addresses this gap by delivering a modern digital platform with **zero server hosting cost** (powered by GitHub Pages and Google Sheets), while upholding enterprise-grade engineering standards: relational data integrity, multi-layered security, green PageSpeed performance, seamless **online/offline (PWA)** capability, and responsive ergonomics across modern classroom devices.

### B. Problem Statement
1. **Manual & Fragmented Record-Keeping:** Student, class, subject, teacher, and grade records are disconnected; correcting a student's name or class requires manual edits across multiple files.
2. **Complex Assessment Formats:** Schools conduct diverse exams (Daily Tests, Finals, Competency Tests, Report Cards, Individual & Group Projects) involving multiple sub-scores (e.g., Slide Creation, Slide Quality, Presentation) that are tedious to aggregate manually.
3. **Unstructured Remedial Workflow:** Students often miss failing grades below the Minimum Mastery Criteria (KKM), struggle to contact the assigned teacher, and lack standardized remedial proof documents.
4. **Infrastructure & Connectivity Constraints:** Limited school budgets for dedicated servers and unstable classroom internet connections disrupt daily grading.
5. **Security & Privacy Risks:** Sharing raw Google Sheets directly exposes other students' grades, invites accidental deletions, and opens spreadsheet formula-injection vulnerabilities.
6. **Rigid, Non-Adaptive Interfaces:** Traditional portals work only on standard PCs and perform poorly on Smartphones, classroom Touch Smartwhiteboards, and SmartTVs.

### C. Project Objectives
1. Digitize and automate the entire manual academic assessment lifecycle into a unified relational system.
2. Provide **Students (Guest Role)** with fast, passwordless, privacy-preserving grade lookup integrated with automated remedial outreach.
3. Empower **Subject Teachers** to manage assigned classes, input individual or group multi-component grades (manually or via bulk Excel templates), and monitor mastery progress in real time.
4. Equip the **Superadmin (Single Account)** with centralized master data control, immutable audit logs, and one-click resolution of teacher data-correction tickets.
5. Deliver a modern, non-generic, customizable UI featuring realtime automatic Light/Dark switching, smooth transitions, and reliable offline operation.

---

## 2. Comprehensive Solutions Provided

Built as a **Decoupled Static SPA + Serverless JSON API**, the system systematically resolves every problem above:

### A. Relational Database Architecture (Google Sheets + Apps Script)
* **10 Interconnected Tables via Primary & Foreign Keys:** `akun`, `guru_mapel`, `kelas`, `siswa`, `mata_pelajaran`, `penugasan_kelas`, `nilai`, `pengajuan_perbaikan`, `pengaturan_web`, and `log_sistem`.
* **Single Source of Truth:** Updating a student's name, class, or subject in any Master table automatically propagates across all views and grade sheets.
* **Dynamic Multi-Component Grading Engine:** Supports any exam type, **Individual or Group** scoring modes, and flexible grading components (`komponen_json`) with automatic averaging capped at `100` and instant KKM evaluation.
* **Corruption-Proof Storage:** All IDs, Student IDs (NIS), WhatsApp numbers, and JSON strings are stored as *Plain Text (`@`)* to prevent leading-zero stripping.

### B. Role-Based Solutions

| Role | Core Solutions & Capabilities |
| :--- | :--- |
| **Guest (Student / Parent)** | Instant lookup via **exact-match NIS or Full Name (no autocomplete)** with duplicate-name protection. Displays a clean student card with dynamic subject buttons (rendered only for graded subjects) and **3 configurable Card Types (`Singkat`, `Lengkap`, `Detail`)**. Failing scores below KKM automatically trigger a pre-filled **WhatsApp Remedial Message Template** (copy or direct chat to the assigned teacher) plus an instant browser-generated **Remedial Proof PDF**. |
| **Subject Teacher (Guru Mapel)** | Authenticated login with secure **Ticket-Card Password Recovery**. One-time class assignment onboarding (skipped once stored in the database). **Realtime Dashboard** (6 key metrics + per-class Pass vs. Remedial bar charts). Full **Grade Master** (CRUD, Individual/Group entry, Search/Filter/Sort, auto-populated dynamic Excel Template download, Bulk Upload with validation, Recap export, and backed-up Bulk Delete). Built-in **Student/Class Correction Ticket** submission to Superadmin. |
| **Superadmin (Strict Single Account)** | **Realtime School Dashboard** (5 active counters, per-class grade bars, pending ticket alerts). Complete management of **6 Master Modules** (`Accounts`, `Teachers`, `Classes`, `Students`, `Subjects` featuring **Live 3-Card Preview**, and supervisory `Grades`). Editable **Website Copy/Text** without touching code, one-click **Teacher Ticket Approval**, and a **Read-Only System Audit Log**. |

### C. Multi-Layered Security Architecture
1. **Cryptography & Session Protection:** Passwords and recovery PINs use **Iterated SHA-256 + unique per-user Salt** (zero plaintext storage). Sessions use **HMAC-SHA256 Signed Tokens** in `CacheService` (6-hour TTL) with **Idle Auto-Logout** (15 min Superadmin, 30 min Teacher).
2. **Singleton Superadmin Enforcement:** Server-side lock prevents creating a second Superadmin, deleting the Superadmin, or resetting Superadmin credentials via the public web (emergency reset is restricted strictly to the owner's Google Apps Script console).
3. **Row-Level Security & Guest Privacy:** 100% server-side filtering in Apps Script. Teachers can only access their assigned classes and subjects. Teacher WhatsApp numbers are exposed to Guests exclusively when a subject requires remedial action.
4. **Web & Spreadsheet Hardening:** Strict Anti-XSS escaping, Content Security Policy (CSP), Brute-Force Rate Limiting, **Anti-Formula Injection** sanitization (`=`, `+`, `-`, `@`), `LockService` write concurrency protection, and **automatic Google Drive Backup** prior to any Purge All action.
5. **Private Spreadsheet Storage:** The underlying Google Sheet remains strictly **Private (Restricted)** and is accessible solely through the Apps Script Web App gateway.

### D. Modern UI, 6-Device Responsiveness, Offline PWA & Green PageSpeed
* **Editorial Swiss Minimalist Aesthetic:** Clean neutral canvas, crisp typography with *tabular numbers*, subtle hairline borders, and balanced semantic accents.
* **6-Device Adaptive Layout:** Tailored for **Smartphones**, **Tablets**, **Laptops**, **Desktops**, **Smartwhiteboards** (bottom-docked touch toolbar & enlarged tap targets), and **SmartTVs** (scaled typography for 2–4m viewing & high-contrast remote focus rings).
* **Customizable Text & Realtime Auto Light/Dark Mode:** Users can adjust text scale (`90%–130%`) and readability style (*Modern Sans / Reading Serif / Wide Spacing*). Theme switches automatically based on local time (**06:00–17:59 Light**, **18:00–05:59 Dark**) with **Anti-FOUC** inline initialization.
* **Green PageSpeed & Offline-First PWA:** Minimal initial JS bundle with dynamic *lazy-loading* for `jsPDF` and `SheetJS`. Service Worker caches the App Shell while IndexedDB handles offline read caching and a **Teacher Offline Write Queue** that syncs automatically once back online.

---

## 3. Project Structure & Deployment Summary

```text
Siakad/
├── .github/workflows/deploy.yml     # Automated GitHub Pages CI/CD
├── backend-gas/                     # 9 Modular Google Apps Script Files (01_Config.gs - 09_Router.gs)
├── assets/                          # Documentation assets (including Donation QR Code)
└── Portal Penilaian Akademik/       # Frontend SPA & PWA (Vite + Vanilla JS + Tailwind CSS)
```

1. **Backend:** Copy the 9 files from `backend-gas/` into Google Apps Script → configure Script Property `SPREADSHEET_ID` → run `setupInitialDatabase()` once → deploy as Web App (*Execute as: Me*, *Who has access: Anyone*) → copy the `/exec` URL.
2. **Frontend:** Add `VITE_GAS_URL` under **Settings → Secrets and variables → Actions** → set **Settings → Pages → Source: GitHub Actions** → `git push origin main`.

---

## 4. Support & Donation Forum (Keep Open-Source Projects Free)

**SIAKAD — Academic Assessment Portal** is developed and shared **free of charge** to support schools, educators, and students everywhere. If this project helps your institution and you would like to support new open-source GitHub repositories and ongoing maintenance, voluntary contributions are warmly appreciated via:

| Support Channel | Account / Number | Account Holder |
| :--- | :--- | :--- |
| **DANA (Indonesia E-Wallet)** | `081807982673` | **Ilham Muhammad Furqon** |
| **Bank BRI Transfer** | `427401025594536` | **Ilham Muhammad Furqon** |
| **Scan QR Code (Bank BRI)** | Scan the official QR Code below | **Ilham Muhammad Furqon** |

<div align="center">

![QR Code Bank BRI - Ilham Muhammad Furqon](./assets/QR%20Bank.png)

*Scan the QR Code above to support via Bank BRI Account (`427401025594536` — Ilham Muhammad Furqon)*

</div>

> **Community Support Forum:** Need deployment assistance, want to report a bug, or have feature ideas? Please open an **[Issue](../../issues)** or join **[Discussions](../../discussions)** in this repository.

---

## 5. Creator Information

| Field | Details |
| :--- | :--- |
| **Creator** | **Ilham Muhammad Furqon, S.Kom.** |
| **Creation Date** | **December 19, 2026** |
| **Initial Purpose** | **Helping simplify and transform all manual processes into digital workflows.** |
| **Repository** | `Siakad` — *Portal Penilaian Akademik* |

---

## 6. Closing

Digital transformation in education does not require expensive server infrastructure. By combining lightweight modern web engineering with secure serverless architecture, **SIAKAD — Academic Assessment Portal** aims to eliminate repetitive manual administration, bring real-time transparency to student progress, and strengthen collaboration among teachers, students, and parents.

Thank you for using, learning from, and supporting this project. May it bring lasting value to the education community.

---

<a id="lang-zh"></a>

# 中文 (简体)

## 1. 项目背景、痛点问题与建设目标

### A. 项目背景
在许多学校和教育机构中，学生学业成绩管理（包括日常测验、期末考试、小组项目评分及补考跟进等）仍高度依赖手工记录、分散的表格文件，或成本高昂的付费服务器系统。这种模式不仅增加了教师汇总多维度成绩的负担，也延迟了学生与家长获取成绩的效率，更容易导致录入错误与数据丢失。

**SIAKAD — 学生学业评估门户（SPA & PWA）** 致力于以**零服务器基础设施成本**（基于 GitHub Pages 与 Google Sheets），为学校提供一套达到专业工程标准的现代化数字评估系统：具备完整的关系型数据结构、多层安全防护、极速加载体验（PageSpeed 绿色评分）、**在线与离线双模式运行**，并全面适配各类现代教学终端设备。

### B. 痛点问题
1. **手工管理与数据割裂：** 学生、班级、科目、教师与成绩表互不关联；修改学生姓名或班级时需要在多个文件中重复修改。
2. **多元化评分统计困难：** 考试类型多样（日常测验、期末考试、能力评估、学期总评、个人及小组任务），且常包含多项细分指标（如幻灯片制作、内容质量、现场汇报），人工核算极易出错。
3. **补考流程缺乏闭环：** 学生难以快速识别低于及格线（KKM）的科目，联系任课教师不便，且缺乏标准化的补考申请与成绩证明文档。
4. **成本与网络限制：** 学校往往缺乏独立服务器预算，且教室网络环境可能不稳定。
5. **数据安全与隐私隐患：** 直接共享 Google Sheets 容易造成他人成绩泄露、数据误删或遭受电子表格公式注入攻击。
6. **界面僵化且多端适配差：** 传统系统仅适合普通电脑浏览，在智能手机、教室触控智能白板（Smartwhiteboard）及智能电视（SmartTV）上体验不佳。

### C. 建设目标
1. 将繁琐的手工成绩管理流程全面数字化、自动化并建立统一的关系型数据体系。
2. 为**学生/家长（访客角色 Guest）**提供免登录、保护隐私的极速查分入口，并自动衔接补考联系与证明生成流程。
3. 赋能**任课教师**高效管理所教班级，支持个人/小组多维度评分（单条录入或 Excel 模板批量导入）及实时及格率统计。
4. 为**超级管理员（唯一账号）**提供全校基础数据管控、不可篡改的系统审计日志及教师数据纠错工单审批能力。
5. 打造现代简约、字体可自定义、支持实时自动日夜模式切换且具备离线工作能力的高性能 Web 应用。

---

## 2. 完整解决方案

本系统采用 **前后端分离静态 SPA + 无服务器 JSON API** 架构，逐项精准解决上述痛点：

### A. 关系型数据库架构（Google Sheets + Apps Script）
* **10 张主键/外键关联数据表：** `akun`（账号）、`guru_mapel`（教师）、`kelas`（班级）、`siswa`（学生）、`mata_pelajaran`（科目/考试方案）、`penugasan_kelas`（任课班级绑定）、`nilai`（成绩）、`pengajuan_perbaikan`（信息纠错工单）、`pengaturan_web`（网站文案配置）与 `log_sistem`（系统日志）。
* **一处修改、全局同步：** 在主数据表修改学生姓名、班级或科目名称后，所有关联界面与成绩记录自动同步更新。
* **多维度动态评分引擎：** 灵活支持各类考试、**个人/小组评分模式**及自定义分项权重（`komponen_json`），系统自动计算平均总分（上限 100 分）并实时判定“达标（Aman）”或“需补考（Remedial）”。
* **防格式损坏存储：** 所有编号、学号（NIS）、WhatsApp 号码及 JSON 字段均强制采用纯文本格式（`@`），杜绝前导零丢失。

### B. 三大角色功能方案

| 角色 | 核心功能与解决方案 |
| :--- | :--- |
| **访客（学生 / 家长）** | 输入**完整学号（NIS）或全名（严格精确匹配，关闭自动联想）**即可查分，重名自动提示使用学号验证。动态渲染已有成绩的科目按钮，支持 **3 种卡片展示样式（简约 `Singkat`、完整 `Lengkap`、详情 `Detail`）**。若成绩低于 KKM 及格线，系统自动生成标准 **WhatsApp 补考沟通模板**（支持一键复制或直达任课教师聊天），并支持浏览器端离线生成 **PDF 补考证明文件**。 |
| **任课教师（Guru Mapel）** | 安全登录 + **工单卡片式找回密码**。首次登录引导选择所教班级（保存至数据库后不再重复提示）。提供**实时仪表盘**（6 项核心指标 + 各班达标/补考实时柱状图）。完整的**成绩管理中心**（增删改查、个人/小组录入、搜索/筛选/排序、自动填充学生与评分项的动态 Excel 模板下载、批量校验上传、汇总导出、带云端备份的清空功能），并可一键向超管提交**学生/班级信息纠错申请**。 |
| **超级管理员（严格单账号）** | **全校实时仪表盘**（5 项活跃统计、各班成绩分布条、待处理工单提醒）。全面管理 **6 大主数据模块**（账号、教师、班级、学生、带**3 种卡片实时预览**的科目配置，以及监督模式成绩管理）。支持在线修改**网站文案**、一键审批教师纠错工单并自动写回数据库，以及查看**只读系统审计日志**。 |

### C. 多层安全防护体系
1. **密码学与会话安全：** 密码及找回 PIN 码采用 **迭代 SHA-256 + 独立随机盐（Salt）** 加密存储（绝不明文保存）。会话采用 **HMAC-SHA256 签名令牌**（服务端 `CacheService` 6 小时有效）+ **无操作自动退出**（超管 15 分钟、教师 30 分钟）。
2. **唯一超管硬性约束：** 服务端严格校验仅允许存在 1 个超级管理员账号；禁止新增第二个超管、禁止删除超管，且禁止从公网重置超管密码（紧急恢复仅限文件所有者在 Google Apps Script 控制台执行）。
3. **行级权限隔离与隐私保护：** 100% 服务端数据过滤。教师仅能读写本人所教班级与科目的成绩；教师 WhatsApp 号码仅在学生该科处于补考状态时返回。
4. **Web 与表格攻防加固：** 严格防 XSS 转义、内容安全策略（CSP）、登录与查询频率限制（防暴力破解）、**防公式注入清洗**（拦截 `=`、`+`、`-`、`@`）、`LockService` 并发写入锁，以及执行“全部删除”前自动在 Google Drive 创建**完整数据备份**。
5. **底层表格私密托管：** Google Sheets 主文件始终保持 **私有受限（Restricted）** 状态，仅通过 Apps Script Web App 接口受控访问。

### D. 现代界面、6 类终端适配、离线 PWA 与极速性能
* **瑞士极简现代设计：** 柔和中性画布、等宽数字对齐（Tabular Numbers）与清晰语义色彩，摆脱僵硬的模板化观感。
* **6 类设备自适应布局：** 深度适配 **智能手机、平板电脑、笔记本电脑、台式电脑、教室触控智能白板**（操作栏自动移至底部并放大触控区域）以及 **智能电视**（远距大字号与高对比度遥控器焦点框）。
* **自由文字调节与实时日夜模式：** 用户可自由调整文字缩放比例（`90%–130%`）及阅读字体风格；支持按本地时间实时自动切换主题（**06:00–17:59 浅色模式，18:00–05:59 深色模式**），内置 **Anti-FOUC** 防止夜间加载白屏闪烁。
* **绿色 PageSpeed 与离线优先（PWA）：** 初始脚本极度精简，`jsPDF` 与 `SheetJS` 仅在点击对应功能时按需懒加载；Service Worker 缓存应用外壳，IndexedDB 负责离线读取缓存与**教师离线录入队列**（网络恢复后自动同步至云端）。

---

## 3. 项目目录结构与部署概要

```text
Siakad/
├── .github/workflows/deploy.yml     # GitHub Pages 自动化 CI/CD 工作流
├── backend-gas/                     # 9 个模块化 Google Apps Script 文件 (01_Config.gs - 09_Router.gs)
├── assets/                          # 文档资源（含赞助收款二维码）
└── Portal Penilaian Akademik/       # 前端 SPA & PWA (Vite + Vanilla JS + Tailwind CSS)
```

1. **后端部署：** 将 `backend-gas/` 中的 9 个脚本复制至 Google Apps Script → 配置脚本属性 `SPREADSHEET_ID` → 运行一次 `setupInitialDatabase()` → 部署为 Web 应用（执行身份：`Me`，访问权限：`Anyone`）→ 复制 `/exec` 链接。
2. **前端部署：** 在 GitHub 仓库 **Settings → Secrets and variables → Actions** 中添加密钥 `VITE_GAS_URL` → 在 **Settings → Pages** 中将来源设为 **GitHub Actions** → 执行 `git push origin main` 即可自动上线。

---

## 4. 支持与赞助论坛（助力开源免费项目持续更新）

**SIAKAD — 学生学业评估门户** 面向广大师生与学校**完全免费开放**。如果本项目为您带来了切实便利，欢迎通过以下官方渠道自愿赞助支持，帮助作者持续维护并开发更多免费的 GitHub 开源实用项目：

| 支持方式 | 账号 / 号码 | 户名 |
| :--- | :--- | :--- |
| **DANA（印尼电子钱包）** | `081807982673` | **Ilham Muhammad Furqon** |
| **Bank BRI（印尼人民银行转账）** | `427401025594536` | **Ilham Muhammad Furqon** |
| **扫码支持（Bank BRI 二维码）** | 扫描下方官方二维码 | **Ilham Muhammad Furqon** |

<div align="center">

![QR Code Bank BRI - Ilham Muhammad Furqon](./assets/QR%20Bank.png)

*扫描上方二维码通过 Bank BRI 账户支持本项目（账号：`427401025594536` — 户名：Ilham Muhammad Furqon）*

</div>

> **技术交流与帮助论坛：** 如在部署或使用过程中遇到问题，或希望提出功能建议，欢迎在本仓库的 **[Issues](../../issues)** 或 **[Discussions](../../discussions)** 板块发帖交流。

---

## 5. 作者与创作信息

| 项目 | 详情 |
| :--- | :--- |
| **作者姓名** | **Ilham Muhammad Furqon, S.Kom.** |
| **创建日期** | **2026年12月19日** |
| **创作初心** | **帮助简化并推动所有手工流程迈向数字化。** |
| **代码仓库** | `Siakad` — *Portal Penilaian Akademik* |

---

## 6. 结语

教育数字化转型并不一定要依赖昂贵的服务器投入。通过将轻量化现代前端技术与安全可控的无服务器架构相结合，希望 **SIAKAD — 学生学业评估门户** 能够切实减轻教师的重复性手工工作，提升学业评价的透明度，并成为连接教师、学生与家长的高效桥梁。

衷心感谢您使用、研究并支持本项目，愿它为教育事业带来长远的价值与便利。
