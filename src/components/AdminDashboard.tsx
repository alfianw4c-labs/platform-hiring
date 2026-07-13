/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  LayoutDashboard, FileSpreadsheet, Briefcase, Tags, Users, LogOut, Menu, X, Plus, Edit, Trash2, 
  Search, Eye, Filter, Check, ChevronLeft, ChevronRight, AlertTriangle, Calendar, Building2, ExternalLink, RefreshCw 
} from 'lucide-react';
import { Job, Kategori, Lamaran, UserAccount, StatusLamaranType, StatusPublishType, KategoriJobType, TipeKerjaType, CtaApplyType, SumberCompanyType } from '../types';
import { 
  getJobs, saveJob, deleteJob, 
  getKategori, saveKategori, deleteKategori, 
  getLamaran, saveLamaran, deleteLamaran, 
  getUsers, saveUser, deleteUser, 
  logout, Session, sha256 
} from '../utils/db';
import DashboardCharts from './DashboardCharts';
import RichTextEditor from './RichTextEditor';

interface AdminDashboardProps {
  session: Session;
  onLogout: () => void;
}

type MenuTab = 'overview' | 'lamaran' | 'jobs' | 'kategori' | 'akun';

export default function AdminDashboard({ session, onLogout }: AdminDashboardProps) {
  // Mobile UI Sidebar
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<MenuTab>('overview');

  // DB States
  const [jobs, setJobs] = useState<Job[]>([]);
  const [categories, setCategories] = useState<Kategori[]>([]);
  const [applications, setApplications] = useState<Lamaran[]>([]);
  const [users, setUsers] = useState<UserAccount[]>([]);

  // Feedback Alerts
  const [alert, setAlert] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Load Data function
  const reloadData = () => {
    setJobs(getJobs());
    setCategories(getKategori());
    setApplications(getLamaran());
    setUsers(getUsers());
  };

  useEffect(() => {
    reloadData();
  }, []);

  // Show auto-dismiss alerts
  const showAlert = (type: 'success' | 'error', message: string) => {
    setAlert({ type, message });
    setTimeout(() => {
      setAlert(null);
    }, 4500);
  };

  /* ========================================================================
     1. STATE OVERVIEW (Dashboard Charts & Cards with Date Filters)
     ======================================================================== */
  const [startDate, setStartDate] = useState('2026-06-12'); // 30 days ago
  const [endDate, setEndDate] = useState('2026-07-20');   // Capture all seed data

  // Filtered applications based on Date range
  const filteredAppsForOverview = applications.filter(app => {
    const appDate = app.applied_at.substring(0, 10); // YYYY-MM-DD
    return appDate >= startDate && appDate <= endDate;
  });

  // Filtered published jobs based on Date range (created on or before end date)
  const filteredPublishedJobs = jobs.filter(job => {
    const isPub = job.status_publish === 'Published';
    const jobDate = job.created_at.substring(0, 10);
    return isPub && jobDate <= endDate;
  });


  /* ========================================================================
     2. STATE & EVENT HANDLERS: TABEL LAMARAN (APPLICATIONS)
     ======================================================================== */
  const [searchApp, setSearchApp] = useState('');
  const [filterJobApp, setFilterJobApp] = useState('All');
  const [filterStatusApp, setFilterStatusApp] = useState('All');
  const [appPage, setAppPage] = useState(1);
  const itemsPerPageApp = 6;

  // Inline status modification
  const handleUpdateAppStatus = (appId: string, newStatus: StatusLamaranType) => {
    const target = applications.find(a => a.id === appId);
    if (target) {
      const updated: Lamaran = { ...target, status: newStatus };
      saveLamaran(updated);
      reloadData();
      showAlert('success', `Status lamaran ${target.nama_pelamar} berhasil diubah menjadi ${newStatus}`);
    }
  };

  // Lamaran Filter & Sort Logic: OLDER FIRST (Urutan Terlama ke Terbaru)
  const filteredApplications = applications
    .filter(app => {
      const job = jobs.find(j => j.id === app.job_id);
      const category = job ? categories.find(c => c.id === job.kategori_id) : null;
      
      const matchesSearch = 
        app.nama_pelamar.toLowerCase().includes(searchApp.toLowerCase()) ||
        app.email.toLowerCase().includes(searchApp.toLowerCase()) ||
        (job && job.nama_job.toLowerCase().includes(searchApp.toLowerCase()));
      
      const matchesJob = filterJobApp === 'All' || app.job_id === filterJobApp;
      const matchesStatus = filterStatusApp === 'All' || app.status === filterStatusApp;

      return matchesSearch && matchesJob && matchesStatus;
    })
    .sort((a, b) => new Date(a.applied_at).getTime() - new Date(b.applied_at).getTime()); // OLDEST FIRST

  // Pagination for Lamaran
  const totalAppPages = Math.ceil(filteredApplications.length / itemsPerPageApp) || 1;
  const paginatedApps = filteredApplications.slice((appPage - 1) * itemsPerPageApp, appPage * itemsPerPageApp);


  /* ========================================================================
     3. STATE & EVENT HANDLERS: MODUL JOB (LOWONGAN)
     ======================================================================== */
  const [searchJob, setSearchJob] = useState('');
  const [jobPage, setJobPage] = useState(1);
  const itemsPerPageJob = 5;

  // Form Modal Job State
  const [isJobModalOpen, setIsJobModalOpen] = useState(false);
  const [editingJob, setEditingJob] = useState<Job | null>(null);
  
  // Job Form Fields
  const [jobForm, setJobForm] = useState({
    nama_job: '',
    kategori_id: '',
    kategori_job: 'Fulltime' as KategoriJobType,
    kota: '',
    periode_kerja_tipe: 'Tidak Ditentukan' as 'Ditentukan' | 'Tidak Ditentukan',
    periode_start_date: '',
    periode_end_date: '',
    tipe_kerja: 'Full WFO' as TipeKerjaType,
    tipe_kerja_deskripsi: '',
    deskripsi: '',
    cta_apply_tipe: 'Sistem' as CtaApplyType,
    cta_external_url: '',
    status_publish: 'Draft' as StatusPublishType
  });

  const [jobFormErrors, setJobFormErrors] = useState<{ [key: string]: string }>({});

  const handleOpenCreateJob = () => {
    setEditingJob(null);
    setJobForm({
      nama_job: '',
      kategori_id: categories[0]?.id || '',
      kategori_job: 'Fulltime',
      kota: '',
      periode_kerja_tipe: 'Tidak Ditentukan',
      periode_start_date: '',
      periode_end_date: '',
      tipe_kerja: 'Full WFO',
      tipe_kerja_deskripsi: '',
      deskripsi: '',
      cta_apply_tipe: 'Sistem',
      cta_external_url: '',
      status_publish: 'Draft'
    });
    setJobFormErrors({});
    setIsJobModalOpen(true);
  };

  const handleOpenEditJob = (job: Job) => {
    setEditingJob(job);
    setJobForm({
      nama_job: job.nama_job,
      kategori_id: job.kategori_id,
      kategori_job: job.kategori_job,
      kota: job.kota,
      periode_kerja_tipe: job.periode_kerja_tipe,
      periode_start_date: job.periode_start_date || '',
      periode_end_date: job.periode_end_date || '',
      tipe_kerja: job.tipe_kerja,
      tipe_kerja_deskripsi: job.tipe_kerja_deskripsi || '',
      deskripsi: job.deskripsi,
      cta_apply_tipe: job.cta_apply_tipe,
      cta_external_url: job.cta_external_url || '',
      status_publish: job.status_publish
    });
    setJobFormErrors({});
    setIsJobModalOpen(true);
  };

  const handleSaveJobSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: { [key: string]: string } = {};

    // Validate
    if (!jobForm.nama_job.trim()) errs.nama_job = 'Nama job tidak boleh kosong.';
    if (!jobForm.kategori_id) errs.kategori_id = 'Pilih divisi kategori yang sesuai.';
    if (!jobForm.kota.trim()) errs.kota = 'Kota tidak boleh kosong.';
    
    if (jobForm.periode_kerja_tipe === 'Ditentukan') {
      if (!jobForm.periode_start_date) errs.periode_start_date = 'Tanggal mulai harus ditentukan.';
      if (!jobForm.periode_end_date) errs.periode_end_date = 'Tanggal selesai harus ditentukan.';
      if (jobForm.periode_start_date && jobForm.periode_end_date && jobForm.periode_start_date > jobForm.periode_end_date) {
        errs.periode_end_date = 'Tanggal selesai tidak boleh mendahului tanggal mulai.';
      }
    }

    if (jobForm.tipe_kerja === 'Mix' && !jobForm.tipe_kerja_deskripsi.trim()) {
      errs.tipe_kerja_deskripsi = 'Deskripsi aturan Mix wajib diisi.';
    }

    if (!jobForm.deskripsi.trim() || jobForm.deskripsi === '<br>') {
      errs.deskripsi = 'Deskripsi kualifikasi pekerjaan tidak boleh kosong.';
    }

    if (jobForm.cta_apply_tipe === 'External Link') {
      if (!jobForm.cta_external_url.trim()) {
        errs.cta_external_url = 'Tautan URL External wajib diisi.';
      } else {
        try {
          new URL(jobForm.cta_external_url);
        } catch (_) {
          errs.cta_external_url = 'Format tautan URL tidak valid.';
        }
      }
    }

    if (Object.keys(errs).length > 0) {
      setJobFormErrors(errs);
      return;
    }

    // Save job
    const newJob: Job = {
      id: editingJob ? editingJob.id : `job-${Date.now()}`,
      nama_job: jobForm.nama_job.trim(),
      kategori_id: jobForm.kategori_id,
      kategori_job: jobForm.kategori_job,
      kota: jobForm.kota.trim(),
      periode_kerja_tipe: jobForm.periode_kerja_tipe,
      periode_start_date: jobForm.periode_kerja_tipe === 'Ditentukan' ? jobForm.periode_start_date : undefined,
      periode_end_date: jobForm.periode_kerja_tipe === 'Ditentukan' ? jobForm.periode_end_date : undefined,
      tipe_kerja: jobForm.tipe_kerja,
      tipe_kerja_deskripsi: jobForm.tipe_kerja === 'Mix' ? jobForm.tipe_kerja_deskripsi.trim() : undefined,
      deskripsi: jobForm.deskripsi,
      cta_apply_tipe: jobForm.cta_apply_tipe,
      cta_external_url: jobForm.cta_apply_tipe === 'External Link' ? jobForm.cta_external_url.trim() : undefined,
      status_publish: jobForm.status_publish,
      created_at: editingJob ? editingJob.created_at : new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    saveJob(newJob);
    reloadData();
    setIsJobModalOpen(false);
    showAlert('success', `Lowongan Pekerjaan "${newJob.nama_job}" berhasil ${editingJob ? 'diperbarui' : 'ditambahkan'}.`);
  };

  const handleDeleteJobAction = (id: string, name: string) => {
    if (window.confirm(`Apakah Anda yakin ingin menghapus lowongan "${name}"? Seluruh berkas lamaran masuk pada posisi ini juga akan terhapus!`)) {
      deleteJob(id);
      reloadData();
      showAlert('success', `Lowongan "${name}" dan data lamarannya berhasil dihapus.`);
    }
  };

  // Filter Jobs
  const filteredJobs = jobs.filter(j => {
    const matchedCat = categories.find(c => c.id === j.kategori_id);
    return j.nama_job.toLowerCase().includes(searchJob.toLowerCase()) ||
           j.kota.toLowerCase().includes(searchJob.toLowerCase()) ||
           (matchedCat && matchedCat.nama_kategori.toLowerCase().includes(searchJob.toLowerCase()));
  });

  const totalJobPages = Math.ceil(filteredJobs.length / itemsPerPageJob) || 1;
  const paginatedJobs = filteredJobs.slice((jobPage - 1) * itemsPerPageJob, jobPage * itemsPerPageJob);


  /* ========================================================================
     4. STATE & EVENT HANDLERS: MODUL KATEGORI / DIVISI
     ======================================================================== */
  const [searchKategori, setSearchKategori] = useState('');
  const [kategoriPage, setKategoriPage] = useState(1);
  const itemsPerPageKategori = 5;

  // Form Kategori State
  const [isKategoriModalOpen, setIsKategoriModalOpen] = useState(false);
  const [editingKategori, setEditingKategori] = useState<Kategori | null>(null);

  const [kategoriForm, setKategoriForm] = useState({
    nama_kategori: '',
    sumber_company: 'Waste4Change' as SumberCompanyType,
    deskripsi: ''
  });

  const [kategoriFormErrors, setKategoriFormErrors] = useState<{ [key: string]: string }>({});

  const handleOpenCreateKategori = () => {
    setEditingKategori(null);
    setKategoriForm({
      nama_kategori: '',
      sumber_company: 'Waste4Change',
      deskripsi: ''
    });
    setKategoriFormErrors({});
    setIsKategoriModalOpen(true);
  };

  const handleOpenEditKategori = (cat: Kategori) => {
    setEditingKategori(cat);
    setKategoriForm({
      nama_kategori: cat.nama_kategori,
      sumber_company: cat.sumber_company,
      deskripsi: cat.deskripsi
    });
    setKategoriFormErrors({});
    setIsKategoriModalOpen(true);
  };

  const handleSaveKategoriSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: { [key: string]: string } = {};

    if (!kategoriForm.nama_kategori.trim()) errs.nama_kategori = 'Nama Kategori / Divisi wajib diisi.';
    if (!kategoriForm.deskripsi.trim()) errs.deskripsi = 'Deskripsi singkat wajib diisi.';

    if (Object.keys(errs).length > 0) {
      setKategoriFormErrors(errs);
      return;
    }

    const newCat: Kategori = {
      id: editingKategori ? editingKategori.id : `kat-${Date.now()}`,
      nama_kategori: kategoriForm.nama_kategori.trim(),
      sumber_company: kategoriForm.sumber_company,
      deskripsi: kategoriForm.deskripsi.trim()
    };

    saveKategori(newCat);
    reloadData();
    setIsKategoriModalOpen(false);
    showAlert('success', `Divisi Kategori "${newCat.nama_kategori}" berhasil disimpan.`);
  };

  const handleDeleteKategoriAction = (id: string, name: string) => {
    const result = deleteKategori(id);
    if (result.success) {
      reloadData();
      showAlert('success', result.message);
    } else {
      // Show error warning as specified in prompt
      showAlert('error', result.message);
    }
  };

  const filteredCategories = categories.filter(c => 
    c.nama_kategori.toLowerCase().includes(searchKategori.toLowerCase()) ||
    c.sumber_company.toLowerCase().includes(searchKategori.toLowerCase())
  );

  const totalKategoriPages = Math.ceil(filteredCategories.length / itemsPerPageKategori) || 1;
  const paginatedCategories = filteredCategories.slice((kategoriPage - 1) * itemsPerPageKategori, kategoriPage * itemsPerPageKategori);


  /* ========================================================================
     5. STATE & EVENT HANDLERS: MODUL AKUN USER / ADMIN
     ======================================================================== */
  const [searchUser, setSearchUser] = useState('');
  const [userPage, setUserPage] = useState(1);
  const itemsPerPageUser = 5;

  const [isUserModalOpen, setIsUserModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserAccount | null>(null);

  const [userForm, setUserForm] = useState({
    nama: '',
    kategori_id: '',
    email: '',
    password: '',
    role: 'admin' as 'superadmin' | 'admin'
  });

  const [userFormErrors, setUserFormErrors] = useState<{ [key: string]: string }>({});

  const handleOpenCreateUser = () => {
    setEditingUser(null);
    setUserForm({
      nama: '',
      kategori_id: categories[0]?.id || '',
      email: '',
      password: '',
      role: 'admin'
    });
    setUserFormErrors({});
    setIsUserModalOpen(true);
  };

  const handleOpenEditUser = (user: UserAccount) => {
    setEditingUser(user);
    setUserForm({
      nama: user.nama,
      kategori_id: user.kategori_id,
      email: user.email,
      password: '', // Kept empty unless they want to change password
      role: user.role
    });
    setUserFormErrors({});
    setIsUserModalOpen(true);
  };

  const handleSaveUserSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: { [key: string]: string } = {};

    if (!userForm.nama.trim()) errs.nama = 'Nama lengkap wajib diisi.';
    if (!userForm.email.trim()) {
      errs.email = 'Email/Username wajib diisi.';
    } else if (userForm.email.includes('@') && !/\S+@\S+\.\S+/.test(userForm.email)) {
      errs.email = 'Format email tidak valid.';
    }

    if (!editingUser && !userForm.password.trim()) {
      errs.password = 'Password wajib ditentukan untuk akun baru.';
    }

    if (Object.keys(errs).length > 0) {
      setUserFormErrors(errs);
      return;
    }

    // Hash password if filled, otherwise preserve existing hash
    let finalHash = '';
    if (editingUser) {
      if (userForm.password.trim()) {
        finalHash = sha256(userForm.password);
      } else {
        finalHash = editingUser.password_hash;
      }
    } else {
      finalHash = sha256(userForm.password);
    }

    const newUser: UserAccount = {
      id: editingUser ? editingUser.id : `user-${Date.now()}`,
      nama: userForm.nama.trim(),
      kategori_id: userForm.kategori_id,
      email: userForm.email.trim(),
      password_hash: finalHash,
      role: editingUser && editingUser.role === 'superadmin' ? 'superadmin' : userForm.role // Protect superadmin role degradation
    };

    saveUser(newUser);
    reloadData();
    setIsUserModalOpen(false);
    showAlert('success', `Akun untuk "${newUser.nama}" berhasil disimpan.`);
  };

  const handleDeleteUserAction = (id: string, name: string) => {
    if (id === session.user.id) {
      showAlert('error', 'Anda tidak dapat menghapus akun Anda sendiri saat sedang masuk!');
      return;
    }

    if (window.confirm(`Apakah Anda yakin ingin menghapus akun admin "${name}"?`)) {
      const result = deleteUser(id);
      if (result.success) {
        reloadData();
        showAlert('success', result.message);
      } else {
        showAlert('error', result.message);
      }
    }
  };

  const filteredUsers = users.filter(u => 
    u.nama.toLowerCase().includes(searchUser.toLowerCase()) ||
    u.email.toLowerCase().includes(searchUser.toLowerCase())
  );

  const totalUserPages = Math.ceil(filteredUsers.length / itemsPerPageUser) || 1;
  const paginatedUsers = filteredUsers.slice((userPage - 1) * itemsPerPageUser, userPage * itemsPerPageUser);


  return (
    <div className="min-h-screen bg-[#f5f5f5] flex font-sans text-[#1a1a1a]">
      {/* ================= SIDEBAR NAV (Desktop) ================= */}
      <aside className="hidden lg:flex flex-col w-64 bg-white text-[#4a4a4a] border-r border-[#e5e5e5] flex-shrink-0">
        {/* Brand Banner */}
        <div className="p-6 border-b border-[#e5e5e5] flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#1a1a1a] flex items-center justify-center text-white font-bold text-base">
            H
          </div>
          <div>
            <h2 className="font-extrabold text-[#1a1a1a] text-sm tracking-tight leading-none font-sans">Hiring Dashboard</h2>
            <span className="text-[9px] text-[#9e9e9e] font-bold uppercase tracking-wider block mt-1">Internal Control Panel</span>
          </div>
        </div>

        {/* User profile brief */}
        <div className="p-4 mx-4 my-4 bg-[#fafafa] border border-[#e5e5e5] rounded-2xl flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-[#1a1a1a] text-white flex items-center justify-center font-bold text-xs uppercase">
            {session.user.nama.charAt(0)}
          </div>
          <div className="overflow-hidden">
            <h4 className="font-bold text-xs text-[#1a1a1a] truncate leading-none">{session.user.nama}</h4>
            <span className="text-[10px] text-[#9e9e9e] font-semibold capitalize mt-1.5 block">
              Role: {session.user.role}
            </span>
          </div>
        </div>

        {/* Navigation links */}
        <nav className="flex-1 px-4 py-2 space-y-1">
          <button
            onClick={() => { setActiveTab('overview'); reloadData(); }}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'overview' 
                ? 'bg-[#1a1a1a] text-white' 
                : 'hover:bg-[#f5f5f5] text-[#4a4a4a] hover:text-[#1a1a1a]'
            }`}
          >
            <LayoutDashboard size={16} />
            Overview Analitik
          </button>

          <button
            onClick={() => { setActiveTab('lamaran'); reloadData(); }}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'lamaran' 
                ? 'bg-[#1a1a1a] text-white' 
                : 'hover:bg-[#f5f5f5] text-[#4a4a4a] hover:text-[#1a1a1a]'
            }`}
          >
            <FileSpreadsheet size={16} />
            Tabel Lamaran
          </button>

          <button
            onClick={() => { setActiveTab('jobs'); reloadData(); }}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'jobs' 
                ? 'bg-[#1a1a1a] text-white' 
                : 'hover:bg-[#f5f5f5] text-[#4a4a4a] hover:text-[#1a1a1a]'
            }`}
          >
            <Briefcase size={16} />
            Kelola Lowongan (Job)
          </button>

          <button
            onClick={() => { setActiveTab('kategori'); reloadData(); }}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'kategori' 
                ? 'bg-[#1a1a1a] text-white' 
                : 'hover:bg-[#f5f5f5] text-[#4a4a4a] hover:text-[#1a1a1a]'
            }`}
          >
            <Tags size={16} />
            Master Kategori Divisi
          </button>

          <button
            onClick={() => { setActiveTab('akun'); reloadData(); }}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'akun' 
                ? 'bg-[#1a1a1a] text-white' 
                : 'hover:bg-[#f5f5f5] text-[#4a4a4a] hover:text-[#1a1a1a]'
            }`}
          >
            <Users size={16} />
            Manajemen Akun Admin
          </button>
        </nav>

        {/* Logout at bottom */}
        <div className="p-4 border-t border-[#e5e5e5]">
          <button
            onClick={onLogout}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-bold text-red-600 hover:text-white hover:bg-red-600 border border-transparent hover:border-red-600 transition-all cursor-pointer"
          >
            <LogOut size={16} />
            Logout Sesi Admin
          </button>
        </div>
      </aside>

      {/* ================= MOBILE NAVIGATION DRAWER & TOPBAR ================= */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="lg:hidden h-16 bg-white border-b border-[#e5e5e5] px-4 flex items-center justify-between text-[#1a1a1a] flex-shrink-0 sticky top-0 z-40">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="p-1.5 hover:bg-[#fafafa] rounded-lg text-[#9e9e9e] hover:text-[#1a1a1a] cursor-pointer"
            >
              {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
            <div className="flex items-center gap-2 ml-1">
              <div className="w-8 h-8 rounded-lg bg-[#1a1a1a] flex items-center justify-center text-white font-bold text-sm">
                H
              </div>
              <span className="font-extrabold text-sm tracking-tight leading-none">Hiring Panel</span>
            </div>
          </div>
          
          <button
            onClick={onLogout}
            className="p-1.5 hover:bg-[#fafafa] rounded-lg text-red-600 cursor-pointer"
            title="Keluar"
          >
            <LogOut size={18} />
          </button>
        </header>

        {/* Mobile Sidebar overlay */}
        <AnimatePresence>
          {sidebarOpen && (
            <>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 0.5 }}
                exit={{ opacity: 0 }}
                onClick={() => setSidebarOpen(false)}
                className="fixed inset-0 bg-black/40 z-40 lg:hidden"
              />
              <motion.div
                initial={{ x: '-100%' }}
                animate={{ x: 0 }}
                exit={{ x: '-100%' }}
                transition={{ type: 'spring', damping: 25, stiffness: 200 }}
                className="fixed top-0 bottom-0 left-0 w-64 bg-white text-[#4a4a4a] border-r border-[#e5e5e5] z-50 p-6 flex flex-col justify-between shadow-2xl lg:hidden"
              >
                <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-lg bg-[#1a1a1a] flex items-center justify-center text-white font-bold text-sm">
                        H
                      </div>
                      <span className="font-extrabold text-[#1a1a1a] text-sm">Hiring Admin</span>
                    </div>
                    <button onClick={() => setSidebarOpen(false)} className="text-[#9e9e9e] hover:text-[#1a1a1a] p-1 cursor-pointer">
                      <X size={18} />
                    </button>
                  </div>

                  <div className="bg-[#fafafa] border border-[#e5e5e5] p-3 rounded-xl flex items-center gap-2">
                    <div className="w-7 h-7 rounded-full bg-[#1a1a1a] text-white flex items-center justify-center font-bold text-xs uppercase">
                      {session.user.nama.charAt(0)}
                    </div>
                    <div>
                      <h4 className="font-bold text-xs text-[#1a1a1a]">{session.user.nama}</h4>
                      <span className="text-[9px] text-[#9e9e9e]">Role: {session.user.role}</span>
                    </div>
                  </div>

                  <nav className="space-y-1">
                    {[
                      { id: 'overview', label: 'Overview Analitik', icon: LayoutDashboard },
                      { id: 'lamaran', label: 'Tabel Lamaran', icon: FileSpreadsheet },
                      { id: 'jobs', label: 'Kelola Lowongan (Job)', icon: Briefcase },
                      { id: 'kategori', label: 'Kategori Divisi', icon: Tags },
                      { id: 'akun', label: 'Manajemen Akun', icon: Users }
                    ].map(item => (
                      <button
                        key={item.id}
                        onClick={() => {
                          setActiveTab(item.id as MenuTab);
                          reloadData();
                          setSidebarOpen(false);
                        }}
                        className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                          activeTab === item.id 
                            ? 'bg-[#1a1a1a] text-white' 
                            : 'hover:bg-[#f5f5f5] text-[#4a4a4a] hover:text-[#1a1a1a]'
                        }`}
                      >
                        <item.icon size={15} />
                        {item.label}
                      </button>
                    ))}
                  </nav>
                </div>

                <button
                  onClick={onLogout}
                  className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-xs font-bold text-red-600 hover:bg-red-50 border border-transparent hover:border-red-600 cursor-pointer"
                >
                  <LogOut size={15} />
                  Logout Sesi Admin
                </button>
              </motion.div>
            </>
          )}
        </AnimatePresence>

        {/* ================= MAIN CONTENT CONTAINER ================= */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 relative">
          {/* Top floating alerts */}
          <AnimatePresence>
            {alert && (
              <motion.div
                initial={{ opacity: 0, y: -20, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -20, scale: 0.95 }}
                className={`fixed top-4 right-4 z-50 max-w-md w-full px-4 py-3 rounded-xl shadow-lg border text-xs flex items-start gap-2.5 ${
                  alert.type === 'success' 
                    ? 'bg-zinc-900 border-zinc-800 text-white' 
                    : 'bg-red-50 border-red-100 text-red-800'
                }`}
              >
                {alert.type === 'success' ? (
                  <div className="w-5 h-5 bg-white text-zinc-900 rounded-full flex items-center justify-center flex-shrink-0 font-bold">✓</div>
                ) : (
                  <div className="w-5 h-5 bg-red-500 text-white rounded-full flex items-center justify-center flex-shrink-0 font-bold">!</div>
                )}
                <div className="flex-1">
                  <span className="font-bold">{alert.type === 'success' ? 'Sukses: ' : 'Peringatan: '}</span>
                  {alert.message}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="max-w-7xl mx-auto space-y-6">
            
            {/* ==================== SUB-TAB: OVERVIEW ANALITIK ==================== */}
            {activeTab === 'overview' && (
              <div className="space-y-6">
                {/* Dashboard Title & Filter bar */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-[#e5e5e5] p-4 sm:p-5 rounded-[24px] shadow-sm">
                  <div>
                    <h2 className="text-xl font-extrabold text-[#1a1a1a] leading-none">Selamat Datang, {session.user.nama}!</h2>
                    <p className="text-[#9e9e9e] text-xs mt-1.5">Gunakan penyaring tanggal di kanan untuk menyesuaikan ringkasan performa rekrutmen.</p>
                  </div>

                  {/* Filter Periode */}
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#4a4a4a]">
                    <span className="font-bold text-[#9e9e9e]">Periode:</span>
                    <input
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="px-2.5 py-1.5 border border-[#e5e5e5] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1a1a1a]/10 focus:border-[#1a1a1a] text-xs bg-[#fafafa]"
                    />
                    <span className="text-[#9e9e9e]">s/d</span>
                    <input
                      type="date"
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      className="px-2.5 py-1.5 border border-[#e5e5e5] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1a1a1a]/10 focus:border-[#1a1a1a] text-xs bg-[#fafafa]"
                    />
                    <button
                      onClick={reloadData}
                      className="p-1.5 text-[#9e9e9e] hover:text-[#1a1a1a] hover:bg-[#fafafa] rounded-lg border border-[#e5e5e5] transition-colors cursor-pointer"
                      title="Segarkan data"
                    >
                      <RefreshCw size={14} />
                    </button>
                  </div>
                </div>

                {/* Stat Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  {/* Card 1: Total Apply */}
                  <div className="bg-white border border-[#e5e5e5] rounded-[24px] p-6 shadow-sm flex items-center justify-between">
                    <div className="space-y-1">
                      <span className="text-[#9e9e9e] text-xs font-bold uppercase tracking-wider">Total Lamaran Masuk</span>
                      <p className="text-3xl font-extrabold text-[#1a1a1a] leading-none mt-1">{filteredAppsForOverview.length}</p>
                      <p className="text-[10px] text-[#9e9e9e] mt-1.5">Pendaftaran dalam rentang tanggal terpilih</p>
                    </div>
                    <div className="w-12 h-12 rounded-xl bg-[#fafafa] border border-[#e5e5e5] text-[#1a1a1a] flex items-center justify-center">
                      <FileSpreadsheet size={22} />
                    </div>
                  </div>

                  {/* Card 2: Total Job Published */}
                  <div className="bg-white border border-[#e5e5e5] rounded-[24px] p-6 shadow-sm flex items-center justify-between">
                    <div className="space-y-1">
                      <span className="text-[#9e9e9e] text-xs font-bold uppercase tracking-wider">Total Lowongan Aktif</span>
                      <p className="text-3xl font-extrabold text-[#1a1a1a] leading-none mt-1">{filteredPublishedJobs.length}</p>
                      <p className="text-[10px] text-[#9e9e9e] mt-1.5">Posisi berstatus Published hingga {endDate}</p>
                    </div>
                    <div className="w-12 h-12 rounded-xl bg-[#fafafa] border border-[#e5e5e5] text-[#1a1a1a] flex items-center justify-center">
                      <Briefcase size={22} />
                    </div>
                  </div>
                </div>

                {/* Visual Charts section */}
                <DashboardCharts 
                  applications={filteredAppsForOverview} 
                  jobs={jobs} 
                  categories={categories} 
                />
              </div>
            )}


            {/* ==================== SUB-TAB: TABEL LAMARAN ==================== */}
            {activeTab === 'lamaran' && (
              <div className="bg-white border border-[#e5e5e5] rounded-[24px] shadow-sm overflow-hidden flex flex-col">
                {/* Header controls */}
                <div className="p-5 border-b border-[#e5e5e5] flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <h3 className="font-extrabold text-[#1a1a1a] text-lg leading-tight font-sans">Seluruh Berkas Lamaran Pekerjaan</h3>
                    <p className="text-[#9e9e9e] text-xs mt-1.5">Daftar pelamar diurutkan berdasarkan berkas masuk terlama dahulu (Older applied_at first).</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    {/* Search name, email, or job */}
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[#9e9e9e]" size={14} />
                      <input
                        type="text"
                        placeholder="Cari nama, email, job..."
                        value={searchApp}
                        onChange={(e) => { setSearchApp(e.target.value); setAppPage(1); }}
                        className="pl-8 pr-3 py-1.5 bg-[#fafafa] border border-[#e5e5e5] rounded-lg text-xs text-[#1a1a1a] focus:outline-none focus:ring-2 focus:ring-[#1a1a1a]/10 focus:border-[#1a1a1a] font-medium w-48"
                      />
                    </div>

                    {/* Filter by Job */}
                    <select
                      value={filterJobApp}
                      onChange={(e) => { setFilterJobApp(e.target.value); setAppPage(1); }}
                      className="px-2 py-1.5 bg-[#fafafa] border border-[#e5e5e5] rounded-lg text-xs text-[#4a4a4a] focus:outline-none focus:ring-2 focus:ring-[#1a1a1a]/10 font-medium cursor-pointer"
                    >
                      <option value="All">Semua Posisi Lowongan</option>
                      {jobs.map(j => (
                        <option key={j.id} value={j.id}>{j.nama_job}</option>
                      ))}
                    </select>

                    {/* Filter by Status */}
                    <select
                      value={filterStatusApp}
                      onChange={(e) => { setFilterStatusApp(e.target.value); setAppPage(1); }}
                      className="px-2 py-1.5 bg-[#fafafa] border border-[#e5e5e5] rounded-lg text-xs text-[#4a4a4a] focus:outline-none focus:ring-2 focus:ring-[#1a1a1a]/10 font-medium cursor-pointer"
                    >
                      <option value="All">Semua Status</option>
                      <option value="Need Action">Need Action</option>
                      <option value="Tolak">Tolak</option>
                      <option value="Fase Pemberkasan">Fase Pemberkasan</option>
                      <option value="Interview HR">Interview HR</option>
                      <option value="Interview User">Interview User</option>
                      <option value="Dokumen Kontrak">Dokumen Kontrak</option>
                      <option value="Selesai">Selesai</option>
                    </select>
                  </div>
                </div>

                {/* Table Layout */}
                <div className="overflow-x-auto min-h-[300px]">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-[#fafafa] border-b border-[#e5e5e5] text-[10px] font-bold text-[#9e9e9e] uppercase tracking-wider">
                        <th className="py-3 px-4">Pelamar</th>
                        <th className="py-3 px-4">Kontak</th>
                        <th className="py-3 px-4">Lowongan Kerja</th>
                        <th className="py-3 px-4">Divisi &amp; Kategori</th>
                        <th className="py-3 px-4">Tautan Berkas</th>
                        <th className="py-3 px-4 text-center">Status Lamaran</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#e5e5e5] text-xs">
                      {paginatedApps.length > 0 ? (
                        paginatedApps.map(app => {
                          const matchedJob = jobs.find(j => j.id === app.job_id);
                          const matchedCat = matchedJob ? categories.find(c => c.id === matchedJob.kategori_id) : null;

                          return (
                            <tr key={app.id} className="hover:bg-[#fafafa] transition-colors">
                              <td className="py-4 px-4">
                                <div className="space-y-0.5">
                                  <span className="font-extrabold text-[#1a1a1a] text-sm block">{app.nama_pelamar}</span>
                                  <span className="text-[10px] text-[#9e9e9e]">
                                    Apply: {new Date(app.applied_at).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })}
                                  </span>
                                </div>
                              </td>
                              <td className="py-4 px-4 space-y-0.5 text-[#4a4a4a]">
                                <span className="block truncate max-w-[150px] font-medium" title={app.email}>{app.email}</span>
                                <span className="block text-[10px] font-medium text-[#9e9e9e]">{app.no_hp}</span>
                              </td>
                              <td className="py-4 px-4 font-bold text-[#1a1a1a]">
                                {matchedJob ? matchedJob.nama_job : <span className="text-red-600 font-bold">Lowongan Dihapus</span>}
                              </td>
                              <td className="py-4 px-4 space-y-1">
                                <span className="px-1.5 py-0.5 rounded text-[10px] bg-[#fafafa] border border-[#e5e5e5] text-[#1a1a1a] font-bold block w-max">
                                  {matchedCat?.nama_kategori || 'N/A'}
                                </span>
                                <span className="text-[10px] text-[#9e9e9e] block font-semibold mt-1">
                                  {matchedJob?.kategori_job}
                                </span>
                              </td>
                              <td className="py-4 px-4 space-y-1.5">
                                <a
                                  href={app.url_cv}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 font-bold text-[#1a1a1a] underline hover:text-black transition-colors"
                                >
                                  CV Link <ExternalLink size={10} />
                                </a>
                                {app.url_portfolio ? (
                                  <a
                                    href={app.url_portfolio}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="block text-[10px] font-semibold text-[#9e9e9e] underline hover:text-[#1a1a1a] transition-colors"
                                  >
                                    Portfolio Link
                                  </a>
                                ) : (
                                  <span className="block text-[10px] italic text-[#9e9e9e]">No Portfolio</span>
                                )}
                              </td>
                              <td className="py-4 px-4 text-center">
                                <select
                                  value={app.status}
                                  onChange={(e) => handleUpdateAppStatus(app.id, e.target.value as StatusLamaranType)}
                                  className={`px-2.5 py-1.5 border rounded-lg text-xs font-bold focus:outline-none focus:ring-2 focus:ring-[#1a1a1a]/10 cursor-pointer transition-all ${
                                    app.status === 'Need Action' ? 'bg-[#fafafa] border-[#1a1a1a] text-[#1a1a1a]' :
                                    app.status === 'Tolak' ? 'bg-red-50 border-red-200 text-red-700' :
                                    app.status === 'Selesai' ? 'bg-zinc-900 border-zinc-900 text-white' :
                                    'bg-zinc-100 border-zinc-200 text-zinc-800'
                                  }`}
                                >
                                  <option value="Need Action">Need Action</option>
                                  <option value="Tolak">Tolak</option>
                                  <option value="Fase Pemberkasan">Fase Pemberkasan</option>
                                  <option value="Interview HR">Interview HR</option>
                                  <option value="Interview User">Interview User</option>
                                  <option value="Dokumen Kontrak">Dokumen Kontrak</option>
                                  <option value="Selesai">Selesai</option>
                                </select>
                              </td>
                            </tr>
                          );
                        })
                      ) : (
                        <tr>
                          <td colSpan={6} className="text-center py-12 text-[#9e9e9e] italic">
                            Tidak ditemukan berkas lamaran masuk.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Pagination Controls */}
                <div className="p-4 bg-[#fafafa] border-t border-[#e5e5e5] flex items-center justify-between text-xs text-[#9e9e9e]">
                  <div>
                    Menampilkan <span className="font-semibold text-[#1a1a1a]">{filteredApplications.length > 0 ? (appPage - 1) * itemsPerPageApp + 1 : 0}</span> s/d{' '}
                    <span className="font-semibold text-[#1a1a1a]">
                      {Math.min(appPage * itemsPerPageApp, filteredApplications.length)}
                    </span>{' '}
                    dari <span className="font-semibold text-[#1a1a1a]">{filteredApplications.length}</span> lamaran
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      disabled={appPage === 1}
                      onClick={() => setAppPage(appPage - 1)}
                      className="p-1.5 border border-[#e5e5e5] rounded-lg bg-white hover:bg-[#fafafa] disabled:opacity-50 cursor-pointer text-[#1a1a1a] font-medium"
                    >
                      <ChevronLeft size={14} />
                    </button>
                    <span className="px-3 font-semibold text-[#1a1a1a]">Hal {appPage} dari {totalAppPages}</span>
                    <button
                      disabled={appPage === totalAppPages}
                      onClick={() => setAppPage(appPage + 1)}
                      className="p-1.5 border border-[#e5e5e5] rounded-lg bg-white hover:bg-[#fafafa] disabled:opacity-50 cursor-pointer text-[#1a1a1a] font-medium"
                    >
                      <ChevronRight size={14} />
                    </button>
                  </div>
                </div>
              </div>
            )}


            {/* ==================== SUB-TAB: KELOLA LOWONGAN (JOBS) ==================== */}
            {activeTab === 'jobs' && (
              <div className="bg-white border border-slate-100 rounded-2xl shadow-sm overflow-hidden flex flex-col">
                <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h3 className="font-extrabold text-slate-800 text-lg leading-tight">Manajemen Lowongan Pekerjaan</h3>
                    <p className="text-slate-400 text-xs mt-1">Kelola dan terbitkan iklan lowongan rekrutmen internal ataupun eksternal.</p>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={14} />
                      <input
                        type="text"
                        placeholder="Cari lowongan, kota..."
                        value={searchJob}
                        onChange={(e) => { setSearchJob(e.target.value); setJobPage(1); }}
                        className="pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 font-medium w-48"
                      />
                    </div>

                    <button
                      onClick={handleOpenCreateJob}
                      className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 shadow shadow-emerald-600/10 transition-colors"
                    >
                      <Plus size={14} /> Lowongan Baru
                    </button>
                  </div>
                </div>

                <div className="overflow-x-auto min-h-[250px]">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-100 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                        <th className="py-3 px-4">Lowongan Kerja</th>
                        <th className="py-3 px-4">Kategori Job</th>
                        <th className="py-3 px-4">Divisi &amp; Kota</th>
                        <th className="py-3 px-4">Periode</th>
                        <th className="py-3 px-4">Kehadiran</th>
                        <th className="py-3 px-4 text-center">Status</th>
                        <th className="py-3 px-4 text-center">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs">
                      {paginatedJobs.length > 0 ? (
                        paginatedJobs.map(job => {
                          const matchedCat = categories.find(c => c.id === job.kategori_id);
                          return (
                            <tr key={job.id} className="hover:bg-slate-50/50">
                              <td className="py-4 px-4 font-extrabold text-slate-800 text-sm">
                                {job.nama_job}
                              </td>
                              <td className="py-4 px-4">
                                <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                  job.kategori_job === 'Fulltime' ? 'bg-emerald-50 text-emerald-700' :
                                  job.kategori_job === 'Project Based' ? 'bg-sky-50 text-sky-700' :
                                  'bg-amber-50 text-amber-700'
                                }`}>
                                  {job.kategori_job}
                                </span>
                              </td>
                              <td className="py-4 px-4 space-y-0.5">
                                <span className="font-semibold text-[#4a4a4a] block">
                                  {matchedCat?.nama_kategori || <span className="text-red-600 italic">No Division</span>}
                                </span>
                                <span className="text-[10px] text-[#9e9e9e] block mt-0.5">{job.kota}</span>
                              </td>
                              <td className="py-4 px-4 text-[#4a4a4a]">
                                {job.periode_kerja_tipe === 'Ditentukan' ? (
                                  <span className="font-semibold text-[#4a4a4a] block">
                                    {job.periode_start_date} s/d {job.periode_end_date}
                                  </span>
                                ) : (
                                  <span className="italic text-[#9e9e9e]">Tidak Ditentukan</span>
                                )}
                              </td>
                              <td className="py-4 px-4 space-y-0.5">
                                <span className="font-semibold text-[#4a4a4a] block">{job.tipe_kerja}</span>
                                {job.tipe_kerja === 'Mix' && (
                                  <span className="text-[9px] text-[#9e9e9e] truncate block max-w-[140px] font-semibold mt-0.5" title={job.tipe_kerja_deskripsi}>
                                    {job.tipe_kerja_deskripsi}
                                  </span>
                                )}
                              </td>
                              <td className="py-4 px-4 text-center">
                                <span className={`px-2 py-1 rounded text-[10px] font-bold ${
                                  job.status_publish === 'Published' ? 'bg-[#1a1a1a] text-white' :
                                  job.status_publish === 'Closed' ? 'bg-zinc-100 text-[#1a1a1a] border border-[#e5e5e5]' :
                                  'bg-[#fafafa] text-[#9e9e9e] border border-[#e5e5e5]'
                                }`}>
                                  {job.status_publish}
                                </span>
                              </td>
                              <td className="py-4 px-4 text-center">
                                <div className="flex items-center justify-center gap-1.5">
                                  <button
                                    onClick={() => handleOpenEditJob(job)}
                                    className="p-1 text-[#9e9e9e] hover:text-[#1a1a1a] hover:bg-[#fafafa] rounded transition-colors cursor-pointer"
                                    title="Edit lowongan"
                                  >
                                    <Edit size={14} />
                                  </button>
                                  <button
                                    onClick={() => handleDeleteJobAction(job.id, job.nama_job)}
                                    className="p-1 text-[#9e9e9e] hover:text-red-600 hover:bg-red-50 rounded transition-colors cursor-pointer"
                                    title="Hapus lowongan"
                                  >
                                    <Trash2 size={14} />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      ) : (
                        <tr>
                          <td colSpan={7} className="text-center py-12 text-[#9e9e9e] italic">
                            Belum ada lowongan terdaftar. Silakan buat baru!
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Pagination Controls */}
                <div className="p-4 bg-[#fafafa] border-t border-[#e5e5e5] flex items-center justify-between text-xs text-[#9e9e9e]">
                  <div>
                    Menampilkan <span className="font-semibold text-[#1a1a1a]">{filteredJobs.length > 0 ? (jobPage - 1) * itemsPerPageJob + 1 : 0}</span> s/d{' '}
                    <span className="font-semibold text-[#1a1a1a]">
                      {Math.min(jobPage * itemsPerPageJob, filteredJobs.length)}
                    </span>{' '}
                    dari <span className="font-semibold text-[#1a1a1a]">{filteredJobs.length}</span> lowongan
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      disabled={jobPage === 1}
                      onClick={() => setJobPage(jobPage - 1)}
                      className="p-1.5 border border-[#e5e5e5] rounded-lg bg-white hover:bg-[#fafafa] disabled:opacity-50 cursor-pointer text-[#1a1a1a] font-medium"
                    >
                      <ChevronLeft size={14} />
                    </button>
                    <span className="px-3 font-semibold text-[#1a1a1a]">Hal {jobPage} dari {totalJobPages}</span>
                    <button
                      disabled={jobPage === totalJobPages}
                      onClick={() => setJobPage(jobPage + 1)}
                      className="p-1.5 border border-[#e5e5e5] rounded-lg bg-white hover:bg-[#fafafa] disabled:opacity-50 cursor-pointer text-[#1a1a1a] font-medium"
                    >
                      <ChevronRight size={14} />
                    </button>
                  </div>
                </div>
              </div>
            )}


            {/* ==================== SUB-TAB: MASTER KATEGORI ==================== */}
            {activeTab === 'kategori' && (
              <div className="bg-white border border-[#e5e5e5] rounded-[24px] shadow-sm overflow-hidden flex flex-col">
                <div className="p-5 border-b border-[#e5e5e5] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h3 className="font-extrabold text-[#1a1a1a] text-lg leading-tight font-sans">Master Data Kategori Divisi</h3>
                    <p className="text-[#9e9e9e] text-xs mt-1.5">Daftar divisi/kategori yang digunakan sebagai label "Divisi" pada lowongan publik.</p>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[#9e9e9e]" size={14} />
                      <input
                        type="text"
                        placeholder="Cari kategori..."
                        value={searchKategori}
                        onChange={(e) => { setSearchKategori(e.target.value); setKategoriPage(1); }}
                        className="pl-8 pr-3 py-1.5 bg-[#fafafa] border border-[#e5e5e5] rounded-lg text-xs text-[#1a1a1a] focus:outline-none focus:ring-2 focus:ring-[#1a1a1a]/10 focus:border-[#1a1a1a] font-medium w-48"
                      />
                    </div>

                    <button
                      onClick={handleOpenCreateKategori}
                      className="px-3.5 py-1.5 bg-[#1a1a1a] hover:bg-black text-white rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Plus size={14} /> Kategori Baru
                    </button>
                  </div>
                </div>

                <div className="overflow-x-auto min-h-[200px]">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-[#fafafa] border-b border-[#e5e5e5] text-[10px] font-bold text-[#9e9e9e] uppercase tracking-wider">
                        <th className="py-3 px-4">Nama Divisi / Kategori</th>
                        <th className="py-3 px-4">Mitra / Sumber Company</th>
                        <th className="py-3 px-4">Deskripsi</th>
                        <th className="py-3 px-4 text-center">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#e5e5e5] text-xs">
                      {paginatedCategories.length > 0 ? (
                        paginatedCategories.map(cat => (
                          <tr key={cat.id} className="hover:bg-[#fafafa]">
                            <td className="py-4 px-4 font-extrabold text-[#1a1a1a] text-sm font-sans">
                              {cat.nama_kategori}
                            </td>
                            <td className="py-4 px-4">
                              <span className="px-2.5 py-1 rounded-lg text-[10px] font-bold bg-[#fafafa] text-[#1a1a1a] border border-[#e5e5e5] inline-flex items-center gap-1">
                                <Building2 size={10} />
                                {cat.sumber_company}
                              </span>
                            </td>
                            <td className="py-4 px-4 text-[#4a4a4a] max-w-sm">
                              <p className="line-clamp-2 leading-relaxed text-xs">{cat.deskripsi}</p>
                            </td>
                            <td className="py-4 px-4 text-center">
                              <div className="flex items-center justify-center gap-1.5">
                                <button
                                  onClick={() => handleOpenEditKategori(cat)}
                                  className="p-1 text-[#9e9e9e] hover:text-[#1a1a1a] hover:bg-[#fafafa] rounded transition-colors cursor-pointer"
                                  title="Edit"
                                >
                                  <Edit size={14} />
                                </button>
                                <button
                                  onClick={() => handleDeleteKategoriAction(cat.id, cat.nama_kategori)}
                                  className="p-1 text-[#9e9e9e] hover:text-red-600 hover:bg-red-50 rounded transition-colors cursor-pointer"
                                  title="Hapus"
                                >
                                  <Trash2 size={14} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={4} className="text-center py-12 text-[#9e9e9e] italic">
                            Belum ada master divisi terdaftar.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                <div className="p-4 bg-[#fafafa] border-t border-[#e5e5e5] flex items-center justify-between text-xs text-[#9e9e9e]">
                  <div>
                    Menampilkan <span className="font-semibold text-[#1a1a1a]">{filteredCategories.length > 0 ? (kategoriPage - 1) * itemsPerPageKategori + 1 : 0}</span> s/d{' '}
                    <span className="font-semibold text-[#1a1a1a]">
                      {Math.min(kategoriPage * itemsPerPageKategori, filteredCategories.length)}
                    </span>{' '}
                    dari <span className="font-semibold text-[#1a1a1a]">{filteredCategories.length}</span> kategori
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      disabled={kategoriPage === 1}
                      onClick={() => setKategoriPage(kategoriPage - 1)}
                      className="p-1.5 border border-[#e5e5e5] rounded-lg bg-white hover:bg-[#fafafa] disabled:opacity-50 cursor-pointer text-[#1a1a1a] font-medium"
                    >
                      <ChevronLeft size={14} />
                    </button>
                    <span className="px-3 font-semibold text-[#1a1a1a]">Hal {kategoriPage} dari {totalKategoriPages}</span>
                    <button
                      disabled={kategoriPage === totalKategoriPages}
                      onClick={() => setKategoriPage(kategoriPage + 1)}
                      className="p-1.5 border border-[#e5e5e5] rounded-lg bg-white hover:bg-[#fafafa] disabled:opacity-50 cursor-pointer text-[#1a1a1a] font-medium"
                    >
                      <ChevronRight size={14} />
                    </button>
                  </div>
                </div>
              </div>
            )}


            {/* ==================== SUB-TAB: MANAJEMEN USER ==================== */}
            {activeTab === 'akun' && (
              <div className="bg-white border border-[#e5e5e5] rounded-[24px] shadow-sm overflow-hidden flex flex-col">
                <div className="p-5 border-b border-[#e5e5e5] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h3 className="font-extrabold text-[#1a1a1a] text-lg leading-tight font-sans">Manajemen Akun Admin</h3>
                    <p className="text-[#9e9e9e] text-xs mt-1.5">Kelola akses administratif. Akun superadmin bersifat terproteksi dan tidak bisa dihapus.</p>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[#9e9e9e]" size={14} />
                      <input
                        type="text"
                        placeholder="Cari admin..."
                        value={searchUser}
                        onChange={(e) => { setSearchUser(e.target.value); setUserPage(1); }}
                        className="pl-8 pr-3 py-1.5 bg-[#fafafa] border border-[#e5e5e5] rounded-lg text-xs text-[#1a1a1a] focus:outline-none focus:ring-2 focus:ring-[#1a1a1a]/10 focus:border-[#1a1a1a] font-medium w-48"
                      />
                    </div>

                    <button
                      onClick={handleOpenCreateUser}
                      className="px-3.5 py-1.5 bg-[#1a1a1a] hover:bg-black text-white rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Plus size={14} /> Admin Baru
                    </button>
                  </div>
                </div>

                <div className="overflow-x-auto min-h-[200px]">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-[#fafafa] border-b border-[#e5e5e5] text-[10px] font-bold text-[#9e9e9e] uppercase tracking-wider">
                        <th className="py-3 px-4">Nama Lengkap</th>
                        <th className="py-3 px-4">Email / Username</th>
                        <th className="py-3 px-4">Ditugaskan pada Divisi</th>
                        <th className="py-3 px-4">Role Hak Akses</th>
                        <th className="py-3 px-4 text-center">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#e5e5e5] text-xs">
                      {paginatedUsers.length > 0 ? (
                        paginatedUsers.map(u => {
                          const matchedCat = categories.find(c => c.id === u.kategori_id);
                          return (
                            <tr key={u.id} className="hover:bg-[#fafafa]">
                              <td className="py-4 px-4 font-extrabold text-[#1a1a1a] text-sm font-sans">
                                {u.nama} {u.id === session.user.id && <span className="text-[10px] bg-[#1a1a1a] text-white px-1.5 py-0.5 rounded font-bold ml-1.5">Saya</span>}
                              </td>
                              <td className="py-4 px-4 text-[#4a4a4a] font-mono">
                                {u.email}
                              </td>
                              <td className="py-4 px-4 font-semibold text-[#4a4a4a]">
                                {matchedCat?.nama_kategori || <span className="text-[#9e9e9e] italic">Semua Divisi</span>}
                              </td>
                              <td className="py-4 px-4">
                                <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                  u.role === 'superadmin' ? 'bg-red-50 text-red-700 border border-red-100' : 'bg-[#fafafa] text-[#1a1a1a] border border-[#e5e5e5]'
                                }`}>
                                  {u.role}
                                </span>
                              </td>
                              <td className="py-4 px-4 text-center">
                                <div className="flex items-center justify-center gap-1.5">
                                  <button
                                    onClick={() => handleOpenEditUser(u)}
                                    className="p-1 text-[#9e9e9e] hover:text-[#1a1a1a] hover:bg-[#fafafa] rounded transition-colors cursor-pointer"
                                    title="Edit"
                                  >
                                    <Edit size={14} />
                                  </button>
                                  {u.role !== 'superadmin' && (
                                    <button
                                      onClick={() => handleDeleteUserAction(u.id, u.nama)}
                                      className="p-1 text-[#9e9e9e] hover:text-red-600 hover:bg-red-50 rounded transition-colors cursor-pointer"
                                      title="Hapus"
                                    >
                                      <Trash2 size={14} />
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      ) : (
                        <tr>
                          <td colSpan={5} className="text-center py-12 text-[#9e9e9e] italic">
                            Belum ada akun admin terdaftar.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                <div className="p-4 bg-[#fafafa] border-t border-[#e5e5e5] flex items-center justify-between text-xs text-[#9e9e9e]">
                  <div>
                    Menampilkan <span className="font-semibold text-[#1a1a1a]">{filteredUsers.length > 0 ? (userPage - 1) * itemsPerPageUser + 1 : 0}</span> s/d{' '}
                    <span className="font-semibold text-[#1a1a1a]">
                      {Math.min(userPage * itemsPerPageUser, filteredUsers.length)}
                    </span>{' '}
                    dari <span className="font-semibold text-[#1a1a1a]">{filteredUsers.length}</span> admin
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      disabled={userPage === 1}
                      onClick={() => setUserPage(userPage - 1)}
                      className="p-1.5 border border-[#e5e5e5] rounded-lg bg-white hover:bg-[#fafafa] disabled:opacity-50 cursor-pointer text-[#1a1a1a] font-medium"
                    >
                      <ChevronLeft size={14} />
                    </button>
                    <span className="px-3 font-semibold text-[#1a1a1a]">Hal {userPage} dari {totalUserPages}</span>
                    <button
                      disabled={userPage === totalUserPages}
                      onClick={() => setUserPage(userPage + 1)}
                      className="p-1.5 border border-[#e5e5e5] rounded-lg bg-white hover:bg-[#fafafa] disabled:opacity-50 cursor-pointer text-[#1a1a1a] font-medium"
                    >
                      <ChevronRight size={14} />
                    </button>
                  </div>
                </div>
              </div>
            )}

          </div>
        </main>
      </div>


      {/* ========================================================================
         6. MODAL DIALOGS: CREATE / EDIT LOWONGAN JOB
         ======================================================================== */}
      <AnimatePresence>
        {isJobModalOpen && (
          <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-[24px] max-w-3xl w-full max-h-[90vh] overflow-hidden shadow-2xl border border-[#e5e5e5] flex flex-col"
            >
              <div className="p-6 bg-[#fafafa] border-b border-[#e5e5e5] flex items-center justify-between flex-shrink-0">
                <div>
                  <h3 className="font-extrabold text-[#1a1a1a] text-lg font-sans">
                    {editingJob ? 'Edit Lowongan Pekerjaan' : 'Buat Lowongan Pekerjaan Baru'}
                  </h3>
                  <p className="text-[#9e9e9e] text-xs mt-1">Silakan lengkapi seluruh form data rekrutmen di bawah ini.</p>
                </div>
                <button
                  onClick={() => setIsJobModalOpen(false)}
                  className="text-[#9e9e9e] hover:text-[#1a1a1a] font-semibold p-1 cursor-pointer"
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleSaveJobSubmit} className="flex-1 overflow-y-auto p-6 space-y-5 text-xs">
                {/* Nama Job */}
                <div>
                  <label className="block text-xs font-bold text-[#1a1a1a] mb-1.5">Nama Job / Jabatan *</label>
                  <input
                    type="text"
                    placeholder="Contoh: Senior Recycling Supervisor"
                    value={jobForm.nama_job}
                    onChange={(e) => setJobForm({ ...jobForm, nama_job: e.target.value })}
                    className={`w-full px-3.5 py-2.5 bg-[#fafafa] border rounded-xl text-xs text-[#1a1a1a] placeholder-[#9e9e9e] focus:outline-none focus:ring-2 focus:ring-[#1a1a1a]/10 focus:border-[#1a1a1a] transition-all ${
                      jobFormErrors.nama_job ? 'border-red-400' : 'border-[#e5e5e5]'
                    }`}
                  />
                  {jobFormErrors.nama_job && <span className="text-[10px] text-red-600 mt-1 block font-semibold">{jobFormErrors.nama_job}</span>}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Divisi (Relasi ke Kategori) */}
                  <div>
                    <label className="block text-xs font-bold text-[#1a1a1a] mb-1.5">Divisi (Master Kategori) *</label>
                    <select
                      value={jobForm.kategori_id}
                      onChange={(e) => setJobForm({ ...jobForm, kategori_id: e.target.value })}
                      className="w-full px-3.5 py-2.5 bg-[#fafafa] border border-[#e5e5e5] rounded-xl text-xs text-[#4a4a4a] focus:outline-none focus:ring-2 focus:ring-[#1a1a1a]/10 focus:border-[#1a1a1a] cursor-pointer"
                    >
                      <option value="">-- Pilih Divisi --</option>
                      {categories.map(cat => (
                        <option key={cat.id} value={cat.id}>{cat.nama_kategori} ({cat.sumber_company})</option>
                      ))}
                    </select>
                    {jobFormErrors.kategori_id && <span className="text-[10px] text-red-600 mt-1 block font-semibold">{jobFormErrors.kategori_id}</span>}
                  </div>

                  {/* Kategori Job */}
                  <div>
                    <label className="block text-xs font-bold text-[#1a1a1a] mb-1.5">Kategori Kontrak Kerja *</label>
                    <select
                      value={jobForm.kategori_job}
                      onChange={(e) => setJobForm({ ...jobForm, kategori_job: e.target.value as KategoriJobType })}
                      className="w-full px-3.5 py-2.5 bg-[#fafafa] border border-[#e5e5e5] rounded-xl text-xs text-[#4a4a4a] focus:outline-none focus:ring-2 focus:ring-[#1a1a1a]/10 focus:border-[#1a1a1a] cursor-pointer"
                    >
                      <option value="Fulltime">Fulltime</option>
                      <option value="Project Based">Project Based</option>
                      <option value="Internship">Internship</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Kota */}
                  <div>
                    <label className="block text-xs font-bold text-[#1a1a1a] mb-1.5">Penempatan Kota *</label>
                    <input
                      type="text"
                      placeholder="Contoh: Bandung, Jakarta Selatan"
                      value={jobForm.kota}
                      onChange={(e) => setJobForm({ ...jobForm, kota: e.target.value })}
                      className={`w-full px-3.5 py-2.5 bg-[#fafafa] border rounded-xl text-xs text-[#1a1a1a] focus:outline-none focus:ring-2 focus:ring-[#1a1a1a]/10 focus:border-[#1a1a1a] ${
                        jobFormErrors.kota ? 'border-red-400' : 'border-[#e5e5e5]'
                      }`}
                    />
                    {jobFormErrors.kota && <span className="text-[10px] text-red-600 mt-1 block font-semibold">{jobFormErrors.kota}</span>}
                  </div>

                  {/* Tipe Kerja Kehadiran */}
                  <div>
                    <label className="block text-xs font-bold text-[#1a1a1a] mb-1.5">Skema Kehadiran Kerja *</label>
                    <select
                      value={jobForm.tipe_kerja}
                      onChange={(e) => setJobForm({ ...jobForm, tipe_kerja: e.target.value as TipeKerjaType })}
                      className="w-full px-3.5 py-2.5 bg-[#fafafa] border border-[#e5e5e5] rounded-xl text-xs text-[#4a4a4a] focus:outline-none cursor-pointer"
                    >
                      <option value="Full WFO">Full WFO</option>
                      <option value="Full WFH">Full WFH</option>
                      <option value="Mix">Mix</option>
                    </select>
                  </div>
                </div>

                {/* Conditionally reveal Mix description if Mix */}
                {jobForm.tipe_kerja === 'Mix' && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    className="bg-[#fafafa] p-4 rounded-xl border border-[#e5e5e5]"
                  >
                    <label className="block text-xs font-bold text-[#1a1a1a] mb-1">Deskripsi &amp; Aturan Skema Mix *</label>
                    <input
                      type="text"
                      placeholder="Contoh: 3 Hari Kerja Depo (WFO), 2 Hari Koordinasi Kantor (WFH)"
                      value={jobForm.tipe_kerja_deskripsi}
                      onChange={(e) => setJobForm({ ...jobForm, tipe_kerja_deskripsi: e.target.value })}
                      className={`w-full px-3.5 py-2 bg-white border rounded-xl text-xs text-[#1a1a1a] focus:outline-none ${
                        jobFormErrors.tipe_kerja_deskripsi ? 'border-red-400' : 'border-[#e5e5e5]'
                      }`}
                    />
                    {jobFormErrors.tipe_kerja_deskripsi && <span className="text-[10px] text-red-600 mt-1 block font-semibold">{jobFormErrors.tipe_kerja_deskripsi}</span>}
                  </motion.div>
                )}

                {/* Periode Kerja Toggle */}
                <div className="bg-[#fafafa] p-4 rounded-xl border border-[#e5e5e5] space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="font-bold text-[#1a1a1a] block text-xs font-sans">Periode Durasi Kontrak Kerja</span>
                      <span className="text-[#9e9e9e] text-[10px]">Apakah durasi kerja memiliki rentang tanggal tertentu?</span>
                    </div>
                    <div className="flex items-center bg-zinc-200 p-0.5 rounded-lg">
                      <button
                        type="button"
                        onClick={() => setJobForm({ ...jobForm, periode_kerja_tipe: 'Tidak Ditentukan' })}
                        className={`px-3 py-1.5 rounded-md font-bold text-[10px] transition-all cursor-pointer ${
                          jobForm.periode_kerja_tipe === 'Tidak Ditentukan'
                            ? 'bg-zinc-900 text-white shadow-sm'
                            : 'text-zinc-600 hover:text-zinc-900'
                        }`}
                      >
                        Tidak Ditentukan
                      </button>
                      <button
                        type="button"
                        onClick={() => setJobForm({ ...jobForm, periode_kerja_tipe: 'Ditentukan' })}
                        className={`px-3 py-1.5 rounded-md font-bold text-[10px] transition-all cursor-pointer ${
                          jobForm.periode_kerja_tipe === 'Ditentukan'
                            ? 'bg-zinc-900 text-white shadow-sm'
                            : 'text-zinc-600 hover:text-zinc-900'
                        }`}
                      >
                        Ditentukan
                      </button>
                    </div>
                  </div>

                  {jobForm.periode_kerja_tipe === 'Ditentukan' && (
                    <motion.div
                      initial={{ opacity: 0, y: -5 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="grid grid-cols-2 gap-3 pt-2"
                    >
                      <div>
                        <label className="block text-[10px] font-bold text-[#9e9e9e] mb-1">Tanggal Mulai *</label>
                        <input
                          type="date"
                          value={jobForm.periode_start_date}
                          onChange={(e) => setJobForm({ ...jobForm, periode_start_date: e.target.value })}
                          className={`w-full px-3.5 py-1.5 bg-white border rounded-lg text-xs ${
                            jobFormErrors.periode_start_date ? 'border-red-400' : 'border-[#e5e5e5]'
                          }`}
                        />
                        {jobFormErrors.periode_start_date && <span className="text-[10px] text-red-600 mt-1 block font-semibold">{jobFormErrors.periode_start_date}</span>}
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold text-[#9e9e9e] mb-1">Tanggal Selesai *</label>
                        <input
                          type="date"
                          value={jobForm.periode_end_date}
                          onChange={(e) => setJobForm({ ...jobForm, periode_end_date: e.target.value })}
                          className={`w-full px-3.5 py-1.5 bg-white border rounded-lg text-xs ${
                            jobFormErrors.periode_end_date ? 'border-red-400' : 'border-[#e5e5e5]'
                          }`}
                        />
                        {jobFormErrors.periode_end_date && <span className="text-[10px] text-red-600 mt-1 block font-semibold">{jobFormErrors.periode_end_date}</span>}
                      </div>
                    </motion.div>
                  )}
                </div>

                {/* Deskripsi Job WYSIWYG */}
                <div>
                  <label className="block text-xs font-bold text-[#1a1a1a] mb-1.5">Kualifikasi &amp; Detail Deskripsi Pekerjaan *</label>
                  <RichTextEditor
                    value={jobForm.deskripsi}
                    onChange={(html) => setJobForm({ ...jobForm, deskripsi: html })}
                    placeholder="Masukkan detail kualifikasi, hak & tanggung jawab pekerjaan..."
                  />
                  {jobFormErrors.deskripsi && <span className="text-[10px] text-red-600 mt-1 block font-semibold">{jobFormErrors.deskripsi}</span>}
                </div>

                {/* CTA Apply options */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-[#fafafa] p-4 rounded-xl border border-[#e5e5e5]">
                  <div>
                    <label className="block text-xs font-bold text-[#1a1a1a] mb-1.5">Skema Pendaftaran Pelamar *</label>
                    <select
                      value={jobForm.cta_apply_tipe}
                      onChange={(e) => setJobForm({ ...jobForm, cta_apply_tipe: e.target.value as CtaApplyType })}
                      className="w-full px-3.5 py-2 bg-white border border-[#e5e5e5] rounded-xl text-xs text-[#1a1a1a] focus:outline-none"
                    >
                      <option value="Sistem">Formulir Internal (Sistem)</option>
                      <option value="External Link">Tautan Eksternal (External Link)</option>
                    </select>
                  </div>

                  {jobForm.cta_apply_tipe === 'External Link' ? (
                    <div>
                      <label className="block text-xs font-bold text-[#1a1a1a] mb-1.5">URL Tautan Eksternal *</label>
                      <input
                        type="text"
                        placeholder="https://company.com/apply-here"
                        value={jobForm.cta_external_url}
                        onChange={(e) => setJobForm({ ...jobForm, cta_external_url: e.target.value })}
                        className={`w-full px-3.5 py-2 bg-white border rounded-xl text-xs text-[#1a1a1a] focus:outline-none ${
                          jobFormErrors.cta_external_url ? 'border-red-400' : 'border-[#e5e5e5]'
                        }`}
                      />
                      {jobFormErrors.cta_external_url && <span className="text-[10px] text-red-600 mt-1 block font-semibold">{jobFormErrors.cta_external_url}</span>}
                    </div>
                  ) : (
                    <div className="flex items-center text-[#9e9e9e] italic text-[11px] pt-5">
                      Pelamar akan mengisi formulir internal langsung dari website publik.
                    </div>
                  )}
                </div>

                {/* Status Publish */}
                <div>
                  <label className="block text-xs font-bold text-[#1a1a1a] mb-1.5">Status Publikasi Lowongan *</label>
                  <select
                    value={jobForm.status_publish}
                    onChange={(e) => setJobForm({ ...jobForm, status_publish: e.target.value as StatusPublishType })}
                    className="w-full px-3.5 py-2.5 bg-[#fafafa] border border-[#e5e5e5] rounded-xl text-xs text-[#1a1a1a] focus:outline-none cursor-pointer"
                  >
                    <option value="Draft">Draft (Simpan sementara, tidak tampil di publik)</option>
                    <option value="Published">Published (Tampil di halaman pencarian publik)</option>
                    <option value="Closed">Closed (Ditutup, pendaftaran berakhir)</option>
                  </select>
                </div>

                {/* Save CTAs */}
                <div className="flex gap-3 pt-6 border-t border-[#e5e5e5] flex-shrink-0">
                  <button
                    type="button"
                    onClick={() => setIsJobModalOpen(false)}
                    className="flex-1 py-3 bg-zinc-100 hover:bg-zinc-200 text-[#1a1a1a] rounded-xl font-bold text-xs transition-all cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-3 bg-zinc-900 hover:bg-black text-white rounded-xl font-bold text-xs transition-all cursor-pointer"
                  >
                    Simpan Lowongan Pekerjaan
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>


      {/* ========================================================================
         7. MODAL DIALOGS: CREATE / EDIT MASTER KATEGORI
         ======================================================================== */}
      <AnimatePresence>
        {isKategoriModalOpen && (
          <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-[24px] max-w-md w-full overflow-hidden shadow-2xl border border-[#e5e5e5]"
            >
              <div className="p-6 bg-[#fafafa] border-b border-[#e5e5e5] flex items-center justify-between">
                <div>
                  <h3 className="font-extrabold text-[#1a1a1a] text-base font-sans">
                    {editingKategori ? 'Edit Master Kategori Divisi' : 'Buat Kategori Divisi Baru'}
                  </h3>
                  <p className="text-[#9e9e9e] text-[10px] mt-0.5">Data Kategori akan dipetakan sebagai "Divisi" pada rekrutmen.</p>
                </div>
                <button
                  onClick={() => setIsKategoriModalOpen(false)}
                  className="text-[#9e9e9e] hover:text-[#1a1a1a] font-semibold p-1 cursor-pointer"
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleSaveKategoriSubmit} className="p-6 space-y-4 text-xs">
                {/* Nama Kategori */}
                <div>
                  <label className="block text-xs font-bold text-[#1a1a1a] mb-1.5">Nama Kategori / Divisi *</label>
                  <input
                    type="text"
                    placeholder="Contoh: Climate Advocacy"
                    value={kategoriForm.nama_kategori}
                    onChange={(e) => setKategoriForm({ ...kategoriForm, nama_kategori: e.target.value })}
                    className={`w-full px-3.5 py-2.5 bg-[#fafafa] border rounded-xl text-xs text-[#1a1a1a] focus:outline-none focus:ring-2 focus:ring-[#1a1a1a]/10 focus:border-[#1a1a1a] ${
                      kategoriFormErrors.nama_kategori ? 'border-red-400' : 'border-[#e5e5e5]'
                    }`}
                  />
                  {kategoriFormErrors.nama_kategori && <span className="text-[10px] text-red-600 mt-1 block font-semibold">{kategoriFormErrors.nama_kategori}</span>}
                </div>

                {/* Sumber Company Dropdown */}
                <div>
                  <label className="block text-xs font-bold text-[#1a1a1a] mb-1.5">Sumber Company / Mitra Kerja *</label>
                  <select
                    value={kategoriForm.sumber_company}
                    onChange={(e) => setKategoriForm({ ...kategoriForm, sumber_company: e.target.value as SumberCompanyType })}
                    className="w-full px-3.5 py-2.5 bg-[#fafafa] border border-[#e5e5e5] rounded-xl text-xs text-[#1a1a1a] focus:outline-none cursor-pointer"
                  >
                    <option value="Waste4Change">Waste4Change</option>
                    <option value="Greeneration">Greeneration</option>
                    <option value="Repair">Repair</option>
                    <option value="EcoBali">EcoBali</option>
                    <option value="ecoxyztem">ecoxyztem</option>
                  </select>
                </div>

                {/* Deskripsi */}
                <div>
                  <label className="block text-xs font-bold text-[#1a1a1a] mb-1.5">Deskripsi Ringkas Divisi *</label>
                  <textarea
                    rows={3}
                    placeholder="Jelaskan mengenai cakupan divisi atau visi-misi dari divisi ini..."
                    value={kategoriForm.deskripsi}
                    onChange={(e) => setKategoriForm({ ...kategoriForm, deskripsi: e.target.value })}
                    className={`w-full px-3.5 py-2.5 bg-[#fafafa] border rounded-xl text-xs text-[#1a1a1a] focus:outline-none focus:ring-2 focus:ring-[#1a1a1a]/10 focus:border-[#1a1a1a] ${
                      kategoriFormErrors.deskripsi ? 'border-red-400' : 'border-[#e5e5e5]'
                    }`}
                  />
                  {kategoriFormErrors.deskripsi && <span className="text-[10px] text-red-600 mt-1 block font-semibold">{kategoriFormErrors.deskripsi}</span>}
                </div>

                {/* CTAs */}
                <div className="flex gap-3 pt-4 border-t border-[#e5e5e5]">
                  <button
                    type="button"
                    onClick={() => setIsKategoriModalOpen(false)}
                    className="flex-1 py-2.5 bg-zinc-100 hover:bg-zinc-200 text-[#1a1a1a] rounded-xl font-bold text-xs cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-2.5 bg-zinc-900 hover:bg-black text-white rounded-xl font-bold text-xs cursor-pointer"
                  >
                    Simpan Kategori
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>


      {/* ========================================================================
         8. MODAL DIALOGS: CREATE / EDIT AKUN ADMIN
         ======================================================================== */}
      <AnimatePresence>
        {isUserModalOpen && (
          <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-[24px] max-w-md w-full overflow-hidden shadow-2xl border border-[#e5e5e5]"
            >
              <div className="p-6 bg-[#fafafa] border-b border-[#e5e5e5] flex items-center justify-between">
                <div>
                  <h3 className="font-extrabold text-[#1a1a1a] text-base font-sans">
                    {editingUser ? 'Edit Akun Admin' : 'Buat Akun Admin Baru'}
                  </h3>
                  <p className="text-[#9e9e9e] text-[10px] mt-0.5">Tambahkan atau modifikasi kredensial akses administratif.</p>
                </div>
                <button
                  onClick={() => setIsUserModalOpen(false)}
                  className="text-[#9e9e9e] hover:text-[#1a1a1a] font-semibold p-1 cursor-pointer"
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleSaveUserSubmit} className="p-6 space-y-4 text-xs">
                {/* Nama Lengkap */}
                <div>
                  <label className="block text-xs font-bold text-[#1a1a1a] mb-1.5">Nama Lengkap Admin *</label>
                  <input
                    type="text"
                    placeholder="Masukkan nama lengkap"
                    value={userForm.nama}
                    onChange={(e) => setUserForm({ ...userForm, nama: e.target.value })}
                    className={`w-full px-3.5 py-2.5 bg-[#fafafa] border rounded-xl text-xs text-[#1a1a1a] focus:outline-none focus:ring-2 focus:ring-[#1a1a1a]/10 focus:border-[#1a1a1a] ${
                      userFormErrors.nama ? 'border-red-400' : 'border-[#e5e5e5]'
                    }`}
                  />
                  {userFormErrors.nama && <span className="text-[10px] text-red-600 mt-1 block font-semibold">{userFormErrors.nama}</span>}
                </div>

                {/* Divisi Penempatan */}
                <div>
                  <label className="block text-xs font-bold text-[#1a1a1a] mb-1.5">Ditugaskan pada Divisi *</label>
                  <select
                    value={userForm.kategori_id}
                    onChange={(e) => setUserForm({ ...userForm, kategori_id: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-[#fafafa] border border-[#e5e5e5] rounded-xl text-xs text-[#1a1a1a] focus:outline-none cursor-pointer"
                  >
                    {categories.map(cat => (
                      <option key={cat.id} value={cat.id}>{cat.nama_kategori} ({cat.sumber_company})</option>
                    ))}
                  </select>
                </div>

                {/* Email / Username */}
                <div>
                  <label className="block text-xs font-bold text-[#1a1a1a] mb-1.5">Email / Username Login *</label>
                  <input
                    type="text"
                    placeholder="admin-kreatif atau admin@mail.com"
                    value={userForm.email}
                    onChange={(e) => setUserForm({ ...userForm, email: e.target.value })}
                    disabled={editingUser && editingUser.role === 'superadmin'} // Protect superadmin account name
                    className={`w-full px-3.5 py-2.5 bg-[#fafafa] border rounded-xl text-xs text-[#1a1a1a] focus:outline-none disabled:opacity-60 ${
                      userFormErrors.email ? 'border-red-400' : 'border-[#e5e5e5]'
                    }`}
                  />
                  {userFormErrors.email && <span className="text-[10px] text-red-600 mt-1 block font-semibold">{userFormErrors.email}</span>}
                </div>

                {/* Password */}
                <div>
                  <label className="block text-xs font-bold text-[#1a1a1a] mb-1.5">
                    Password {editingUser && '(Kosongkan jika tidak diubah)'} *
                  </label>
                  <input
                    type="password"
                    placeholder="••••••••"
                    value={userForm.password}
                    onChange={(e) => setUserForm({ ...userForm, password: e.target.value })}
                    className={`w-full px-3.5 py-2.5 bg-[#fafafa] border rounded-xl text-xs text-[#1a1a1a] focus:outline-none focus:ring-2 focus:ring-[#1a1a1a]/10 focus:border-[#1a1a1a] ${
                      userFormErrors.password ? 'border-red-400' : 'border-[#e5e5e5]'
                    }`}
                  />
                  {userFormErrors.password && <span className="text-[10px] text-red-600 mt-1 block font-semibold">{userFormErrors.password}</span>}
                </div>

                {/* Role */}
                <div>
                  <label className="block text-xs font-bold text-[#1a1a1a] mb-1.5">Tingkatan Hak Akses (Role) *</label>
                  <select
                    value={userForm.role}
                    onChange={(e) => setUserForm({ ...userForm, role: e.target.value as 'superadmin' | 'admin' })}
                    disabled={editingUser && editingUser.role === 'superadmin'} // Superadmin remains superadmin
                    className="w-full px-3.5 py-2.5 bg-[#fafafa] border border-[#e5e5e5] rounded-xl text-xs text-[#1a1a1a] focus:outline-none disabled:opacity-60 cursor-pointer"
                  >
                    <option value="admin">Admin Standar</option>
                    <option value="superadmin">Superadmin</option>
                  </select>
                </div>

                {/* CTAs */}
                <div className="flex gap-3 pt-4 border-t border-[#e5e5e5]">
                  <button
                    type="button"
                    onClick={() => setIsUserModalOpen(false)}
                    className="flex-1 py-2.5 bg-zinc-100 hover:bg-zinc-200 text-[#1a1a1a] rounded-xl font-bold text-xs cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-2.5 bg-zinc-900 hover:bg-black text-white rounded-xl font-bold text-xs cursor-pointer"
                  >
                    Simpan Akun
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
