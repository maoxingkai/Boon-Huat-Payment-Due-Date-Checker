import React, { useState, useEffect } from 'react';
import { DownloadCloud, CheckCircle2, AlertCircle, Loader2, ArrowRight, Link as LinkIcon, HardDrive, RefreshCw } from 'lucide-react';

interface SheetSyncProps {
  onSyncComplete: () => void;
}

interface DriveFile {
  id: string;
  name: string;
  webViewLink: string;
}

export const SheetSync: React.FC<SheetSyncProps> = ({ onSyncComplete }) => {
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncStatus, setSyncStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [syncMessage, setSyncMessage] = useState('');
  const [syncedCount, setSyncedCount] = useState(0);
  const [sheetUrl, setSheetUrl] = useState('https://docs.google.com/spreadsheets/d/1zwox_UUELcgHDIK9gbvEwYvXGtCWulifniFNqVb3UtY/edit');
  
  const [driveFiles, setDriveFiles] = useState<DriveFile[]>([]);
  const [isLoadingDrive, setIsLoadingDrive] = useState(false);
  const [driveError, setDriveError] = useState('');

  const fetchDriveFiles = async () => {
    setIsLoadingDrive(true);
    setDriveError('');
    try {
      const res = await fetch('/api/drive/files');
      if (res.ok) {
        const data = await res.json();
        setDriveFiles(data.files || []);
      } else {
        setDriveError('Connect your Google Workspace in the header to view your Drive sheets.');
      }
    } catch (err: any) {
      setDriveError('Failed to fetch Drive files.');
    } finally {
      setIsLoadingDrive(false);
    }
  };

  useEffect(() => {
    fetchDriveFiles();
  }, []);

  const handleSync = async () => {
    if (!sheetUrl.trim()) {
      setSyncStatus('error');
      setSyncMessage('Please enter a valid Google Sheet URL.');
      return;
    }
    setIsSyncing(true);
    setSyncStatus('idle');
    setSyncMessage('');

    try {
      const res = await fetch('/api/sync-sheet', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ sheetUrl: sheetUrl.trim() }),
      });
      const data = await res.json();

      if (res.ok && data.success) {
        setSyncStatus('success');
        setSyncedCount(data.count);
        setSyncMessage(`Successfully synchronized ${data.count} transaction(s).`);
        onSyncComplete();
      } else {
        setSyncStatus('error');
        setSyncMessage(data.error || 'Unknown error occurred during sync.');
      }
    } catch (err: any) {
      setSyncStatus('error');
      setSyncMessage(err.message || 'Network error occurred.');
    } finally {
      setIsSyncing(false);
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-xs flex flex-col md:flex-row">
      <div className="p-8 md:w-1/2 flex flex-col">
        <div className="w-12 h-12 bg-indigo-50 text-indigo-600 rounded-xl flex items-center justify-center mb-6 border border-indigo-100">
          <DownloadCloud className="w-6 h-6" />
        </div>
        
        <h2 className="text-2xl font-bold text-slate-900 mb-2 font-display tracking-tight">Sync Google Sheet</h2>
        <p className="text-slate-500 mb-8 leading-relaxed text-sm">
          Import your Boon Huat Payment Due Date Checker records seamlessly. Choose a recent sheet from Google Drive or paste a link directly.
        </p>

        {/* Google Drive Integration */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-3">
            <label className="text-sm font-semibold text-slate-700 flex items-center gap-2">
              <HardDrive className="w-4 h-4 text-slate-400" />
              Recent Google Sheets
            </label>
            <button 
              onClick={fetchDriveFiles} 
              className="text-xs text-indigo-600 font-medium hover:text-indigo-800 flex items-center gap-1 transition-colors"
            >
              <RefreshCw className={`w-3 h-3 ${isLoadingDrive ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
          
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-2 max-h-48 overflow-y-auto">
            {isLoadingDrive ? (
              <div className="p-4 flex items-center justify-center text-slate-400 text-sm gap-2">
                <Loader2 className="w-4 h-4 animate-spin" /> Loading files...
              </div>
            ) : driveError ? (
              <div className="p-4 text-center">
                <p className="text-sm text-slate-500 mb-2">{driveError}</p>
              </div>
            ) : driveFiles.length === 0 ? (
              <div className="p-4 text-center text-sm text-slate-500">
                No spreadsheets found in your Drive.
              </div>
            ) : (
              <ul className="space-y-1">
                {driveFiles.map(file => (
                  <li key={file.id}>
                    <button
                      onClick={() => setSheetUrl(file.webViewLink)}
                      className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium transition-all flex items-center justify-between group ${sheetUrl === file.webViewLink ? 'bg-indigo-50 border-indigo-200 text-indigo-700 shadow-2xs' : 'hover:bg-white border-transparent text-slate-700'}`}
                      style={{ borderWidth: '1px' }}
                    >
                      <span className="truncate pr-4">{file.name}</span>
                      {sheetUrl === file.webViewLink && <CheckCircle2 className="w-4 h-4 text-indigo-500 shrink-0" />}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="mb-8">
          <label className="block text-sm font-semibold text-slate-700 mb-2">Manual Link</label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
              <LinkIcon className="h-5 w-5 text-slate-400" />
            </div>
            <input
              type="text"
              value={sheetUrl}
              onChange={(e) => setSheetUrl(e.target.value)}
              placeholder="https://docs.google.com/spreadsheets/d/..."
              className="block w-full pl-11 pr-4 py-3 border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-sm shadow-2xs transition-all"
            />
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-3 mt-auto">
          <button
            onClick={handleSync}
            disabled={isSyncing}
            className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-3 rounded-xl font-semibold transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed shadow-xs w-full sm:w-auto"
          >
            {isSyncing ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Syncing...
              </>
            ) : (
              <>
                <DownloadCloud className="w-5 h-5" />
                Sync Sheet
              </>
            )}
          </button>
          
          <div className="relative w-full sm:w-auto">
            <input 
              type="file" 
              accept=".csv" 
              onChange={async (event: React.ChangeEvent<HTMLInputElement>) => {
                const file = event.target.files?.[0];
                if (!file) return;
                setIsSyncing(true);
                setSyncStatus('idle');
                setSyncMessage('');
                const reader = new FileReader();
                reader.onload = async (e) => {
                  try {
                    const text = e.target?.result as string;
                    const res = await fetch('/api/invoices/upload', {
                      method: 'POST',
                      headers: { 'Content-Type': 'text/csv' },
                      body: text,
                    });
                    const data = await res.json();
                    
                    if (res.ok && data.success) {
                      setSyncStatus('success');
                      setSyncedCount(data.count);
                      setSyncMessage(`Successfully uploaded ${data.count} transaction(s).`);
                      onSyncComplete();
                    } else {
                      setSyncStatus('error');
                      setSyncMessage(data.error || 'Unknown error occurred during upload.');
                    }
                  } catch (err: any) {
                    setSyncStatus('error');
                    setSyncMessage(err.message || 'Network error occurred.');
                  } finally {
                    setIsSyncing(false);
                  }
                };
                reader.readAsText(file);
              }} 
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            />
            <button disabled={isSyncing} className="bg-white border border-slate-200 text-slate-700 px-6 py-3 rounded-xl font-semibold hover:bg-slate-50 transition-all flex items-center justify-center gap-2 w-full sm:w-auto shadow-2xs">
              Upload CSV
            </button>
          </div>
        </div>
      </div>
      
      <div className="bg-slate-50/50 p-8 md:w-1/2 border-t md:border-t-0 md:border-l border-slate-100 flex flex-col justify-center relative overflow-hidden">
        
        {/* Subtle background decoration */}
        <div className="absolute top-0 right-0 -mr-20 -mt-20 w-64 h-64 bg-indigo-50 rounded-full blur-3xl opacity-50 pointer-events-none"></div>

        <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-6 text-center md:text-left z-10">Sync Status</h3>
        
        <div className="z-10 flex flex-col items-center justify-center min-h-[240px]">
          {syncStatus === 'idle' && !isSyncing && (
            <div className="text-slate-400 flex flex-col items-center text-center w-full max-w-xs">
              <div className="w-16 h-16 rounded-2xl bg-white border border-slate-200 flex items-center justify-center mb-4 shadow-sm">
                <DownloadCloud className="w-8 h-8 text-slate-300" />
              </div>
              <p className="font-medium text-slate-600">Ready for Import</p>
              <p className="text-sm mt-2 leading-relaxed">Select a sheet or upload a CSV to begin synchronizing records.</p>
            </div>
          )}
          
          {isSyncing && (
            <div className="text-indigo-600 flex flex-col items-center text-center w-full max-w-xs">
              <div className="w-16 h-16 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center mb-4 shadow-sm">
                <Loader2 className="w-8 h-8 animate-spin text-indigo-500" />
              </div>
              <p className="font-semibold text-indigo-700">Synchronizing...</p>
              <p className="text-sm text-indigo-600/70 mt-2">Connecting securely to Google servers.</p>
            </div>
          )}

          {syncStatus === 'success' && (
            <div className="text-emerald-600 flex flex-col items-center text-center w-full max-w-xs">
              <div className="w-16 h-16 rounded-2xl bg-emerald-50 border border-emerald-100 flex items-center justify-center mb-4 shadow-sm relative">
                <div className="absolute inset-0 bg-emerald-400 rounded-2xl blur-xl opacity-20"></div>
                <CheckCircle2 className="w-8 h-8 text-emerald-500" />
              </div>
              <p className="font-bold text-emerald-700 text-lg">Import Complete</p>
              <p className="text-sm text-emerald-600/80 mt-2">{syncMessage}</p>
            </div>
          )}
          
          {syncStatus === 'error' && (
            <div className="text-rose-600 flex flex-col items-center text-center w-full max-w-xs">
              <div className="w-16 h-16 rounded-2xl bg-rose-50 border border-rose-100 flex items-center justify-center mb-4 shadow-sm">
                <AlertCircle className="w-8 h-8 text-rose-500" />
              </div>
              <p className="font-bold text-rose-700 text-lg">Import Failed</p>
              <p className="text-sm text-rose-600/80 mt-2">{syncMessage}</p>
            </div>
          )}
        </div>

        {syncStatus === 'success' && (
           <div className="mt-8 flex items-center text-sm text-slate-600 bg-white px-4 py-3 rounded-xl border border-slate-200 shadow-2xs z-10 animate-in fade-in slide-in-from-bottom-4 duration-500">
             <div className="w-6 h-6 rounded-full bg-slate-100 flex items-center justify-center mr-3 shrink-0">
               <ArrowRight className="w-3 h-3 text-slate-500" />
             </div>
             <p>Check the <span className="font-bold text-slate-900">AP Master Log</span> tab to view {syncedCount} updated entries.</p>
           </div>
        )}
      </div>
    </div>
  );
};
