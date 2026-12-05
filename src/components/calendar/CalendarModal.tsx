import React, { useState } from 'react';
import {
  format,
  addMonths,
  subMonths,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  isSameMonth,
  isSameDay,
  addDays,
} from 'date-fns';
import { ChevronLeft, ChevronRight, X, Calendar as CalendarIcon, Sparkles } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Memory } from '@/types/database';

interface CalendarModalProps {
  isOpen: boolean;
  onClose: () => void;
  memories: Memory[];
  onSelectDateToCreate?: (dateStr: string) => void;
}

/**
 * Monthly calendar modal highlighting dates that already have a saved memory
 * and letting either partner jump to an existing memory or create one on an open date.
 */
export const CalendarModal: React.FC<CalendarModalProps> = ({
  isOpen,
  onClose,
  memories,
  onSelectDateToCreate,
}) => {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const navigate = useNavigate();

  if (!isOpen) return null;

  // Build dates lookup map
  const memoryDatesMap = new Map<string, Memory>();
  memories.forEach((m) => {
    memoryDatesMap.set(m.memory_date, m);
  });

  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(monthStart);
  const startDate = startOfWeek(monthStart);
  const endDate = endOfWeek(monthEnd);

  const prevMonth = () => setCurrentMonth(subMonths(currentMonth, 1));
  const nextMonth = () => setCurrentMonth(addMonths(currentMonth, 1));

  // Build calendar matrix
  const days: Date[] = [];
  let day = startDate;
  while (day <= endDate) {
    days.push(day);
    day = addDays(day, 1);
  }

  const handleDayClick = (date: Date) => {
    const formatted = format(date, 'yyyy-MM-dd');
    const existing = memoryDatesMap.get(formatted);

    if (existing) {
      // Navigate directly to that memory!
      onClose();
      navigate(`/memories/${existing.id}`);
    } else if (onSelectDateToCreate) {
      // Pick this date to create memory
      onClose();
      onSelectDateToCreate(formatted);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-fadeIn">
      <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-7 shadow-romantic border border-scrapbook-pink-100 flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-gray-100">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-scrapbook-pink-100 flex items-center justify-center text-scrapbook-pink-500">
              <CalendarIcon className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-scrapbook-dark text-base sm:text-lg">Our Love Calendar</h3>
              <p className="text-[11px] text-scrapbook-softgray">Every heartbeat on the calendar</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Month Navigation */}
        <div className="flex items-center justify-between py-4">
          <button
            type="button"
            onClick={prevMonth}
            className="p-2 rounded-xl hover:bg-scrapbook-pink-50 text-scrapbook-pink-600 transition-colors"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <h4 className="font-bold text-scrapbook-dark text-base tracking-wide">
            {format(currentMonth, 'MMMM yyyy')}
          </h4>
          <button
            type="button"
            onClick={nextMonth}
            className="p-2 rounded-xl hover:bg-scrapbook-pink-50 text-scrapbook-pink-600 transition-colors"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        {/* Day of Week Headers */}
        <div className="grid grid-cols-7 gap-1 text-center text-xs font-semibold text-scrapbook-softgray mb-2">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
            <div key={d} className="py-1">
              {d}
            </div>
          ))}
        </div>

        {/* Calendar Grid */}
        <div className="grid grid-cols-7 gap-1">
          {days.map((d, idx) => {
            const dateStr = format(d, 'yyyy-MM-dd');
            const hasMemory = memoryDatesMap.has(dateStr);
            const isCurrentMonth = isSameMonth(d, currentMonth);
            const isToday = isSameDay(d, new Date());

            return (
              <button
                key={idx}
                type="button"
                onClick={() => handleDayClick(d)}
                disabled={!isCurrentMonth}
                className={`relative aspect-square rounded-2xl flex flex-col items-center justify-center p-1 transition-all ${
                  !isCurrentMonth
                    ? 'opacity-20 cursor-default'
                    : hasMemory
                    ? 'bg-scrapbook-pink-100/80 hover:bg-scrapbook-pink-200 text-scrapbook-pink-600 font-bold shadow-soft scale-105 ring-2 ring-scrapbook-pink-300 ring-offset-1'
                    : isToday
                    ? 'border border-scrapbook-pink-400 text-scrapbook-pink-600 font-bold bg-scrapbook-pink-50/50'
                    : 'hover:bg-scrapbook-pink-50 text-scrapbook-dark'
                }`}
              >
                <span className="text-xs">{format(d, 'd')}</span>

                {/* Pixel Heart for Dates with Memories */}
                {hasMemory && (
                  <span className="mt-0.5 text-xs animate-bounce" title="Memory saved!">
                    💗
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Legend */}
        <div className="mt-5 pt-3 border-t border-gray-100 flex items-center justify-between text-[11px] text-scrapbook-softgray">
          <div className="flex items-center gap-1.5">
            <span className="text-xs">💗</span>
            <span>Date with memory</span>
          </div>
          <div className="flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5 text-scrapbook-pink-500" />
            <span>Click any heart to open</span>
          </div>
        </div>
      </div>
    </div>
  );
};
