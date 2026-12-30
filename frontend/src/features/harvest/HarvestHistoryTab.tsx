'use client';

import { motion } from 'framer-motion';
import { FileSpreadsheet, Trash2 } from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { RiwayatPanen } from '@/types';

interface HarvestHistoryTabProps {
  panens: RiwayatPanen[];
  onDeleteRiwayat: (riwayatId: string) => void;
}

export default function HarvestHistoryTab({ panens, onDeleteRiwayat }: HarvestHistoryTabProps) {
  return (
    <motion.div
      key="panen"
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 20 }}
      transition={{ duration: 0.3 }}
      className="space-y-6"
    >
      {panens.length > 0 && (
        <div className="bg-bg-card border border-border-light rounded-2xl p-6 h-72">
          <h3 className="text-text-main font-bold mb-4 text-sm">Grafik Pendapatan Panen</h3>
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={[...panens].reverse()}
              margin={{ top: 10, right: 10, left: 15, bottom: 0 }}
            >
              <defs>
                <linearGradient id="colorPendapatan" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#22c55e" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
              <XAxis
                dataKey="tanggalPanen"
                stroke="#666"
                fontSize={11}
                tickLine={false}
                axisLine={false}
                tickFormatter={(val) => {
                  const d = new Date(val);
                  return `${d.getDate()}/${d.getMonth() + 1}`;
                }}
              />
              <YAxis
                stroke="#666"
                fontSize={11}
                tickLine={false}
                axisLine={false}
                tickFormatter={(val) => {
                  if (val >= 1000000) return `Rp ${(val / 1000000).toFixed(1)} Jt`;
                  if (val >= 1000) return `Rp ${(val / 1000).toFixed(0)} Rb`;
                  return `Rp ${val}`;
                }}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#141414',
                  borderColor: 'rgba(255,255,255,0.1)',
                  borderRadius: '8px',
                  color: '#fff',
                  fontSize: '12px',
                }}
                itemStyle={{ color: '#22c55e', fontWeight: 'bold' }}
                formatter={(value) => [
                  `Rp ${Number(value || 0).toLocaleString('id-ID')}`,
                  'Pendapatan',
                ]}
                labelFormatter={(label) => `Tanggal: ${label}`}
              />
              <Area
                type="monotone"
                dataKey="pendapatanEstimasi"
                stroke="#22c55e"
                strokeWidth={3}
                fillOpacity={1}
                fill="url(#colorPendapatan)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}

      <div className="bg-bg-card border border-border-light rounded-2xl p-4 md:p-6 overflow-x-auto no-scrollbar">
        {panens.length > 0 ? (
          <table className="w-full text-left text-xs border-collapse min-w-[700px]">
            <thead>
              <tr className="border-b border-border-medium text-text-muted">
                <th className="pb-3 font-semibold uppercase tracking-wider">Lahan</th>
                <th className="pb-3 font-semibold uppercase tracking-wider">Komoditas</th>
                <th className="pb-3 font-semibold uppercase tracking-wider">Tanggal</th>
                <th className="pb-3 font-semibold uppercase tracking-wider">Kualitas</th>
                <th className="pb-3 font-semibold uppercase tracking-wider">Berat Bersih</th>
                <th className="pb-3 font-semibold uppercase tracking-wider text-right">Estimasi Nilai</th>
                <th className="pb-3 font-semibold uppercase tracking-wider text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {panens.map((p) => (
                <tr key={p.id} className="text-text-main hover:bg-white/[0.01] transition-colors">
                  <td className="py-4.5 font-medium">{p.namaLahan}</td>
                  <td className="py-4.5">{p.varietas}</td>
                  <td className="py-4.5 text-text-muted">{p.tanggalPanen}</td>
                  <td className="py-4.5">
                    {p.statusHasil === 'sukses' ? (
                      <span className="bg-primary/10 text-primary px-2 py-0.5 rounded font-bold uppercase text-[9px]">
                        Melimpah
                      </span>
                    ) : p.statusHasil === 'sebagian' ? (
                      <span className="bg-amber-500/10 text-amber-400 px-2 py-0.5 rounded font-bold uppercase text-[9px]">
                        Sebagian
                      </span>
                    ) : (
                      <span className="bg-red-500/10 text-red-400 px-2 py-0.5 rounded font-bold uppercase text-[9px]">
                        Gagal
                      </span>
                    )}
                  </td>
                  <td className="py-4.5 font-semibold">{p.beratPanen.toLocaleString('id-ID')} Kg</td>
                  <td className="py-4.5 text-right font-extrabold text-primary">
                    Rp {p.pendapatanEstimasi.toLocaleString('id-ID')}
                  </td>
                  <td className="py-4.5 text-right">
                    <button
                      onClick={() => onDeleteRiwayat(p.id)}
                      className="p-1.5 hover:bg-red-500/20 text-text-muted hover:text-red-400 rounded-lg transition-colors"
                      title="Hapus Riwayat Panen"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="text-center py-12">
            <FileSpreadsheet className="w-12 h-12 text-gray-600 mx-auto mb-4" />
            <h3 className="text-text-main font-bold text-lg mb-1">Riwayat Panen Kosong</h3>
            <p className="text-xs text-text-muted max-w-sm mx-auto">
              Belum ada catatan panen yang direkam. Setelah tanaman pada lahan memasuki masa panen, silakan rekam hasil panen Anda di dashboard.
            </p>
          </div>
        )}
      </div>
    </motion.div>
  );
}
