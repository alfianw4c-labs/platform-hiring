/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type KategoriJobType = 'Fulltime' | 'Project Based' | 'Internship';
export type TipeKerjaType = 'Full WFO' | 'Full WFH' | 'Mix';
export type CtaApplyType = 'Sistem' | 'External Link';
export type StatusPublishType = 'Draft' | 'Published' | 'Closed';

export interface Job {
  id: string;
  nama_job: string;
  kategori_id: string; // Relasi ke Kategori
  kategori_job: KategoriJobType;
  kota: string;
  periode_kerja_tipe: 'Ditentukan' | 'Tidak Ditentukan';
  periode_start_date?: string; // YYYY-MM-DD
  periode_end_date?: string; // YYYY-MM-DD
  tipe_kerja: TipeKerjaType;
  tipe_kerja_deskripsi?: string; // Wajib jika 'Mix'
  deskripsi: string; // Rich Text (HTML)
  cta_apply_tipe: CtaApplyType;
  cta_external_url?: string;
  status_publish: StatusPublishType;
  created_at: string;
  updated_at: string;
}

export type SumberCompanyType = 'Waste4Change' | 'Greeneration' | 'Repair' | 'EcoBali' | 'ecoxyztem';

export interface Kategori {
  id: string;
  nama_kategori: string; // Nama Divisi
  sumber_company: SumberCompanyType;
  deskripsi: string;
}

export type StatusLamaranType = 
  | 'Need Action' 
  | 'Tolak' 
  | 'Fase Pemberkasan' 
  | 'Interview HR' 
  | 'Interview User' 
  | 'Dokumen Kontrak' 
  | 'Selesai';

export interface Lamaran {
  id: string;
  nama_pelamar: string;
  email: string;
  no_hp: string;
  job_id: string; // Relasi ke Job
  url_cv: string;
  url_portfolio?: string;
  status: StatusLamaranType;
  applied_at: string;
}

export interface UserAccount {
  id: string;
  nama: string;
  kategori_id: string; // Relasi ke Kategori (divisi user)
  email: string;
  password_hash: string;
  role: 'superadmin' | 'admin';
}
