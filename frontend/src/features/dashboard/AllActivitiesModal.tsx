'use client';

import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Clock,
  FileSpreadsheet,
  Sprout,
  X,
} from 'lucide-react';
import { formatRelativeTime } from '@/lib/geo';
import { TimelineItem } from '@/types';

interface AllActivitiesModalProps {
  isOpen: boolean;
  timeline: TimelineItem[];
  activitiesPage: number;
  setActivitiesPage: React.Dispatch<React.SetStateAction<number>>;
  onClose: () => void;
}

export function TimelineItemRow({ item }: { item: TimelineItem }) {
  let IconComponent = Sprout;
  let iconColor = 'text-blue-400';
  let accentBorder = 'border-l-2 border-l-gray-500/30 pl-3';

  if (item.type === 'anomali') {
    IconComponent = AlertTriangle;
    iconColor = 'text-red-400';
    accentBorder = 'border-l-2 border-l-red-500 pl-3';
  } else if (item.type === 'panen') {
    IconComponent = CheckCircle2;
    iconColor = 'text-emerald-400';
    accentBorder = 'border-l-2 border-l-emerald-500 pl-3';
  } else if (item.type === 'checklist') {
    IconComponent = ClipboardCheck;
    iconColor = 'text-green-400';
    accentBorder = 'border-l-2 border-l-green-500 pl-3';
  } else if (item.type === 'analisis') {
    IconComponent = FileSpreadsheet;
    iconColor = 'text-amber-400';
    accentBorder =
      item.severity === 'success'
        ? 'border-l-2 border-l-emerald-500 pl-3'
        : item.severity === 'warning'
          ? 'border-l-2 border-l-red-500 pl-3'
          : 'border-l-2 border-l-blue-400 pl-3';
  }

  return (
    <div
      className={`flex items-start md:items-center gap-3 py-3.5 transition-all first:pt-0 last:pb-0 ${accentBorder}`}
    >
      <div className="p-1.5 rounded-lg bg-white/5 flex items-center justify-center shrink-0">
        <IconComponent className={`w-4 h-4 ${iconColor}`} />
      </div>
      <div className="flex-grow min-w-0 pr-2">
        <p className="text-xs text-text-main font-medium leading-relaxed break-words">
          {item.message}
        </p>
        <span className="text-[10px] text-text-muted md:hidden block mt-1">
          {formatRelativeTime(item.timestamp)}
        </span>
      </div>
      <span className="text-[10px] text-text-muted shrink-0 hidden md:block ml-auto font-medium">
        {formatRelativeTime(item.timestamp)}
      </span>
    </div>
  );
}

export default function AllActivitiesModal({
  isOpen,
  timeline,
  activitiesPage,
  setActivitiesPage,
  onClose,
}: AllActivitiesModalProps) {
  const itemsPerPage = 10;
  const totalPages = Math.ceil(timeline.length / itemsPerPage);
  const paginatedItems = timeline.slice(
    (activitiesPage - 1) * itemsPerPage,
    activitiesPage * itemsPerPage
  );

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[999] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ duration: 0.3, ease: 'easeOut' }}
            className="bg-zinc-950 border border-white/10 w-full max-w-2xl rounded-2xl flex flex-col max-h-[80vh] shadow-2xl overflow-hidden"
          >
            <div className="flex items-center justify-between p-5 border-b border-white/10">
              <h3 className="font-bold text-text-main text-base flex items-center gap-2">
                <Clock className="w-5 h-5 text-primary-light" />
                <span>Semua Riwayat Aktivitas</span>
              </h3>
              <button
                onClick={onClose}
                className="p-1.5 hover:bg-white/10 rounded-full transition-all text-text-muted hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-grow p-5 overflow-y-auto no-scrollbar">
              {timeline.length === 0 ? (
                <div className="text-center py-12 text-xs text-text-muted">Belum ada aktivitas.</div>
              ) : (
                <div className="flex flex-col h-full justify-between">
                  <div className="space-y-0 divide-y divide-white/5">
                    {paginatedItems.map((item) => (
                      <TimelineItemRow key={item.id} item={item} />
                    ))}
                  </div>

                  {totalPages > 1 && (
                    <div className="flex items-center justify-between pt-5 mt-4 border-t border-white/10 shrink-0">
                      <button
                        disabled={activitiesPage === 1}
                        onClick={() => setActivitiesPage((prev) => Math.max(prev - 1, 1))}
                        className="px-3 py-1.5 bg-white/5 border border-white/10 hover:bg-white/10 disabled:opacity-40 disabled:hover:bg-white/5 rounded-lg text-xs font-bold text-white transition-all cursor-pointer flex items-center gap-1"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" />
                        <span>Sebelumnya</span>
                      </button>
                      <span className="text-xs text-text-muted">
                        Halaman {activitiesPage} dari {totalPages}
                      </span>
                      <button
                        disabled={activitiesPage === totalPages}
                        onClick={() => setActivitiesPage((prev) => Math.min(prev + 1, totalPages))}
                        className="px-3 py-1.5 bg-white/5 border border-white/10 hover:bg-white/10 disabled:opacity-40 disabled:hover:bg-white/5 rounded-lg text-xs font-bold text-white transition-all cursor-pointer flex items-center gap-1"
                      >
                        <span>Berikutnya</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
