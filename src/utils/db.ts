/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Job, Kategori, Lamaran, UserAccount } from '../types';

// Standalone SHA-256 Hashing Implementation for Secure Password Storage
export function sha256(ascii: string): string {
  function rightRotate(value: number, amount: number) {
    return (value >>> amount) | (value << (32 - amount));
  }
  
  const words: number[] = [];
  const asciiLength = ascii.length;
  for (let i = 0; i < asciiLength; i++) {
    words[i >> 2] |= (ascii.charCodeAt(i) & 0xff) << (24 - (i % 4) * 8);
  }
  words[asciiLength >> 2] |= 0x80 << (24 - (asciiLength % 4) * 8);
  const wordsLength = ((asciiLength + 8) >> 6) * 16 + 14;
  words[wordsLength] = asciiLength * 8;
  while (words.length <= wordsLength + 1) words.push(0);
  
  const h = [
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
    0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19
  ];
  const k = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ];

  for (let blockIndex = 0; blockIndex < words.length; blockIndex += 16) {
    const w = words.slice(blockIndex, blockIndex + 16);
    while (w.length < 64) {
      const s0 = rightRotate(w[w.length - 15], 7) ^ rightRotate(w[w.length - 15], 18) ^ (w[w.length - 15] >>> 3);
      const s1 = rightRotate(w[w.length - 2], 17) ^ rightRotate(w[w.length - 2], 19) ^ (w[w.length - 2] >>> 10);
      w.push((w[w.length - 16] + s0 + w[w.length - 7] + s1) | 0);
    }
    let [a, b, c, d, e, f, g, h0] = h;
    for (let i = 0; i < 64; i++) {
      const S1 = rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h0 + S1 + ch + k[i] + w[i]) | 0;
      const S0 = rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) | 0;
      h0 = g;
      g = f;
      f = e;
      e = (d + temp1) | 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) | 0;
    }
    h[0] = (h[0] + a) | 0;
    h[1] = (h[1] + b) | 0;
    h[2] = (h[2] + c) | 0;
    h[3] = (h[3] + d) | 0;
    h[4] = (h[4] + e) | 0;
    h[5] = (h[5] + f) | 0;
    h[6] = (h[6] + g) | 0;
    h[7] = (h[7] + h0) | 0;
  }

  return h.map(val => (val >>> 0).toString(16).padStart(8, '0')).join('');
}

// STORAGE KEYS
const STORAGE_KEYS = {
  JOBS: 'hiring_jobs',
  KATEGORI: 'hiring_kategori',
  LAMARAN: 'hiring_lamaran',
  USERS: 'hiring_users',
  SESSION: 'hiring_session'
};

// SEED DATA DEFINITIONS
const defaultKategori: Kategori[] = [
  {
    id: 'kat-1',
    nama_kategori: 'Operations & Engineering',
    sumber_company: 'Waste4Change',
    deskripsi: 'Fokus pada pengelolaan sampah bertanggung jawab, optimalisasi rute armada, serta pengoperasian TPST / RDF facilities.'
  },
  {
    id: 'kat-2',
    nama_kategori: 'Environmental Education',
    sumber_company: 'Greeneration',
    deskripsi: 'Mengembangkan materi kurikulum, mengadakan seminar, dan menyebarkan kesadaran gaya hidup minim sampah (Zero Waste).'
  },
  {
    id: 'kat-3',
    nama_kategori: 'Sustainable Advisory',
    sumber_company: 'ecoxyztem',
    deskripsi: 'Membimbing venture building, strategi ESG korporasi, serta investasi berdampak sosial-lingkungan.'
  },
  {
    id: 'kat-4',
    nama_kategori: 'Eco Waste Recovery',
    sumber_company: 'EcoBali',
    deskripsi: 'Fokus pada sistem pemilahan sampah organik & non-organik di area pariwisata dan perumahan lokal.'
  }
];

const defaultJobs: Job[] = [
  {
    id: 'job-1',
    nama_job: 'Senior Waste Management Specialist',
    kategori_id: 'kat-1',
    kategori_job: 'Fulltime',
    kota: 'Bekasi',
    periode_kerja_tipe: 'Tidak Ditentukan',
    tipe_kerja: 'Mix',
    tipe_kerja_deskripsi: '3 hari kerja lapangan di site Bekasi, 2 hari WFH koordinasi laporan.',
    deskripsi: `<h3><strong>Tanggung Jawab Pekerjaan:</strong></h3>
<ul>
  <li>Mengawasi operasional pemilahan sampah di TPST 3R dan pengiriman bahan baku RDF.</li>
  <li>Menyusun SOP keamanan kerja (K3) serta pelaporan performa pemilahan mingguan.</li>
  <li>Berkoordinasi dengan klien korporasi mengenai logistik penjemputan limbah material.</li>
</ul>
<br/>
<h3><strong>Kualifikasi Minimum:</strong></h3>
<ul>
  <li>Pendidikan minimal S1 Teknik Lingkungan, Teknik Industri, atau jurusan relevan.</li>
  <li>Pengalaman minimal 3 tahun di industri manajemen limbah atau supply chain.</li>
  <li>Memiliki pemahaman mendalam tentang regulasi persampahan nasional.</li>
</ul>`,
    cta_apply_tipe: 'Sistem',
    status_publish: 'Published',
    created_at: '2026-07-01T08:00:00-07:00',
    updated_at: '2026-07-01T08:00:00-07:00'
  },
  {
    id: 'job-2',
    nama_job: 'Climate Campaign & Educator',
    kategori_id: 'kat-2',
    kategori_job: 'Project Based',
    kota: 'Bandung',
    periode_kerja_tipe: 'Ditentukan',
    periode_start_date: '2026-08-01',
    periode_end_date: '2026-11-30',
    tipe_kerja: 'Full WFH',
    deskripsi: `<h3><strong>Detail Kampanye:</strong></h3>
<p>Proyek ini berlangsung selama 4 bulan penuh untuk mensosialisasikan pentingnya pengelolaan sampah sachet kepada komunitas ibu rumah tangga di Jawa Barat.</p>
<br/>
<h3><strong>Tanggung Jawab:</strong></h3>
<ul>
  <li>Membuat konsep konten kampanye digital interaktif dan edukatif.</li>
  <li>Mengkoordinasikan webinar mingguan dengan pembicara ahli lingkungan.</li>
  <li>Menyusun laporan jangkauan kampanye (impressions, engagement) setiap bulan.</li>
</ul>
<br/>
<h3><strong>Kualifikasi:</strong></h3>
<ul>
  <li>Kemampuan komunikasi publik yang baik dan luwes bersosialisasi.</li>
  <li>Terbiasa menggunakan platform media sosial & Canva / alat desain dasar.</li>
  <li>Memiliki kepedulian tinggi terhadap isu krisis iklim.</li>
</ul>`,
    cta_apply_tipe: 'Sistem',
    status_publish: 'Published',
    created_at: '2026-07-05T09:30:00-07:00',
    updated_at: '2026-07-05T09:30:00-07:00'
  },
  {
    id: 'job-3',
    nama_job: 'Waste Sorting Supervisor (Intern)',
    kategori_id: 'kat-4',
    kategori_job: 'Internship',
    kota: 'Denpasar',
    periode_kerja_tipe: 'Ditentukan',
    periode_start_date: '2026-09-01',
    periode_end_date: '2027-02-28',
    tipe_kerja: 'Full WFO',
    deskripsi: `<h3><strong>Tanggung Jawab Intern:</strong></h3>
<ul>
  <li>Membantu tim pengawas lapangan dalam memverifikasi material daur ulang yang masuk ke depo penampungan.</li>
  <li>Melakukan entri data harian berat sampah organik, non-organik, dan residu.</li>
</ul>
<br/>
<h3><strong>Kualifikasi:</strong></h3>
<ul>
  <li>Mahasiswa tingkat akhir atau fresh graduate S1 Teknik Lingkungan / Kimia / Biologi.</li>
  <li>Bersedia ditempatkan penuh waktu di depo Denpasar Barat.</li>
  <li>Sehat jasmani dan memiliki komitmen kerja tim yang tinggi.</li>
</ul>`,
    cta_apply_tipe: 'Sistem',
    status_publish: 'Draft',
    created_at: '2026-07-08T10:00:00-07:00',
    updated_at: '2026-07-08T10:00:00-07:00'
  },
  {
    id: 'job-4',
    nama_job: 'Green Venture Strategist',
    kategori_id: 'kat-3',
    kategori_job: 'Fulltime',
    kota: 'Jakarta Selatan',
    periode_kerja_tipe: 'Tidak Ditentukan',
    tipe_kerja: 'Full WFH',
    deskripsi: `<h3><strong>Tanggung Jawab:</strong></h3>
<ul>
  <li>Menyeleksi dan membimbing startup iklim tahap awal (early-stage) dalam program inkubator kami.</li>
  <li>Menghubungkan founders dengan mitra pemodal ventura global maupun lokal.</li>
</ul>
<br/>
<h3><strong>Kualifikasi:</strong></h3>
<ul>
  <li>Pengalaman kerja minimal 2 tahun di bidang venture building, private equity, atau konsultan bisnis.</li>
  <li>Kemampuan fasilitasi workshop bisnis dan bahasa Inggris bisnis yang fasih.</li>
</ul>`,
    cta_apply_tipe: 'External Link',
    cta_external_url: 'https://ecoxyztem.com/careers-apply',
    status_publish: 'Published',
    created_at: '2026-07-10T11:00:00-07:00',
    updated_at: '2026-07-10T11:00:00-07:00'
  }
];

const defaultLamaran: Lamaran[] = [
  {
    id: 'apply-1',
    nama_pelamar: 'Dewi Lestari',
    email: 'dewi.lestari@gmail.com',
    no_hp: '081234567890',
    job_id: 'job-1',
    url_cv: 'https://drive.google.com/file/d/1dewilestari_cv/view',
    url_portfolio: 'https://dewilestari.com/portfolio-sustainability',
    status: 'Selesai',
    applied_at: '2026-07-01T14:22:00-07:00'
  },
  {
    id: 'apply-2',
    nama_pelamar: 'Budi Santoso',
    email: 'budi.santoso@yahoo.com',
    no_hp: '085712345678',
    job_id: 'job-1',
    url_cv: 'https://linkedin.com/in/budisantoso-waste',
    url_portfolio: '',
    status: 'Interview HR',
    applied_at: '2026-07-05T16:45:00-07:00'
  },
  {
    id: 'apply-3',
    nama_pelamar: 'Siti Rahma',
    email: 'siti.rahma@gmail.com',
    no_hp: '081399887766',
    job_id: 'job-2',
    url_cv: 'https://drive.google.com/file/d/1sitirahma_resume/view',
    url_portfolio: 'https://behance.net/sitirahma_edu',
    status: 'Need Action',
    applied_at: '2026-07-08T09:12:00-07:00'
  },
  {
    id: 'apply-4',
    nama_pelamar: 'Andi Wijaya',
    email: 'andi.wijaya@outlook.com',
    no_hp: '082122334455',
    job_id: 'job-4',
    url_cv: 'https://drive.google.com/file/d/1andiwijaya_finance_cv/view',
    url_portfolio: 'https://github.com/andiwijaya-portfolio',
    status: 'Tolak',
    applied_at: '2026-07-10T15:30:00-07:00'
  },
  {
    id: 'apply-5',
    nama_pelamar: 'Rian Pratama',
    email: 'rian.pratama@gmail.com',
    no_hp: '089876543210',
    job_id: 'job-2',
    url_cv: 'https://drive.google.com/file/d/1rian_pratama_cv/view',
    url_portfolio: '',
    status: 'Fase Pemberkasan',
    applied_at: '2026-07-12T13:05:00-07:00'
  }
];

// Seed superadmin
const defaultUsers = (): UserAccount[] => [
  {
    id: 'user-superadmin',
    nama: 'Super Admin Utama',
    kategori_id: 'kat-1',
    email: 'superadmin',
    password_hash: sha256('superadmin'),
    role: 'superadmin'
  }
];

// DB INITIALIZER
export function initializeDB() {
  if (!localStorage.getItem(STORAGE_KEYS.KATEGORI)) {
    localStorage.setItem(STORAGE_KEYS.KATEGORI, JSON.stringify(defaultKategori));
  }
  if (!localStorage.getItem(STORAGE_KEYS.JOBS)) {
    localStorage.setItem(STORAGE_KEYS.JOBS, JSON.stringify(defaultJobs));
  }
  if (!localStorage.getItem(STORAGE_KEYS.LAMARAN)) {
    localStorage.setItem(STORAGE_KEYS.LAMARAN, JSON.stringify(defaultLamaran));
  }
  if (!localStorage.getItem(STORAGE_KEYS.USERS)) {
    localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(defaultUsers()));
  }
}

// HELPER READS
export function getKategori(): Kategori[] {
  initializeDB();
  const data = localStorage.getItem(STORAGE_KEYS.KATEGORI);
  return data ? JSON.parse(data) : [];
}

export function saveKategori(kategori: Kategori): void {
  const current = getKategori();
  const existingIndex = current.findIndex(k => k.id === kategori.id);
  if (existingIndex > -1) {
    current[existingIndex] = kategori;
  } else {
    current.push(kategori);
  }
  localStorage.setItem(STORAGE_KEYS.KATEGORI, JSON.stringify(current));
}

export function deleteKategori(id: string): { success: boolean; message: string } {
  // Check if Kategori is used by any active jobs
  const jobs = getJobs();
  const isUsed = jobs.some(j => j.kategori_id === id);
  if (isUsed) {
    return {
      success: false,
      message: 'Kategori ini tidak dapat dihapus karena sedang digunakan oleh satu atau beberapa Lowongan Pekerjaan aktif.'
    };
  }

  // Check if used by any user accounts
  const users = getUsers();
  const isUsedByUser = users.some(u => u.kategori_id === id);
  if (isUsedByUser) {
    return {
      success: false,
      message: 'Kategori ini tidak dapat dihapus karena sedang ditugaskan kepada beberapa akun Admin.'
    };
  }

  const current = getKategori();
  const filtered = current.filter(k => k.id !== id);
  localStorage.setItem(STORAGE_KEYS.KATEGORI, JSON.stringify(filtered));
  return { success: true, message: 'Kategori berhasil dihapus.' };
}

export function getJobs(): Job[] {
  initializeDB();
  const data = localStorage.getItem(STORAGE_KEYS.JOBS);
  return data ? JSON.parse(data) : [];
}

export function saveJob(job: Job): void {
  const current = getJobs();
  const existingIndex = current.findIndex(j => j.id === job.id);
  if (existingIndex > -1) {
    current[existingIndex] = job;
  } else {
    current.push(job);
  }
  localStorage.setItem(STORAGE_KEYS.JOBS, JSON.stringify(current));
}

export function deleteJob(id: string): void {
  const current = getJobs();
  const filtered = current.filter(j => j.id !== id);
  localStorage.setItem(STORAGE_KEYS.JOBS, JSON.stringify(filtered));

  // Also clean up applications for this job
  const apps = getLamaran();
  const appsFiltered = apps.filter(a => a.job_id !== id);
  localStorage.setItem(STORAGE_KEYS.LAMARAN, JSON.stringify(appsFiltered));
}

export function getLamaran(): Lamaran[] {
  initializeDB();
  const data = localStorage.getItem(STORAGE_KEYS.LAMARAN);
  return data ? JSON.parse(data) : [];
}

export function saveLamaran(lamaran: Lamaran): void {
  const current = getLamaran();
  const existingIndex = current.findIndex(l => l.id === lamaran.id);
  if (existingIndex > -1) {
    current[existingIndex] = lamaran;
  } else {
    current.push(lamaran);
  }
  localStorage.setItem(STORAGE_KEYS.LAMARAN, JSON.stringify(current));
}

export function deleteLamaran(id: string): void {
  const current = getLamaran();
  const filtered = current.filter(l => l.id !== id);
  localStorage.setItem(STORAGE_KEYS.LAMARAN, JSON.stringify(filtered));
}

export function getUsers(): UserAccount[] {
  initializeDB();
  const data = localStorage.getItem(STORAGE_KEYS.USERS);
  return data ? JSON.parse(data) : [];
}

export function saveUser(user: UserAccount): void {
  const current = getUsers();
  const existingIndex = current.findIndex(u => u.id === user.id);
  if (existingIndex > -1) {
    current[existingIndex] = user;
  } else {
    current.push(user);
  }
  localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(current));
}

export function deleteUser(id: string): { success: boolean; message: string } {
  const current = getUsers();
  const targetUser = current.find(u => u.id === id);
  if (!targetUser) {
    return { success: false, message: 'User tidak ditemukan.' };
  }
  if (targetUser.role === 'superadmin') {
    return { success: false, message: 'Akun Superadmin bersifat terlindungi dan tidak bisa dihapus.' };
  }

  const filtered = current.filter(u => u.id !== id);
  localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(filtered));
  return { success: true, message: 'Akun berhasil dihapus.' };
}

// SESSION MANAGEMENT
export interface Session {
  user: {
    id: string;
    nama: string;
    email: string;
    role: 'superadmin' | 'admin';
    kategori_id: string;
  };
}

export function getCurrentSession(): Session | null {
  const data = localStorage.getItem(STORAGE_KEYS.SESSION);
  return data ? JSON.parse(data) : null;
}

export function login(email: string, passwordPlain: string): { success: boolean; message: string; session?: Session } {
  const users = getUsers();
  const targetHash = sha256(passwordPlain);
  const matched = users.find(u => u.email === email && u.password_hash === targetHash);
  if (!matched) {
    return { success: false, message: 'Email atau password salah.' };
  }
  const session: Session = {
    user: {
      id: matched.id,
      nama: matched.nama,
      email: matched.email,
      role: matched.role,
      kategori_id: matched.kategori_id
    }
  };
  localStorage.setItem(STORAGE_KEYS.SESSION, JSON.stringify(session));
  return { success: true, message: 'Login berhasil.', session };
}

export function logout(): void {
  localStorage.removeItem(STORAGE_KEYS.SESSION);
}
