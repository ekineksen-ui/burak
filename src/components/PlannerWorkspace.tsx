import {
  CheckCircle2,
  Circle,
  Download,
  FileText,
  Printer,
  RotateCcw,
  Search,
} from 'lucide-react';
import {useMemo, useState} from 'react';
import {
  ACADEMIC_YEAR_LABEL,
  CURRICULUM_BY_GRADE,
  UNIT_OVERVIEWS,
} from '../data/curriculum';
import type {GradeLevel, LessonWeek} from '../data/curriculum';
import {LessonDetailDrawer} from './LessonDetailDrawer';
import {UnitOverviewGrid} from './UnitOverviewGrid';

interface PlannerWorkspaceProps {
  username: string;
  initialGrade: GradeLevel;
  completedWeeks: Record<string, boolean>;
  notes: Record<string, string>;
  onGradeChange: (grade: GradeLevel) => void;
  onToggleComplete: (weekId: string) => void;
  onSaveNote: (weekId: string, note: string) => Promise<void>;
  onLogout: () => void;
}

type ViewMode = 'weekly' | 'units';
type TermFilter = 'all' | 1 | 2;
type StatusFilter = 'all' | 'done' | 'pending';

export function PlannerWorkspace({
  username,
  initialGrade,
  completedWeeks,
  notes,
  onGradeChange,
  onToggleComplete,
  onSaveNote,
  onLogout,
}: PlannerWorkspaceProps) {
  const [grade, setGrade] = useState<GradeLevel>(initialGrade);
  const [viewMode, setViewMode] = useState<ViewMode>('weekly');
  const [termFilter, setTermFilter] = useState<TermFilter>('all');
  const [unitFilter, setUnitFilter] = useState<number | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeWeekId, setActiveWeekId] = useState<string | null>(null);

  const lessons = CURRICULUM_BY_GRADE[grade];
  const units = UNIT_OVERVIEWS[grade];

  function handleSelectGrade(nextGrade: GradeLevel) {
    setGrade(nextGrade);
    setUnitFilter('all');
    setActiveWeekId(null);
    onGradeChange(nextGrade);
  }

  const completedCount = useMemo(
    () => lessons.filter((l) => completedWeeks[l.id]).length,
    [lessons, completedWeeks],
  );

  const progressPercent = Math.round((completedCount / lessons.length) * 100);

  const filteredLessons = useMemo(() => {
    const q = searchQuery.trim().toLocaleLowerCase('tr-TR');
    return lessons.filter((item) => {
      if (termFilter !== 'all' && item.term !== termFilter) {
        return false;
      }
      if (unitFilter !== 'all' && item.unitNumber !== unitFilter) {
        return false;
      }
      const isDone = Boolean(completedWeeks[item.id]);
      if (statusFilter === 'done' && !isDone) {
        return false;
      }
      if (statusFilter === 'pending' && isDone) {
        return false;
      }
      if (!q) {
        return true;
      }
      const haystack = [
        item.topic,
        item.unitTitle,
        item.learningOutcome,
        item.outcomeCode,
        item.prayerOrSurah || '',
        item.specialWeek || '',
        item.month,
        ...item.concepts,
      ]
        .join(' ')
        .toLocaleLowerCase('tr-TR');
      return haystack.includes(q);
    });
  }, [lessons, termFilter, unitFilter, statusFilter, searchQuery, completedWeeks]);

  const activeIndex = useMemo(
    () => (activeWeekId ? filteredLessons.findIndex((l) => l.id === activeWeekId) : -1),
    [activeWeekId, filteredLessons],
  );
  const activeLesson: LessonWeek | null = activeIndex >= 0 ? filteredLessons[activeIndex] : null;

  function handleNavigateDrawer(direction: 'prev' | 'next') {
    if (activeIndex < 0) {
      return;
    }
    const target =
      direction === 'prev' ? filteredLessons[activeIndex - 1] : filteredLessons[activeIndex + 1];
    if (target) {
      setActiveWeekId(target.id);
    }
  }

  function resetFilters() {
    setTermFilter('all');
    setUnitFilter('all');
    setStatusFilter('all');
    setSearchQuery('');
  }

  function handleExportCsv() {
    const headers = [
      'Sınıf',
      'Dönem',
      'Hafta',
      'Tarih',
      'Ünite',
      'Konu',
      'Kazanım Kodu',
      'Kazanım',
      'Ders Saati',
      'Sure/Dua',
      'Durum',
      'Öğretmen Notu',
    ];
    const escapeCell = (value: string | number) => {
      const text = String(value ?? '').replace(/"/g, '""');
      return `"${text}"`;
    };
    const rows = filteredLessons.map((item) => [
      `${item.grade}. Sınıf`,
      `${item.term}. Dönem`,
      item.week,
      item.dateRange,
      `${item.unitNumber}. Ünite: ${item.unitTitle}`,
      item.topic,
      item.outcomeCode,
      item.learningOutcome,
      item.hours,
      item.prayerOrSurah || '-',
      completedWeeks[item.id] ? 'İşlendi' : 'Planlandı',
      notes[item.id] || '',
    ]);
    const csvContent =
      '\uFEFF' + [headers, ...rows].map((row) => row.map(escapeCell).join(';')).join('\n');
    const blob = new Blob([csvContent], {type: 'text/csv;charset=utf-8;'});
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `din-kulturu-${grade}-sinif-yillik-plan.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  const hasActiveFilter =
    termFilter !== 'all' ||
    unitFilter !== 'all' ||
    statusFilter !== 'all' ||
    searchQuery.trim().length > 0;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Üst Gezinme Çubuğu — 3 Bölge Sözleşmesi */}
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200 no-print">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-8">
          {/* Bölge 1: Tek Satır Marka */}
          <span className="font-display text-lg font-semibold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
            Din Kültürü Planı
          </span>

          {/* Bölge 2: Sınıf ve Görünüm Sekmeleri */}
          <nav
            aria-label="Sınıf ve görünüm seçimi"
            className="flex items-center gap-5 sm:gap-7 overflow-x-auto"
          >
            {([5, 6, 7] as GradeLevel[]).map((g) => {
              const isSelected = grade === g && viewMode === 'weekly';
              return (
                <button
                  key={g}
                  type="button"
                  onClick={() => {
                    handleSelectGrade(g);
                    setViewMode('weekly');
                  }}
                  className={`relative py-5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:text-teal-700 ${
                    isSelected
                      ? 'text-teal-800 font-semibold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {g}. Sınıf
                  {isSelected && (
                    <span
                      className="absolute inset-x-0 bottom-0 h-0.5 bg-teal-700"
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => setViewMode('units')}
              className={`relative py-5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:text-teal-700 ${
                viewMode === 'units'
                  ? 'text-teal-800 font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Ünite Özeti
              {viewMode === 'units' && (
                <span
                  className="absolute inset-x-0 bottom-0 h-0.5 bg-teal-700"
                  aria-hidden="true"
                />
              )}
            </button>
          </nav>

          {/* Bölge 3: Tek Birincil Eylem */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={onLogout}
              className="min-h-[40px] px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
            >
              Çıkış Yap
            </button>
          </div>
        </div>
      </header>

      {/* Yazdırma Başlığı (Sadece Çıktıda Görünür) */}
      <div className="hidden print:block px-6 py-4 border-b border-slate-300">
        <h1 className="font-display text-xl font-bold">
          {grade}. Sınıf Din Kültürü ve Ahlak Bilgisi Yıllık Ders Planı
        </h1>
        <p className="text-xs text-slate-600 mt-1">
          {ACADEMIC_YEAR_LABEL} · Öğretmen: {username} · Haftalık 2 Ders Saati
        </p>
      </div>

      <main className="flex-1 max-w-[1280px] w-full mx-auto px-4 sm:px-8 py-8 space-y-6">
        {/* Sınıf Başlık ve İlerleme Şeridi */}
        <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-7 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-1.5">
              <span>{ACADEMIC_YEAR_LABEL}</span>
              <span aria-hidden="true">·</span>
              <span>Öğretmen: {username}</span>
              <span aria-hidden="true">·</span>
              <span>MEB Öğretim Programı</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-slate-900 text-balance">
              {grade}. Sınıf Din Kültürü ve Ahlak Bilgisi
            </h1>
            <p className="mt-1.5 text-sm text-slate-600">
              36 Hafta · 72 Ders Saati · 5 Ünite · Haftada 2 Ders Saati
            </p>
          </div>

          <div className="lg:w-80 shrink-0 space-y-2">
            <div className="flex items-center justify-between text-xs text-slate-600">
              <span className="font-medium">Yıllık İşleniş Durumu</span>
              <span className="font-mono tabular-nums text-slate-900 font-medium">
                {completedCount} / {lessons.length} Hafta (%{progressPercent})
              </span>
            </div>
            <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-teal-700 transition-all duration-200"
                style={{width: `${progressPercent}%`}}
              />
            </div>
            <div className="flex items-center justify-between text-xs text-slate-500 no-print">
              <span>Sınıf değiştir:</span>
              <div className="flex items-center gap-3">
                {([5, 6, 7] as GradeLevel[]).map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => handleSelectGrade(g)}
                    className={`font-medium transition-colors whitespace-nowrap ${
                      grade === g
                        ? 'text-teal-800 underline underline-offset-4'
                        : 'text-slate-500 hover:text-slate-900'
                    }`}
                  >
                    {g}. Sınıf
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        {viewMode === 'units' ? (
          <UnitOverviewGrid
            grade={grade}
            units={units}
            lessons={lessons}
            completedWeeks={completedWeeks}
            onSelectUnit={(unitNum) => {
              setUnitFilter(unitNum);
              setViewMode('weekly');
            }}
          />
        ) : (
          <>
            {/* Filtre ve İşlem Araç Çubuğu */}
            <section
              aria-label="Plan filtreleri"
              className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4 no-print"
            >
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                {/* Arama */}
                <div className="relative flex-1 min-w-0">
                  <Search
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Konu, kazanım kodu, sure/dua veya kavram ara..."
                    aria-label="Ders planında ara"
                    className="w-full min-h-[40px] pl-10 pr-4 py-2 text-sm text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-teal-700 focus:ring-2 focus:ring-teal-700/15 transition-colors"
                  />
                </div>

                {/* Dönem Segment Kontrolü */}
                <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg shrink-0">
                  {(
                    [
                      {value: 'all', label: 'Tüm Yıl'},
                      {value: 1, label: '1. Dönem'},
                      {value: 2, label: '2. Dönem'},
                    ] as const
                  ).map((opt) => (
                    <button
                      key={String(opt.value)}
                      type="button"
                      onClick={() => setTermFilter(opt.value)}
                      className={`min-h-[34px] px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                        termFilter === opt.value
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
                <div className="flex flex-wrap items-center gap-3">
                  {/* Ünite Seçimi */}
                  <select
                    value={unitFilter}
                    onChange={(e) => {
                      const val = e.target.value;
                      setUnitFilter(val === 'all' ? 'all' : Number(val));
                    }}
                    aria-label="Ünite filtresi"
                    className="min-h-[40px] px-3 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-teal-700"
                  >
                    <option value="all">Tüm Üniteler (1–5)</option>
                    {units.map((u) => (
                      <option key={u.unitNumber} value={u.unitNumber}>
                        {u.unitNumber}. Ünite: {u.title}
                      </option>
                    ))}
                  </select>

                  {/* Durum Seçimi */}
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
                    aria-label="Tamamlanma durumu filtresi"
                    className="min-h-[40px] px-3 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-teal-700"
                  >
                    <option value="all">Tüm Durumlar</option>
                    <option value="done">İşlenen Haftalar</option>
                    <option value="pending">Planlanan Haftalar</option>
                  </select>

                  {hasActiveFilter && (
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="min-h-[40px] px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Temizle</span>
                    </button>
                  )}
                </div>

                {/* Dışa Aktarım Eylemleri */}
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleExportCsv}
                    className="min-h-[40px] px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>CSV İndir</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="min-h-[40px] px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
                  >
                    <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Yazdır</span>
                  </button>
                </div>
              </div>
            </section>

            {/* Haftalık Plan Tablosu */}
            <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              {filteredLessons.length === 0 ? (
                <div className="py-16 px-6 text-center">
                  <p className="font-display text-lg font-semibold text-slate-900">
                    Aradığınız kriterlere uygun hafta bulunamadı
                  </p>
                  <p className="mt-1.5 text-sm text-slate-600">
                    Farklı bir ünite, dönem veya arama kelimesi deneyebilirsiniz.
                  </p>
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="mt-5 min-h-[40px] px-4 py-2 text-sm font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors whitespace-nowrap"
                  >
                    Tüm Haftaları Göster
                  </button>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                        <th className="py-3.5 px-4 whitespace-nowrap">Hafta</th>
                        <th className="py-3.5 px-4 whitespace-nowrap">Tarih</th>
                        <th className="py-3.5 px-4">Ünite ve Konu</th>
                        <th className="py-3.5 px-4 hidden md:table-cell">Kazanım</th>
                        <th className="py-3.5 px-4 whitespace-nowrap hidden lg:table-cell">
                          Sure / Dua
                        </th>
                        <th className="py-3.5 px-4 whitespace-nowrap text-right no-print">
                          Durum & Plan
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-sm">
                      {filteredLessons.map((item) => {
                        const isDone = Boolean(completedWeeks[item.id]);
                        const hasNote = Boolean(notes[item.id]?.trim());

                        return (
                          <tr
                            key={item.id}
                            className={`transition-colors hover:bg-slate-50/80 ${
                              isDone ? 'bg-emerald-50/20' : ''
                            }`}
                          >
                            <td className="py-3.5 px-4 align-top whitespace-nowrap">
                              <div className="font-mono tabular-nums text-xs font-medium text-slate-900">
                                {String(item.week).padStart(2, '0')}. Hafta
                              </div>
                              <div className="text-xs text-slate-500 mt-0.5">
                                {item.term}. Dönem
                              </div>
                            </td>

                            <td className="py-3.5 px-4 align-top whitespace-nowrap">
                              <div className="text-xs font-medium text-slate-800">
                                {item.dateRange}
                              </div>
                              <div className="font-mono tabular-nums text-xs text-slate-500 mt-0.5">
                                {item.hours} saat
                              </div>
                            </td>

                            <td className="py-3.5 px-4 align-top min-w-[240px]">
                              <div className="text-xs text-teal-800 font-medium">
                                {item.unitNumber}. Ünite · {item.unitTitle}
                              </div>
                              <button
                                type="button"
                                onClick={() => setActiveWeekId(item.id)}
                                className="mt-0.5 text-left font-medium text-slate-900 hover:text-teal-800 transition-colors focus-visible:outline-none focus-visible:underline"
                              >
                                {item.topic}
                              </button>
                              {(item.specialWeek || hasNote) && (
                                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                                  {item.specialWeek && <span>{item.specialWeek}</span>}
                                  {item.specialWeek && hasNote && (
                                    <span aria-hidden="true">·</span>
                                  )}
                                  {hasNote && (
                                    <span className="text-teal-700 font-medium">
                                      Öğretmen notu mevcut
                                    </span>
                                  )}
                                </div>
                              )}
                            </td>

                            <td className="py-3.5 px-4 align-top hidden md:table-cell max-w-md">
                              <div className="font-mono text-xs text-slate-500 mb-0.5">
                                {item.outcomeCode}
                              </div>
                              <p className="text-xs text-slate-700 leading-relaxed line-clamp-2">
                                {item.learningOutcome}
                              </p>
                            </td>

                            <td className="py-3.5 px-4 align-top hidden lg:table-cell max-w-[200px]">
                              <span className="text-xs text-slate-700">
                                {item.prayerOrSurah || '—'}
                              </span>
                            </td>

                            <td className="py-3.5 px-4 align-top text-right whitespace-nowrap no-print">
                              <div className="inline-flex items-center justify-end gap-2">
                                <button
                                  type="button"
                                  onClick={() => onToggleComplete(item.id)}
                                  aria-label={
                                    isDone
                                      ? `${item.week}. hafta işlendi işaretini kaldır`
                                      : `${item.week}. haftayı işlendi olarak işaretle`
                                  }
                                  className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 border transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 ${
                                    isDone
                                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100 hover:text-slate-900'
                                  }`}
                                >
                                  {isDone ? (
                                    <>
                                      <CheckCircle2
                                        className="h-3.5 w-3.5 text-emerald-700"
                                        aria-hidden="true"
                                      />
                                      <span>İşlendi</span>
                                    </>
                                  ) : (
                                    <>
                                      <Circle
                                        className="h-3.5 w-3.5 text-slate-400"
                                        aria-hidden="true"
                                      />
                                      <span>Planlandı</span>
                                    </>
                                  )}
                                </button>

                                <button
                                  type="button"
                                  onClick={() => setActiveWeekId(item.id)}
                                  className="min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-medium text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
                                >
                                  <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                                  <span>Detay</span>
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        )}
      </main>

      <footer className="max-w-[1280px] w-full mx-auto px-4 sm:px-8 py-6 border-t border-slate-200 text-xs text-slate-500 flex flex-wrap items-center justify-between gap-4 no-print">
        <span>Din Kültürü ve Ahlak Bilgisi · 5., 6. ve 7. Sınıf Yıllık Ders Planı</span>
        <span>Haftalık 2 Ders Saati · Toplam 72 Saat / Sınıf</span>
      </footer>

      <LessonDetailDrawer
        lesson={activeLesson}
        isCompleted={activeLesson ? Boolean(completedWeeks[activeLesson.id]) : false}
        savedNote={activeLesson ? notes[activeLesson.id] || '' : ''}
        hasPrev={activeIndex > 0}
        hasNext={activeIndex >= 0 && activeIndex < filteredLessons.length - 1}
        onClose={() => setActiveWeekId(null)}
        onToggleComplete={onToggleComplete}
        onSaveNote={onSaveNote}
        onNavigate={handleNavigateDrawer}
      />
    </div>
  );
}
