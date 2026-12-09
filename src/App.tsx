/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {useCallback, useEffect, useState} from 'react';
import {LoginScreen} from './components/LoginScreen';
import {PlannerWorkspace} from './components/PlannerWorkspace';
import type {GradeLevel} from './data/curriculum';

interface TeacherPlanStateResponse {
  completedWeeks: Record<string, boolean>;
  notes: Record<string, string>;
  lastGrade: GradeLevel;
}

export default function App() {
  // Bearer token held strictly in React memory (not stored in localStorage/sessionStorage)
  const [token, setToken] = useState<string | null>(null);
  const [username, setUsername] = useState<string>('');
  const [loadingState, setLoadingState] = useState<boolean>(false);
  const [completedWeeks, setCompletedWeeks] = useState<Record<string, boolean>>({});
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [lastGrade, setLastGrade] = useState<GradeLevel>(5);

  const loadPlanState = useCallback(async (authToken: string) => {
    setLoadingState(true);
    try {
      const response = await fetch('/api/plan-state', {
        headers: {Authorization: `Bearer ${authToken}`},
      });
      if (response.status === 401) {
        setToken(null);
        setUsername('');
        return;
      }
      if (response.ok) {
        const data = (await response.json()) as TeacherPlanStateResponse;
        setCompletedWeeks(data.completedWeeks || {});
        setNotes(data.notes || {});
        setLastGrade(data.lastGrade === 6 || data.lastGrade === 7 ? data.lastGrade : 5);
      }
    } finally {
      setLoadingState(false);
    }
  }, []);

  useEffect(() => {
    if (token) {
      void loadPlanState(token);
    }
  }, [token, loadPlanState]);

  async function persistState(patch: {
    completedWeeks?: Record<string, boolean>;
    notes?: Record<string, string>;
    lastGrade?: GradeLevel;
  }) {
    if (!token) {
      return;
    }
    try {
      const response = await fetch('/api/plan-state', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(patch),
      });
      if (response.status === 401) {
        setToken(null);
        setUsername('');
      }
    } catch {
      // Keep optimistic state responsive; server sync retries on next action
    }
  }

  function handleLoginSuccess(authToken: string, loggedUser: string) {
    setToken(authToken);
    setUsername(loggedUser);
  }

  function handleLogout() {
    setToken(null);
    setUsername('');
  }

  function handleToggleComplete(weekId: string) {
    setCompletedWeeks((prev) => {
      const next = {...prev};
      if (next[weekId]) {
        delete next[weekId];
      } else {
        next[weekId] = true;
      }
      void persistState({completedWeeks: next});
      return next;
    });
  }

  async function handleSaveNote(weekId: string, note: string) {
    const trimmed = note.trim();
    const nextNotes = {...notes};
    if (trimmed.length > 0) {
      nextNotes[weekId] = note;
    } else {
      delete nextNotes[weekId];
    }
    setNotes(nextNotes);
    await persistState({notes: nextNotes});
  }

  function handleGradeChange(grade: GradeLevel) {
    setLastGrade(grade);
    void persistState({lastGrade: grade});
  }

  if (!token) {
    return <LoginScreen onLoginSuccess={handleLoginSuccess} />;
  }

  if (loadingState) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="bg-white border border-slate-200 rounded-xl px-8 py-6 text-center">
          <p className="font-display text-lg font-semibold text-slate-900">
            Ders planları yükleniyor...
          </p>
          <p className="mt-1 text-sm text-slate-500">5., 6. ve 7. sınıf kayıtları hazırlanıyor.</p>
        </div>
      </div>
    );
  }

  return (
    <PlannerWorkspace
      username={username}
      initialGrade={lastGrade}
      completedWeeks={completedWeeks}
      notes={notes}
      onGradeChange={handleGradeChange}
      onToggleComplete={handleToggleComplete}
      onSaveNote={handleSaveNote}
      onLogout={handleLogout}
    />
  );
}
