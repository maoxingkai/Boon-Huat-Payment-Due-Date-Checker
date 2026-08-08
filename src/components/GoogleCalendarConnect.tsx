import React, { useState, useEffect } from 'react';
import { Calendar, CheckCircle2, AlertCircle, RefreshCw, XCircle, ChevronRight, LogOut, DownloadCloud } from 'lucide-react';
import { initAuth, googleSignIn, logout } from '../firebase';
import { User } from 'firebase/auth';

export const GoogleCalendarConnect: React.FC = () => {
  const [isConnected, setIsConnected] = useState<boolean>(false);
  const [isInitializing, setIsInitializing] = useState<boolean>(true);
  const [user, setUser] = useState<User | null>(null);
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState('');
  const [isHovering, setIsHovering] = useState(false);

  useEffect(() => {
    const unsubscribe = initAuth(
      (u) => {
        setUser(u);
        setIsConnected(true);
        setIsInitializing(false);
      },
      () => {
        setUser(null);
        setIsConnected(false);
        setIsInitializing(false);
      }
    );
    return () => unsubscribe();
  }, []);

  const handleConnect = async () => {
    setStatus('loading');
    setErrorMsg('');
    try {
      const result = await googleSignIn();
      if (result) {
        setIsConnected(true);
        setUser(result.user);
        setStatus('success');
      }
    } catch (err: any) {
      console.error('Error initiating Google OAuth via Firebase:', err);
      setStatus('error');
      setErrorMsg(err.message || 'Authentication failed. Please check your pop-up blocker or try again.');
    }
  };

  const handleDisconnect = async () => {
    try {
      await logout();
      setIsConnected(false);
      setUser(null);
      setStatus('idle');
      // Reload page after disconnect to clear any cached states
      window.location.reload();
    } catch (err) {
      console.error('Sign out error', err);
    }
  };

  if (isInitializing) {
     return (
       <div className="flex items-center gap-2 p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-500 animate-pulse w-full sm:w-auto shadow-2xs">
         <RefreshCw className="w-5 h-5 text-slate-400 animate-spin" />
         Checking Workspace connection...
       </div>
     );
  }

  return (
    <div className="bg-white border border-slate-200 rounded-3xl shadow-xs overflow-hidden flex flex-col md:flex-row">
      <div className="p-6 md:p-8 flex-1 flex flex-col justify-center">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center shrink-0">
            <svg viewBox="0 0 24 24" className="w-5 h-5 text-indigo-600" fill="currentColor">
              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
            </svg>
          </div>
          <h3 className="text-xl font-bold text-slate-900 font-display">Google Workspace</h3>
        </div>
        
        <p className="text-slate-500 text-sm leading-relaxed mb-6 max-w-lg">
          Connect your account to sync invoice records directly from Google Sheets and automatically schedule payment due dates in Google Calendar.
        </p>

        {status === 'error' && (
          <div className="mb-4 p-3.5 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            <div className="text-sm text-rose-800">
              <span className="font-bold block mb-1">Connection Failed</span>
              {errorMsg}
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3">
          {isConnected ? (
            <div 
              className="relative inline-block h-12"
              onMouseEnter={() => setIsHovering(true)}
              onMouseLeave={() => setIsHovering(false)}
            >
              <div className={`flex items-center gap-3 bg-emerald-50 border border-emerald-200 px-4 py-2.5 rounded-xl transition-all duration-300 h-full ${isHovering ? 'opacity-0 absolute inset-0' : 'opacity-100'}`}>
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                <div className="flex flex-col">
                  <span className="text-sm font-bold text-emerald-800 leading-none">Connected</span>
                </div>
              </div>
              <button
                onClick={handleDisconnect}
                className={`flex items-center justify-center gap-2 bg-white border border-rose-200 hover:bg-rose-50 hover:border-rose-300 text-rose-700 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all w-full h-full shadow-2xs ${isHovering ? 'opacity-100 relative' : 'opacity-0 absolute inset-0 pointer-events-none'}`}
              >
                <LogOut className="w-4 h-4" />
                Disconnect
              </button>
            </div>
          ) : (
            <button
              onClick={handleConnect}
              disabled={status === 'loading'}
              className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-3 rounded-xl text-sm font-semibold transition-all shadow-md shadow-indigo-500/20 disabled:opacity-70 disabled:cursor-not-allowed group h-12"
            >
              {status === 'loading' ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  Connecting...
                </>
              ) : (
                <>
                  Connect Workspace
                  <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                </>
              )}
            </button>
          )}
        </div>
      </div>
      
      <div className="bg-slate-50 border-t md:border-t-0 md:border-l border-slate-200 p-6 md:p-8 flex-1 md:max-w-xs flex flex-col justify-center gap-4">
        <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Permissions Granted</h4>
        <div className="flex items-start gap-3">
          <div className="w-8 h-8 rounded-full bg-white border border-slate-200 flex items-center justify-center shrink-0 shadow-2xs">
            <DownloadCloud className="w-4 h-4 text-indigo-500" />
          </div>
          <div>
            <h5 className="text-sm font-bold text-slate-800">Google Sheets</h5>
            <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">Read-only access to import master logs.</p>
          </div>
        </div>
        <div className="flex items-start gap-3">
          <div className="w-8 h-8 rounded-full bg-white border border-slate-200 flex items-center justify-center shrink-0 shadow-2xs">
            <Calendar className="w-4 h-4 text-indigo-500" />
          </div>
          <div>
            <h5 className="text-sm font-bold text-slate-800">Google Calendar</h5>
            <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">Write access to schedule payment events.</p>
          </div>
        </div>
      </div>
    </div>
  );
};
