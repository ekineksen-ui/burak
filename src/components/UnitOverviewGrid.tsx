import {ArrowRight, BookOpen} from 'lucide-react';
import type {GradeLevel, LessonWeek, UnitOverview} from '../data/curriculum';

interface UnitOverviewGridProps {
  grade: GradeLevel;
  units: UnitOverview[];
  lessons: LessonWeek[];
  completedWeeks: Record<string, boolean>;
  onSelectUnit: (unitNumber: number) => void;
}

export function UnitOverviewGrid({
  grade,
  units,
  lessons,
  completedWeeks,
  onSelectUnit,
}: UnitOverviewGridProps) {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h2 className="font-display text-xl sm:text-2xl font-semibold text-slate-900">
            {grade}. Sınıf Ünite Dağılımı
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Her ünitenin toplam ders saati, sure/dua hedefleri ve haftalık ilerleme durumu.
          </p>
        </div>
        <p className="text-xs font-mono tabular-nums text-slate-500">
          5 Ünite · 36 Hafta · 72 Ders Saati
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {units.map((unit) => {
          const unitLessons = lessons.filter((l) => l.unitNumber === unit.unitNumber);
          const doneCount = unitLessons.filter((l) => completedWeeks[l.id]).length;
          const totalCount = unitLessons.length;
          const percent = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;

          return (
            <article
              key={`${grade}-unit-${unit.unitNumber}`}
              className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-5"
            >
              <div>
                <div className="flex items-center justify-between gap-3 text-xs text-slate-500 mb-2">
                  <span>{unit.weekRange}</span>
                  <span className="font-mono tabular-nums">{unit.totalHours} Ders Saati</span>
                </div>

                <h3 className="font-display text-lg font-semibold text-slate-900">
                  {unit.unitNumber}. Ünite: {unit.title}
                </h3>

                <p className="mt-2 text-sm text-slate-600 leading-relaxed">{unit.summary}</p>

                <div className="mt-4 pt-4 border-t border-slate-100 space-y-2 text-xs">
                  <div className="flex items-start gap-2 text-slate-700">
                    <BookOpen className="h-3.5 w-3.5 text-teal-700 mt-0.5 shrink-0" aria-hidden="true" />
                    <span>
                      <strong className="font-medium text-slate-900">Sure / Dua:</strong>{' '}
                      {unit.surahOrPrayer}
                    </span>
                  </div>
                  <p className="text-slate-500">
                    <strong className="font-medium text-slate-700">Kavramlar:</strong>{' '}
                    {unit.keyConcepts.join(' · ')}
                  </p>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between text-xs text-slate-600 mb-1.5">
                    <span>İlerleme</span>
                    <span className="font-mono tabular-nums">
                      {doneCount} / {totalCount} Hafta ({percent}%)
                    </span>
                  </div>
                  <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-teal-700 transition-all duration-200"
                      style={{width: `${percent}%`}}
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectUnit(unit.unitNumber)}
                  className="min-h-[40px] px-3.5 py-2 text-xs font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-lg inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
                >
                  <span>Haftaları Gör</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
