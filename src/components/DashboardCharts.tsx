/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Lamaran, Job, Kategori } from '../types';

interface DashboardChartsProps {
  applications: Lamaran[];
  jobs: Job[];
  categories: Kategori[];
}

export default function DashboardCharts({ applications, jobs, categories }: DashboardChartsProps) {
  const [hoveredPie, setHoveredPie] = useState<number | null>(null);

  // 1. AGGREGATE BY KATEGORI JOB (Fulltime, Project Based, Internship)
  const categoryJobCounts = {
    'Fulltime': 0,
    'Project Based': 0,
    'Internship': 0
  };

  applications.forEach(app => {
    const job = jobs.find(j => j.id === app.job_id);
    if (job && job.kategori_job in categoryJobCounts) {
      categoryJobCounts[job.kategori_job as keyof typeof categoryJobCounts]++;
    }
  });

  const totalPieCount = Object.values(categoryJobCounts).reduce((a, b) => a + b, 0);

  const pieData = [
    { name: 'Fulltime', count: categoryJobCounts['Fulltime'], color: '#1a1a1a', hoverColor: '#000000' }, // Charcoal
    { name: 'Project Based', count: categoryJobCounts['Project Based'], color: '#71717a', hoverColor: '#52525b' }, // Zinc
    { name: 'Internship', count: categoryJobCounts['Internship'], color: '#d4d4d8', hoverColor: '#a1a1aa' } // Silver
  ];

  // DONUT SVG CALCULATIONS
  const radius = 50;
  const strokeWidth = 16;
  const circumference = 2 * Math.PI * radius;
  
  let accumulatedPercent = 0;

  // 2. AGGREGATE BY DIVISI (Kategori nama)
  const divisionCounts: { [key: string]: { count: number; company: string; color: string } } = {};
  
  // Prepopulate with all available categories to ensure they show in chart even if 0
  categories.forEach((cat, index) => {
    const colors = ['bg-[#1a1a1a]', 'bg-zinc-500', 'bg-zinc-400', 'bg-zinc-300', 'bg-zinc-600'];
    divisionCounts[cat.nama_kategori] = {
      count: 0,
      company: cat.sumber_company,
      color: colors[index % colors.length]
    };
  });

  applications.forEach(app => {
    const job = jobs.find(j => j.id === app.job_id);
    if (job) {
      const cat = categories.find(c => c.id === job.kategori_id);
      if (cat) {
        if (!divisionCounts[cat.nama_kategori]) {
          divisionCounts[cat.nama_kategori] = { count: 0, company: cat.sumber_company, color: 'bg-[#1a1a1a]' };
        }
        divisionCounts[cat.nama_kategori].count++;
      }
    }
  });

  const barData = Object.entries(divisionCounts).map(([name, val]) => ({
    name,
    company: val.company,
    count: val.count,
    color: val.color
  })).sort((a, b) => b.count - a.count); // Sorted by highest first

  const maxBarCount = Math.max(...barData.map(d => d.count), 1);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* DONUT CHART - KATEGORI JOB */}
      <div id="chart-kategori-job" className="bg-white border border-[#e5e5e5] rounded-[24px] p-6 shadow-sm flex flex-col justify-between">
        <div>
          <h3 className="font-semibold text-[#1a1a1a] text-base leading-tight font-sans">Distribusi Lamaran berdasarkan Kategori</h3>
          <p className="text-[#9e9e9e] text-xs mt-1.5">Pembagian total lamaran berdasarkan jenis kontrak kerja</p>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-8 my-6">
          {/* SVG Donut */}
          <div className="relative w-40 h-40 flex items-center justify-center">
            {totalPieCount === 0 ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-4">
                <span className="text-slate-300 font-medium text-xs">Tidak Ada Data</span>
              </div>
            ) : (
              <>
                <svg className="w-full h-full transform -rotate-90" viewBox="0 0 120 120">
                  <circle
                    cx="60"
                    cy="60"
                    r={radius}
                    fill="transparent"
                    stroke="#f1f5f9"
                    strokeWidth={strokeWidth}
                  />
                  {pieData.map((slice, index) => {
                    if (slice.count === 0) return null;
                    const percent = slice.count / totalPieCount;
                    const strokeDashoffset = circumference - (percent * circumference);
                    const rotation = (accumulatedPercent * 360);
                    accumulatedPercent += percent;

                    const isHovered = hoveredPie === index;

                    return (
                      <circle
                        key={slice.name}
                        cx="60"
                        cy="60"
                        r={radius}
                        fill="transparent"
                        stroke={isHovered ? slice.hoverColor : slice.color}
                        strokeWidth={isHovered ? strokeWidth + 2 : strokeWidth}
                        strokeDasharray={circumference}
                        strokeDashoffset={strokeDashoffset}
                        transform={`rotate(${rotation} 60 60)`}
                        className="transition-all duration-300 cursor-pointer origin-center"
                        onMouseEnter={() => setHoveredPie(index)}
                        onMouseLeave={() => setHoveredPie(null)}
                      />
                    );
                  })}
                </svg>

                {/* Donut Center Label */}
                <div className="absolute flex flex-col items-center justify-center bg-white rounded-full w-24 h-24 shadow-inner">
                  <span className="text-2xl font-bold text-[#1a1a1a]">
                    {hoveredPie !== null ? pieData[hoveredPie].count : totalPieCount}
                  </span>
                  <span className="text-[10px] uppercase tracking-wider text-[#9e9e9e] font-semibold">
                    {hoveredPie !== null ? pieData[hoveredPie].name : 'Total Apply'}
                  </span>
                </div>
              </>
            )}
          </div>

          {/* Legend Table */}
          <div className="flex-1 w-full space-y-3">
            {pieData.map((slice, index) => {
              const pct = totalPieCount > 0 ? ((slice.count / totalPieCount) * 100).toFixed(0) : '0';
              return (
                <div
                  key={slice.name}
                  className={`flex items-center justify-between p-2 rounded-lg transition-all ${
                    hoveredPie === index ? 'bg-[#fafafa] border-l-4' : 'border-l-4 border-transparent'
                  }`}
                  style={{ borderLeftColor: slice.color }}
                  onMouseEnter={() => setHoveredPie(index)}
                  onMouseLeave={() => setHoveredPie(null)}
                >
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-[#1a1a1a]">{slice.name}</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-bold text-[#1a1a1a]">{slice.count}</span>
                    <span className="text-[#9e9e9e]">({pct}%)</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* BAR CHART - DIVISI (MASTER KATEGORI) */}
      <div id="chart-divisi" className="bg-white border border-[#e5e5e5] rounded-[24px] p-6 shadow-sm flex flex-col justify-between">
        <div>
          <h3 className="font-semibold text-[#1a1a1a] text-base leading-tight font-sans">Distribusi Lamaran berdasarkan Divisi</h3>
          <p className="text-[#9e9e9e] text-xs mt-1.5">Jumlah pelamar per divisi master Kategori (diurutkan terbanyak)</p>
        </div>

        <div className="space-y-4 my-6 flex-1 flex flex-col justify-center">
          {barData.length === 0 ? (
            <div className="text-center p-8 text-slate-300 font-medium text-sm">
              Belum ada data divisi/kategori
            </div>
          ) : (
            barData.map(item => {
              const percentage = (item.count / maxBarCount) * 100;
              return (
                <div key={item.name} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-[#1a1a1a]">{item.name}</span>
                      <span className="px-1.5 py-0.5 rounded text-[10px] bg-[#fafafa] border border-[#e5e5e5] text-[#9e9e9e] font-semibold">
                        {item.company}
                      </span>
                    </div>
                    <span className="font-bold text-[#1a1a1a]">{item.count} pelamar</span>
                  </div>
                  <div className="w-full h-3 bg-zinc-100 rounded-full overflow-hidden border border-[#e5e5e5]">
                    <div
                      className={`h-full ${item.color} rounded-full transition-all duration-1000 ease-out`}
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
