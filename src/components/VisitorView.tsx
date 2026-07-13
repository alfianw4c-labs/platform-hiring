/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Search, MapPin, Calendar, Briefcase, Building2, ArrowRight, ExternalLink, ChevronLeft, Send, CheckCircle, FileText, Globe } from 'lucide-react';
import { Job, Kategori, Lamaran, StatusLamaranType } from '../types';
import { getJobs, getKategori, saveLamaran } from '../utils/db';

interface VisitorViewProps {
  onGoToAdmin: () => void;
}

export default function VisitorView({ onGoToAdmin }: VisitorViewProps) {
  // DB States
  const [jobs, setJobs] = useState<Job[]>(() => getJobs().filter(j => j.status_publish === 'Published'));
  const [categories] = useState<Kategori[]>(() => getKategori());

  // Search & Filter States
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedKategoriJob, setSelectedKategoriJob] = useState<string>('All');
  const [selectedDivisi, setSelectedDivisi] = useState<string>('All');
  const [selectedKota, setSelectedKota] = useState<string>('All');

  // Detail View State
  const [selectedJob, setSelectedJob] = useState<Job | null>(null);

  // Application Modal State
  const [applyJob, setApplyJob] = useState<Job | null>(null);
  const [formData, setFormData] = useState({
    nama_pelamar: '',
    email: '',
    no_hp: '',
    url_cv: '',
    url_portfolio: ''
  });
  const [errors, setErrors] = useState<{ [key: string]: string }>({});
  const [isSuccess, setIsSuccess] = useState(false);

  // Unique Cities list for filter
  const cities = Array.from(new Set(jobs.map(j => j.kota))).sort();

  // Filter Logic
  const filteredJobs = jobs.filter(job => {
    const matchesSearch = job.nama_job.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          job.kota.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesKategoriJob = selectedKategoriJob === 'All' || job.kategori_job === selectedKategoriJob;
    
    const matchesDivisi = selectedDivisi === 'All' || job.kategori_id === selectedDivisi;
    
    const matchesKota = selectedKota === 'All' || job.kota === selectedKota;

    return matchesSearch && matchesKategoriJob && matchesDivisi && matchesKota;
  });

  // Handle Apply Submission
  const handleApplySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newErrors: { [key: string]: string } = {};

    // Validation
    if (!formData.nama_pelamar.trim()) newErrors.nama_pelamar = 'Nama pelamar wajib diisi.';
    
    if (!formData.email.trim()) {
      newErrors.email = 'Email wajib diisi.';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'Format email tidak valid.';
    }

    if (!formData.no_hp.trim()) {
      newErrors.no_hp = 'Nomor HP wajib diisi.';
    } else if (!/^\+?[0-9]{8,15}$/.test(formData.no_hp.replace(/[\s-]/g, ''))) {
      newErrors.no_hp = 'Format nomor HP tidak valid (minimal 8-15 digit angka).';
    }

    if (!formData.url_cv.trim()) {
      newErrors.url_cv = 'Link CV wajib diisi.';
    } else {
      try {
        new URL(formData.url_cv);
      } catch (_) {
        newErrors.url_cv = 'Format URL tidak valid (misal: https://drive.google.com/...)';
      }
    }

    if (formData.url_portfolio.trim()) {
      try {
        new URL(formData.url_portfolio);
      } catch (_) {
        newErrors.url_portfolio = 'Format URL portfolio tidak valid.';
      }
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    // Save Application to DB
    if (applyJob) {
      const newApplication: Lamaran = {
        id: `apply-${Date.now()}`,
        nama_pelamar: formData.nama_pelamar.trim(),
        email: formData.email.trim(),
        no_hp: formData.no_hp.trim(),
        job_id: applyJob.id,
        url_cv: formData.url_cv.trim(),
        url_portfolio: formData.url_portfolio.trim() || undefined,
        status: 'Need Action',
        applied_at: new Date().toISOString()
      };

      saveLamaran(newApplication);
      setIsSuccess(true);
      // Reset form
      setFormData({
        nama_pelamar: '',
        email: '',
        no_hp: '',
        url_cv: '',
        url_portfolio: ''
      });
      setErrors({});
    }
  };

  const triggerApply = (job: Job) => {
    if (job.cta_apply_tipe === 'External Link') {
      if (job.cta_external_url) {
        window.open(job.cta_external_url, '_blank');
      }
    } else {
      setApplyJob(job);
      setIsSuccess(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f5f5f5] flex flex-col font-sans text-[#1a1a1a]">
      {/* HEADER BAR */}
      <header className="sticky top-0 z-40 bg-white border-b border-[#e5e5e5] shadow-sm backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-[#1a1a1a] rounded-lg flex items-center justify-center text-white font-bold text-xs">
              H
            </div>
            <div>
              <h1 className="font-semibold text-[#1a1a1a] text-base tracking-tight leading-none">Hiring Center</h1>
              <span className="text-[10px] text-[#9e9e9e] font-medium uppercase tracking-wider">Green Jobs Network</span>
            </div>
          </div>
          
          <button
            onClick={onGoToAdmin}
            className="text-xs font-semibold px-4 py-2 text-[#4a4a4a] hover:text-[#1a1a1a] hover:bg-[#f5f5f5] rounded-xl transition-all border border-[#e5e5e5]"
          >
            Dashboard Admin &rarr;
          </button>
        </div>
      </header>

      {/* BANNER SEC */}
      {!selectedJob && (
        <section className="bg-white border-b border-[#e5e5e5] py-20 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
          <div className="max-w-4xl mx-auto text-center relative z-10 space-y-4">
            <span className="text-[11px] font-bold tracking-widest text-[#9e9e9e] uppercase block">
              🌱 Temukan Karir Hijau Impianmu
            </span>
            <h2 className="text-4xl sm:text-5xl font-black text-[#1a1a1a] tracking-tight">
              Bangun Masa Depan Berkelanjutan
            </h2>
            <p className="text-[#9e9e9e] text-sm sm:text-base max-w-2xl mx-auto leading-relaxed">
              Bergabunglah dengan organisasi lingkungan terkemuka seperti Waste4Change, Greeneration, EcoBali, dan mitra ecoxyztem untuk mewujudkan bumi yang lestari.
            </p>
          </div>
        </section>
      )}

      {/* MAIN CONTAINER */}
      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
        <AnimatePresence mode="wait">
          {!selectedJob ? (
            /* ================= JOB LISTING PAGE ================= */
            <motion.div
              key="list-view"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.3 }}
              className="space-y-8"
            >
              {/* FILTERS */}
              <div className="bg-white border border-[#e5e5e5] rounded-[24px] p-6 shadow-sm space-y-4">
                <div className="flex flex-col md:flex-row gap-4">
                  {/* Search bar */}
                  <div className="flex-1 relative">
                    <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9e9e9e]" size={18} />
                    <input
                      type="text"
                      placeholder="Cari lowongan atau kota..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="w-full pl-10 pr-4 py-2.5 bg-[#fafafa] border border-[#e5e5e5] rounded-xl text-[#1a1a1a] placeholder-[#9e9e9e] focus:outline-none focus:ring-2 focus:ring-[#1a1a1a]/10 focus:border-[#1a1a1a] transition-all text-sm"
                    />
                  </div>

                  {/* Kategori Job filter */}
                  <div className="w-full md:w-48">
                    <select
                      value={selectedKategoriJob}
                      onChange={(e) => setSelectedKategoriJob(e.target.value)}
                      className="w-full px-3 py-2.5 bg-[#fafafa] border border-[#e5e5e5] rounded-xl text-[#1a1a1a] focus:outline-none focus:ring-2 focus:ring-[#1a1a1a]/10 focus:border-[#1a1a1a] transition-all text-sm"
                    >
                      <option value="All">Kategori (Semua)</option>
                      <option value="Fulltime">Fulltime</option>
                      <option value="Project Based">Project Based</option>
                      <option value="Internship">Internship</option>
                    </select>
                  </div>

                  {/* Divisi (master Kategori) filter */}
                  <div className="w-full md:w-56">
                    <select
                      value={selectedDivisi}
                      onChange={(e) => setSelectedDivisi(e.target.value)}
                      className="w-full px-3 py-2.5 bg-[#fafafa] border border-[#e5e5e5] rounded-xl text-[#1a1a1a] focus:outline-none focus:ring-2 focus:ring-[#1a1a1a]/10 focus:border-[#1a1a1a] transition-all text-sm"
                    >
                      <option value="All">Divisi (Semua)</option>
                      {categories.map(cat => (
                        <option key={cat.id} value={cat.id}>{cat.nama_kategori}</option>
                      ))}
                    </select>
                  </div>

                  {/* Kota filter */}
                  <div className="w-full md:w-44">
                    <select
                      value={selectedKota}
                      onChange={(e) => setSelectedKota(e.target.value)}
                      className="w-full px-3 py-2.5 bg-[#fafafa] border border-[#e5e5e5] rounded-xl text-[#1a1a1a] focus:outline-none focus:ring-2 focus:ring-[#1a1a1a]/10 focus:border-[#1a1a1a] transition-all text-sm"
                    >
                      <option value="All">Kota (Semua)</option>
                      {cities.map(city => (
                        <option key={city} value={city}>{city}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Filter indicators */}
                {(searchTerm || selectedKategoriJob !== 'All' || selectedDivisi !== 'All' || selectedKota !== 'All') && (
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#f5f5f5] text-xs text-[#9e9e9e]">
                    <div>
                      Menampilkan <span className="font-semibold text-[#1a1a1a]">{filteredJobs.length}</span> lowongan pekerjaan
                    </div>
                    <button
                      onClick={() => {
                        setSearchTerm('');
                        setSelectedKategoriJob('All');
                        setSelectedDivisi('All');
                        setSelectedKota('All');
                      }}
                      className="text-[#1a1a1a] font-medium hover:underline"
                    >
                      Reset Semua Filter
                    </button>
                  </div>
                )}
              </div>

              {/* LIST CARDS */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {filteredJobs.length > 0 ? (
                  filteredJobs.map(job => {
                    const matchedCat = categories.find(c => c.id === job.kategori_id);
                    
                    return (
                      <motion.div
                        layout
                        key={job.id}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="bg-white border border-[#e5e5e5] rounded-[24px] p-6 shadow-sm hover:shadow-md hover:border-[#9e9e9e]/30 transition-all flex flex-col justify-between"
                      >
                        <div>
                          {/* Badge header */}
                          <div className="flex items-center justify-between gap-2 mb-4">
                            <span className={`text-[10px] uppercase font-bold tracking-wider px-3 py-1 rounded-full ${
                              job.kategori_job === 'Fulltime' ? 'bg-[#fafafa] text-[#1a1a1a] border border-[#e5e5e5]' :
                              job.kategori_job === 'Project Based' ? 'bg-[#fafafa] text-[#1a1a1a] border border-[#e5e5e5]' :
                              'bg-[#fafafa] text-[#1a1a1a] border border-[#e5e5e5]'
                            }`}>
                              {job.kategori_job}
                            </span>
                            
                            {matchedCat && (
                              <span className="text-[10px] font-semibold text-[#9e9e9e] bg-[#f5f5f5] px-2.5 py-1 rounded-full flex items-center gap-1">
                                <Building2 size={10} />
                                {matchedCat.sumber_company}
                              </span>
                            )}
                          </div>

                          {/* Titles */}
                          <div className="space-y-1">
                            <h3 className="font-bold text-[#1a1a1a] text-lg leading-tight hover:text-[#4a4a4a] transition-colors cursor-pointer" onClick={() => setSelectedJob(job)}>
                              {job.nama_job}
                            </h3>
                            <p className="text-[#9e9e9e] text-xs font-medium">
                              Divisi: <span className="text-[#1a1a1a] font-semibold">{matchedCat?.nama_kategori || 'N/A'}</span>
                            </p>
                          </div>

                          {/* Quick details */}
                          <div className="grid grid-cols-2 gap-y-3 gap-x-2 my-5 text-xs text-[#9e9e9e] border-t border-b border-[#f5f5f5] py-4">
                            <div className="flex items-center gap-2">
                              <MapPin size={14} className="text-[#9e9e9e]" />
                              <span className="text-[#4a4a4a]">{job.kota}</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <Briefcase size={14} className="text-[#9e9e9e]" />
                              <span className="text-[#4a4a4a]">{job.tipe_kerja}</span>
                            </div>
                            <div className="flex items-center gap-2 col-span-2">
                              <Calendar size={14} className="text-[#9e9e9e] flex-shrink-0" />
                              <span className="truncate text-[#4a4a4a]">
                                Periode: {job.periode_kerja_tipe === 'Ditentukan' ? `${job.periode_start_date} s/d ${job.periode_end_date}` : 'Tidak Ditentukan'}
                              </span>
                            </div>
                          </div>

                          {/* Mix description if any */}
                          {job.tipe_kerja === 'Mix' && job.tipe_kerja_deskripsi && (
                            <div className="bg-[#fafafa] rounded-xl p-3 text-xs text-[#4a4a4a] mb-5 border border-[#e5e5e5]">
                              <span className="font-semibold text-[#1a1a1a]">Detail Mix:</span> {job.tipe_kerja_deskripsi}
                            </div>
                          )}
                        </div>

                        {/* CTA Row */}
                        <div className="flex items-center gap-3 mt-4 pt-4 border-t border-[#f5f5f5]">
                          <button
                            onClick={() => setSelectedJob(job)}
                            className="flex-1 text-center py-2.5 text-xs font-semibold text-[#1a1a1a] bg-white hover:bg-[#f5f5f5] border border-[#e5e5e5] rounded-xl transition-all flex items-center justify-center gap-1.5"
                          >
                            Selengkapnya
                          </button>
                          
                          <button
                            onClick={() => triggerApply(job)}
                            className="flex-1 text-center py-2.5 text-xs font-semibold text-white bg-[#1a1a1a] hover:bg-[#333333] rounded-xl transition-all flex items-center justify-center gap-1"
                          >
                            Apply Sekarang
                            {job.cta_apply_tipe === 'External Link' ? <ExternalLink size={12} /> : <ArrowRight size={12} />}
                          </button>
                        </div>
                      </motion.div>
                    );
                  })
                ) : (
                  <div className="col-span-full bg-white border border-[#e5e5e5] rounded-[24px] p-12 text-center text-[#9e9e9e] space-y-3 shadow-sm">
                    <p className="text-sm font-medium">Tidak ada lowongan pekerjaan yang cocok dengan kriteria pencarian Anda.</p>
                    <button
                      onClick={() => {
                        setSearchTerm('');
                        setSelectedKategoriJob('All');
                        setSelectedDivisi('All');
                        setSelectedKota('All');
                      }}
                      className="px-4 py-2 text-xs font-semibold bg-[#1a1a1a] text-white rounded-lg hover:bg-[#333333] transition-all"
                    >
                      Reset Filter
                    </button>
                  </div>
                )}
              </div>
            </motion.div>
          ) : (
            /* ================= JOB DETAIL PAGE ================= */
            <motion.div
              key="detail-view"
              initial={{ opacity: 0, x: 15 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -15 }}
              transition={{ duration: 0.3 }}
              className="grid grid-cols-1 lg:grid-cols-3 gap-8"
            >
              {/* BACK BUTTON AND BODY */}
              <div className="lg:col-span-2 space-y-6">
                <button
                  onClick={() => setSelectedJob(null)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4a4a4a] hover:text-[#1a1a1a] transition-colors"
                >
                  <ChevronLeft size={16} />
                  Kembali ke Daftar Lowongan
                </button>

                <div className="bg-white border border-[#e5e5e5] rounded-[24px] p-6 sm:p-8 shadow-sm space-y-6">
                  {/* Job Header */}
                  <div className="border-b border-[#e5e5e5] pb-6 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <span className={`text-[10px] uppercase font-bold tracking-wider px-3 py-1 rounded-full ${
                        selectedJob.kategori_job === 'Fulltime' ? 'bg-[#fafafa] text-[#1a1a1a] border border-[#e5e5e5]' :
                        selectedJob.kategori_job === 'Project Based' ? 'bg-[#fafafa] text-[#1a1a1a] border border-[#e5e5e5]' :
                        'bg-[#fafafa] text-[#1a1a1a] border border-[#e5e5e5]'
                      }`}>
                        {selectedJob.kategori_job}
                      </span>

                      {categories.find(c => c.id === selectedJob.kategori_id) && (
                        <span className="text-[10px] font-bold text-[#1a1a1a] bg-[#fafafa] border border-[#e5e5e5] px-3 py-1 rounded-full flex items-center gap-1">
                          <Building2 size={12} />
                          {categories.find(c => c.id === selectedJob.kategori_id)?.sumber_company}
                        </span>
                      )}
                    </div>

                    <h2 className="text-2xl sm:text-3xl font-extrabold text-[#1a1a1a] tracking-tight leading-tight">
                      {selectedJob.nama_job}
                    </h2>

                    <div className="flex flex-wrap items-center gap-x-6 gap-y-3 text-xs text-[#9e9e9e]">
                      <div className="flex items-center gap-1.5">
                        <MapPin size={15} className="text-[#9e9e9e]" />
                        <span className="font-medium text-[#4a4a4a]">{selectedJob.kota}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Briefcase size={15} className="text-[#9e9e9e]" />
                        <span className="font-medium text-[#4a4a4a]">Kerja {selectedJob.tipe_kerja}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Building2 size={15} className="text-[#9e9e9e]" />
                        <span className="font-medium text-[#4a4a4a]">
                          Divisi: <strong className="text-[#1a1a1a] font-semibold">{categories.find(c => c.id === selectedJob.kategori_id)?.nama_kategori}</strong>
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* WYSIWYG Description Render */}
                  <div>
                    <h3 className="text-[#1a1a1a] font-bold text-base mb-4 border-l-4 border-[#1a1a1a] pl-3">
                      Kualifikasi &amp; Detail Pekerjaan
                    </h3>
                    <div 
                      className="prose prose-neutral max-w-none text-[#4a4a4a] text-sm leading-relaxed wysiwyg-preview border border-[#e5e5e5] p-6 rounded-[24px] bg-[#fafafa]"
                      dangerouslySetInnerHTML={{ __html: selectedJob.deskripsi }}
                    />
                  </div>
                </div>
              </div>

              {/* FLOATING ACTION CARD */}
              <div className="space-y-6">
                <div className="lg:sticky lg:top-24 bg-white border border-[#e5e5e5] rounded-[24px] p-6 shadow-sm space-y-6">
                  <h4 className="font-bold text-[#1a1a1a] text-xs tracking-wider uppercase border-b border-[#f5f5f5] pb-3">
                    Informasi Lowongan
                  </h4>

                  <div className="space-y-4 text-xs text-[#4a4a4a]">
                    <div>
                      <span className="text-[#9e9e9e] block font-medium mb-1">Periode Kerja</span>
                      <p className="font-bold text-[#1a1a1a] bg-[#fafafa] p-2.5 rounded-lg border border-[#e5e5e5] flex items-center gap-2">
                        <Calendar size={14} className="text-[#1a1a1a]" />
                        {selectedJob.periode_kerja_tipe === 'Ditentukan' 
                          ? `${selectedJob.periode_start_date} s/d ${selectedJob.periode_end_date}` 
                          : 'Tidak Ditentukan'}
                      </p>
                    </div>

                    <div>
                      <span className="text-[#9e9e9e] block font-medium mb-1">Skema Kehadiran</span>
                      <p className="font-bold text-[#1a1a1a] bg-[#fafafa] p-2.5 rounded-lg border border-[#e5e5e5] flex items-center gap-2">
                        <Briefcase size={14} className="text-[#1a1a1a]" />
                        {selectedJob.tipe_kerja}
                      </p>
                    </div>

                    {selectedJob.tipe_kerja === 'Mix' && selectedJob.tipe_kerja_deskripsi && (
                      <div>
                        <span className="text-[#9e9e9e] block font-medium mb-1">Aturan Mix</span>
                        <p className="text-[#4a4a4a] bg-[#fafafa] p-2.5 rounded-lg border border-[#e5e5e5] text-[11px] leading-relaxed">
                          {selectedJob.tipe_kerja_deskripsi}
                        </p>
                      </div>
                    )}

                    {categories.find(c => c.id === selectedJob.kategori_id) && (
                      <div className="border-t border-[#f5f5f5] pt-4 mt-4 space-y-2">
                        <span className="text-[#9e9e9e] block font-medium">Tentang Divisi / Mitra</span>
                        <div className="bg-[#fafafa] p-3 rounded-xl border border-[#e5e5e5]">
                          <strong className="text-[#1a1a1a] text-xs block mb-1">
                            {categories.find(c => c.id === selectedJob.kategori_id)?.nama_kategori} ({categories.find(c => c.id === selectedJob.kategori_id)?.sumber_company})
                          </strong>
                          <p className="text-[11px] text-[#9e9e9e] leading-relaxed">
                            {categories.find(c => c.id === selectedJob.kategori_id)?.deskripsi}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>

                  <button
                    onClick={() => triggerApply(selectedJob)}
                    className="w-full text-center py-3 text-sm font-bold text-white bg-[#1a1a1a] hover:bg-[#333333] rounded-xl transition-all flex items-center justify-center gap-2"
                  >
                    Apply Lowongan Ini
                    {selectedJob.cta_apply_tipe === 'External Link' ? <ExternalLink size={14} /> : <ArrowRight size={14} />}
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* FOOTER */}
      <footer className="bg-white border-t border-slate-100 py-8 text-center text-xs text-slate-400 mt-12">
        <div className="max-w-7xl mx-auto px-4">
          <p>© 2026 Hiring Center — Kampanye & Rekrutmen Masa Depan Hijau Indonesia.</p>
          <p className="mt-1 text-[10px] text-slate-300">Organisasi Terintegrasi: Waste4Change · Greeneration · Repair · EcoBali · ecoxyztem</p>
        </div>
      </footer>

      {/* APPLICATION SYSTEM MODAL */}
      <AnimatePresence>
        {applyJob && (
          <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-[24px] max-w-lg w-full overflow-hidden shadow-2xl border border-[#e5e5e5] relative"
            >
              {/* Header */}
              <div className="p-6 bg-[#fafafa] border-b border-[#e5e5e5] flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-bold text-[#9e9e9e] uppercase tracking-wider block mb-1">
                    Formulir Lamaran Internal
                  </span>
                  <h3 className="font-extrabold text-[#1a1a1a] text-lg leading-tight">
                    Apply: {applyJob.nama_job}
                  </h3>
                </div>
                <button
                  onClick={() => setApplyJob(null)}
                  className="text-[#9e9e9e] hover:text-[#1a1a1a] font-semibold text-lg p-1"
                >
                  ✕
                </button>
              </div>

              {/* Success Screen */}
              {isSuccess ? (
                <div className="p-8 text-center space-y-4">
                  <div className="w-16 h-16 bg-[#fafafa] text-[#1a1a1a] border border-[#e5e5e5] rounded-full flex items-center justify-center mx-auto shadow-inner">
                    <CheckCircle size={32} />
                  </div>
                  <div className="space-y-2">
                    <h4 className="text-xl font-bold text-[#1a1a1a]">Lamaran Terkirim!</h4>
                    <p className="text-[#9e9e9e] text-xs max-w-sm mx-auto leading-relaxed">
                      Terima kasih atas antusiasme Anda. Lamaran Anda untuk posisi <strong>{applyJob.nama_job}</strong> telah berhasil disimpan ke database internal kami dengan status <strong className="text-zinc-800 bg-zinc-100 px-1.5 py-0.5 rounded">Need Action</strong>. Tim HR kami akan segera meninjau profil Anda.
                    </p>
                  </div>
                  <button
                    onClick={() => setApplyJob(null)}
                    className="mt-4 px-6 py-2.5 bg-[#1a1a1a] hover:bg-[#333333] text-white rounded-xl text-xs font-semibold transition-all"
                  >
                    Tutup Formulir
                  </button>
                </div>
              ) : (
                /* Application Form */
                <form onSubmit={handleApplySubmit} className="p-6 space-y-4">
                  {/* Nama Pelamar */}
                  <div>
                    <label className="block text-xs font-bold text-[#4a4a4a] mb-1">Nama Lengkap *</label>
                    <input
                      type="text"
                      placeholder="Masukkan nama lengkap Anda"
                      value={formData.nama_pelamar}
                      onChange={(e) => setFormData({ ...formData, nama_pelamar: e.target.value })}
                      className={`w-full px-3.5 py-2 bg-[#fafafa] border rounded-xl text-xs text-[#1a1a1a] placeholder-[#9e9e9e] focus:outline-none focus:ring-2 focus:ring-[#1a1a1a]/10 focus:border-[#1a1a1a] transition-all ${
                        errors.nama_pelamar ? 'border-red-400 ring-2 ring-red-100' : 'border-[#e5e5e5]'
                      }`}
                    />
                    {errors.nama_pelamar && <span className="text-[10px] text-red-500 mt-1 block">{errors.nama_pelamar}</span>}
                  </div>

                  {/* Email */}
                  <div>
                    <label className="block text-xs font-bold text-[#4a4a4a] mb-1">Alamat Email *</label>
                    <input
                      type="email"
                      placeholder="nama@email.com"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      className={`w-full px-3.5 py-2 bg-[#fafafa] border rounded-xl text-xs text-[#1a1a1a] placeholder-[#9e9e9e] focus:outline-none focus:ring-2 focus:ring-[#1a1a1a]/10 focus:border-[#1a1a1a] transition-all ${
                        errors.email ? 'border-red-400 ring-2 ring-red-100' : 'border-[#e5e5e5]'
                      }`}
                    />
                    {errors.email && <span className="text-[10px] text-red-500 mt-1 block">{errors.email}</span>}
                  </div>

                  {/* No HP */}
                  <div>
                    <label className="block text-xs font-bold text-[#4a4a4a] mb-1">Nomor HP / WhatsApp *</label>
                    <input
                      type="text"
                      placeholder="Contoh: 081234567890"
                      value={formData.no_hp}
                      onChange={(e) => setFormData({ ...formData, no_hp: e.target.value })}
                      className={`w-full px-3.5 py-2 bg-[#fafafa] border rounded-xl text-xs text-[#1a1a1a] placeholder-[#9e9e9e] focus:outline-none focus:ring-2 focus:ring-[#1a1a1a]/10 focus:border-[#1a1a1a] transition-all ${
                        errors.no_hp ? 'border-red-400 ring-2 ring-red-100' : 'border-[#e5e5e5]'
                      }`}
                    />
                    {errors.no_hp && <span className="text-[10px] text-red-500 mt-1 block">{errors.no_hp}</span>}
                  </div>

                  {/* URL CV */}
                  <div>
                    <label className="block text-xs font-bold text-[#4a4a4a] mb-1 flex items-center gap-1.5">
                      <FileText size={12} className="text-[#9e9e9e]" />
                      Tautan/Link URL CV (Google Drive, Dropbox, atau LinkedIn) *
                    </label>
                    <input
                      type="text"
                      placeholder="https://drive.google.com/file/d/..."
                      value={formData.url_cv}
                      onChange={(e) => setFormData({ ...formData, url_cv: e.target.value })}
                      className={`w-full px-3.5 py-2 bg-[#fafafa] border rounded-xl text-xs text-[#1a1a1a] placeholder-[#9e9e9e] focus:outline-none focus:ring-2 focus:ring-[#1a1a1a]/10 focus:border-[#1a1a1a] transition-all ${
                        errors.url_cv ? 'border-red-400 ring-2 ring-red-100' : 'border-[#e5e5e5]'
                      }`}
                    />
                    {errors.url_cv && <span className="text-[10px] text-red-500 mt-1 block">{errors.url_cv}</span>}
                    <span className="text-[9px] text-[#9e9e9e] mt-1 block leading-relaxed">
                      Harap pastikan izin link disetel ke "Publik" agar tim penilai bisa membuka berkas Anda.
                    </span>
                  </div>

                  {/* URL Portfolio */}
                  <div>
                    <label className="block text-xs font-bold text-[#4a4a4a] mb-1 flex items-center gap-1.5">
                      <Globe size={12} className="text-[#9e9e9e]" />
                      Tautan/Link URL Portfolio (Opsional)
                    </label>
                    <input
                      type="text"
                      placeholder="https://github.com/... atau https://behance.net/..."
                      value={formData.url_portfolio}
                      onChange={(e) => setFormData({ ...formData, url_portfolio: e.target.value })}
                      className={`w-full px-3.5 py-2 bg-[#fafafa] border border-[#e5e5e5] rounded-xl text-xs text-[#1a1a1a] placeholder-[#9e9e9e] focus:outline-none focus:ring-2 focus:ring-[#1a1a1a]/10 focus:border-[#1a1a1a] transition-all ${
                        errors.url_portfolio ? 'border-red-400 ring-2 ring-red-100' : ''
                      }`}
                    />
                    {errors.url_portfolio && <span className="text-[10px] text-red-500 mt-1 block">{errors.url_portfolio}</span>}
                  </div>

                  {/* Submit buttons */}
                  <div className="flex gap-3 pt-4 border-t border-[#f5f5f5]">
                    <button
                      type="button"
                      onClick={() => setApplyJob(null)}
                      className="flex-1 py-2.5 bg-slate-100 hover:bg-[#e5e5e5] text-[#4a4a4a] rounded-xl text-xs font-semibold transition-all"
                    >
                      Batal
                    </button>
                    
                    <button
                      type="submit"
                      className="flex-1 py-2.5 bg-[#1a1a1a] hover:bg-[#333333] text-white rounded-xl text-xs font-semibold transition-all flex items-center justify-center gap-1.5"
                    >
                      <Send size={12} />
                      Kirim Lamaran
                    </button>
                  </div>
                </form>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
