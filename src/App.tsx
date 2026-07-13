/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { AnimatePresence } from 'motion/react';
import VisitorView from './components/VisitorView';
import AdminLogin from './components/AdminLogin';
import AdminDashboard from './components/AdminDashboard';
import { initializeDB, getCurrentSession, logout, Session } from './utils/db';

type AppView = 'visitor' | 'login' | 'admin';

export default function App() {
  const [view, setView] = useState<AppView>('visitor');
  const [session, setSession] = useState<Session | null>(null);

  // Initialize DB and Check active session on startup
  useEffect(() => {
    initializeDB();
    const activeSession = getCurrentSession();
    if (activeSession) {
      setSession(activeSession);
      setView('admin');
    }
  }, []);

  const handleLoginSuccess = (newSession: Session) => {
    setSession(newSession);
    setView('admin');
  };

  const handleLogout = () => {
    logout();
    setSession(null);
    setView('visitor');
  };

  return (
    <div className="w-full min-h-screen bg-slate-50 selection:bg-emerald-500/30 selection:text-emerald-900">
      <AnimatePresence mode="wait">
        {view === 'visitor' && (
          <div key="visitor" className="w-full min-h-screen">
            <VisitorView 
              onGoToAdmin={() => setView(session ? 'admin' : 'login')} 
            />
          </div>
        )}
        
        {view === 'login' && (
          <div key="login" className="w-full min-h-screen">
            <AdminLogin 
              onLoginSuccess={handleLoginSuccess}
              onGoBack={() => setView('visitor')}
            />
          </div>
        )}
        
        {view === 'admin' && session && (
          <div key="admin" className="w-full min-h-screen">
            <AdminDashboard 
              session={session}
              onLogout={handleLogout}
            />
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
