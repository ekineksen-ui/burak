import {
  BookMarked,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Save,
  X,
} from 'lucide-react';
import React, {useEffect, useState} from 'react';
import type {LessonWeek} from '../data/curriculum';

interface LessonDetailDrawerProps {
  lesson: LessonWeek | null;
  isCompleted: boolean;
  savedNote: string;
  hasPrev: boolean;
  hasNext: boolean;
  onClose: () => void;
  onToggleComplete: (weekId: string) => void;
  onSaveNote: (weekId: string, note: string) => Promise<void>;
  onNavigate: (direction: 'prev' | 'next') => void;
}

export function LessonDetailDrawer({
  lesson,
  isCompleted,
  savedNote,
  hasPrev,
  hasNext,
  onClose,
  onToggleComplete,
  onSaveNote,
  onNavigate,
}: LessonDetailDrawerProps) {
  const [noteDraft, setNoteDraft] = useState(savedNote);
  const [savingNote, setSavingNote] = useState(false);
  const [noteSavedFeedback, setNoteSavedFeedback] = useState(false);

  useEffect(() => {
    setNoteDraft(savedNote);
    setNoteSavedFeedback(false);
  }, [lesson?.id, savedNote]);

  useEffect(() => {
    if (!lesson) {
      return;
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        onClose();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [lesson, onClose]);

  if (!lesson) {
    return null;
  }

  async function handleNoteSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!lesson) {
      return;
    }
    setSavingNote(true);
    await onSaveNote(lesson.id, noteDraft);
    setSavingNote(false);
    setNoteSavedFeedback(true);
    window.setTimeout(() => setNoteSavedFeedback(false), 2500);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/30 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="drawer-lesson-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-xl h-full bg-white border-l border-slate-200 flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Üst Başlık */}
        <div className="px-6 py-5 border-b border-slate-200 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 font-medium">
              <span>{lesson.grade}. Sınıf</span>
              <span aria-hidden="true">·</span>
              <span>{lesson.term}. Dönem</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{lesson.week}. Hafta</span>
              <span aria-hidden="true">·</span>
              <span>{lesson.dateRange}</span>
            </div>
            <h2
              id="drawer-lesson-title"
              className="mt-1.5 font-display text-xl sm:text-2xl font-semibold text-slate-900 leading-snug text-balance"
            >
              {lesson.topic}
            </h2>
            <p className="mt-1 text-sm text-teal-800 font-medium">
              {lesson.unitNumber}. Ünite: {lesson.unitTitle}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Detay panelini kapat"
            className="h-10 w-10 shrink-0 flex items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 transition-colors"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Kaydırılabilir İçerik */}
        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
          {/* İşlendi Durumu ve Ders Saati */}
          <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-slate-100">
            <div className="flex items-center gap-2 text-sm text-slate-700">
              <Clock className="h-4 w-4 text-slate-400" aria-hidden="true" />
              <span className="font-mono tabular-nums">{lesson.hours} Ders Saati</span>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span className="font-mono text-xs text-slate-500">{lesson.outcomeCode}</span>
            </div>

            <button
              type="button"
              onClick={() => onToggleComplete(lesson.id)}
              className={`min-h-[40px] px-4 py-2 rounded-lg text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 ${
                isCompleted
                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100'
                  : 'bg-slate-900 text-white hover:bg-slate-800'
              }`}
            >
              {isCompleted ? (
                <>
                  <CheckCircle2 className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                  <span>Ders İşlendi</span>
                </>
              ) : (
                <>
                  <Check className="h-4 w-4" aria-hidden="true" />
                  <span>İşlendi Olarak İşaretle</span>
                </>
              )}
            </button>
          </div>

          {lesson.specialWeek && (
            <div className="pb-5 border-b border-slate-100">
              <p className="text-xs font-medium text-amber-800 mb-1">
                Belirli Gün ve Hafta / Akademik Not
              </p>
              <p className="text-sm text-slate-800">{lesson.specialWeek}</p>
            </div>
          )}

          {/* Kazanım / Öğrenme Çıktısı */}
          <section>
            <h3 className="text-xs font-semibold text-slate-500 mb-1.5">
              Kazanım / Öğrenme Çıktısı
            </h3>
            <p className="text-sm sm:text-base text-slate-900 leading-relaxed">
              {lesson.learningOutcome}
            </p>
          </section>

          {/* Anahtar Kavramlar & Sure/Dua */}
          <section className="pt-5 border-t border-slate-100 space-y-4">
            <div>
              <h3 className="text-xs font-semibold text-slate-500 mb-1.5">
                Anahtar Kavramlar
              </h3>
              <p className="text-sm text-slate-800 leading-relaxed">
                {lesson.concepts.join(' · ')}
              </p>
            </div>

            {lesson.prayerOrSurah && (
              <div>
                <h3 className="text-xs font-semibold text-slate-500 mb-1.5">
                  Sure / Dua / Ayet Bağlantısı
                </h3>
                <div className="flex items-center gap-2 text-sm font-medium text-teal-900">
                  <BookMarked className="h-4 w-4 text-teal-700 shrink-0" aria-hidden="true" />
                  <span>{lesson.prayerOrSurah}</span>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <h3 className="text-xs font-semibold text-slate-500 mb-1">Yöntem ve Teknikler</h3>
                <p className="text-sm text-slate-700">{lesson.methods}</p>
              </div>
              <div>
                <h3 className="text-xs font-semibold text-slate-500 mb-1">Araç ve Gereçler</h3>
                <p className="text-sm text-slate-700">{lesson.materials}</p>
              </div>
            </div>
          </section>

          {/* Haftalık Ders İşleniş Akışı */}
          <section className="pt-5 border-t border-slate-100">
            <h3 className="font-display text-base font-semibold text-slate-900 mb-3">
              Ders İşleniş Akışı (40 + 40 dk)
            </h3>
            <div className="space-y-4">
              <div className="pb-3 border-b border-slate-100">
                <p className="text-xs font-semibold text-teal-800 mb-1">
                  1. Giriş ve Dikkat Çekme
                </p>
                <p className="text-sm text-slate-700 leading-relaxed">{lesson.lessonFlow.giris}</p>
              </div>
              <div className="pb-3 border-b border-slate-100">
                <p className="text-xs font-semibold text-teal-800 mb-1">
                  2. Gelişme ve Etkinlik
                </p>
                <p className="text-sm text-slate-700 leading-relaxed">{lesson.lessonFlow.gelisme}</p>
              </div>
              <div>
                <p className="text-xs font-semibold text-teal-800 mb-1">
                  3. Değerlendirme ve Özet
                </p>
                <p className="text-sm text-slate-700 leading-relaxed">
                  {lesson.lessonFlow.degerlendirme}
                </p>
              </div>
            </div>
          </section>

          {/* Öğretmen Notu */}
          <section className="pt-5 border-t border-slate-100">
            <form onSubmit={handleNoteSubmit} className="space-y-3">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="teacher-week-note"
                  className="text-xs font-semibold text-slate-500"
                >
                  Öğretmen / Sınıf İçi Notu
                </label>
                {noteSavedFeedback && (
                  <span className="text-xs font-medium text-emerald-700">Not kaydedildi</span>
                )}
              </div>
              <textarea
                id="teacher-week-note"
                rows={3}
                value={noteDraft}
                onChange={(e) => setNoteDraft(e.target.value)}
                placeholder="Şubeye özel hatırlatma, ödev veya materyal notu ekleyin..."
                className="w-full p-3 text-sm text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-teal-700 focus:ring-2 focus:ring-teal-700/15 transition-colors resize-y"
              />
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={savingNote}
                  className="min-h-[40px] px-4 py-2 text-sm font-medium text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-lg inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
                >
                  <Save className="h-4 w-4" aria-hidden="true" />
                  <span>{savingNote ? 'Kaydediliyor...' : 'Notu Kaydet'}</span>
                </button>
              </div>
            </form>
          </section>
        </div>

        {/* Alt Gezinme */}
        <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between gap-4">
          <button
            type="button"
            disabled={!hasPrev}
            onClick={() => onNavigate('prev')}
            className="min-h-[40px] px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            <span>Önceki Hafta</span>
          </button>

          <button
            type="button"
            disabled={!hasNext}
            onClick={() => onNavigate('next')}
            className="min-h-[40px] px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
          >
            <span>Sonraki Hafta</span>
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
