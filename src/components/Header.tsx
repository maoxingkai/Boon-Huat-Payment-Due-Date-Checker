import React, { useState, useEffect } from 'react';
import { CalendarClock, FileCheck, AlertCircle, Clock, AlertTriangle, Bell, XCircle, FileSpreadsheet, CheckCircle2 } from 'lucide-react';
import { FilterCategory, InvoiceItem } from '../types';

interface HeaderProps {
  items: InvoiceItem[];
  activeTab: 'sheetSync' | 'master';
  setActiveTab: (tab: 'sheetSync' | 'master') => void;
  filterCategory: FilterCategory;
  setFilterCategory: (category: FilterCategory) => void;
}

export const Header: React.FC<HeaderProps> = ({ 
  items, 
  activeTab, 
  setActiveTab,
  filterCategory,
  setFilterCategory
}) => {
  const [showNotificationBox, setShowNotificationBox] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const calculateMetrics = () => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    let due30Count = 0;
    let due7Count = 0;
    let due24Count = 0;
    let overdueCount = 0;
    let totalAmount = 0;

    items.forEach((item) => {
      const val = typeof item.amount === 'string' ? parseFloat(item.amount.replace(/[^0-9.-]+/g, '')) : item.amount;
      if (!isNaN(val)) totalAmount += val;

      if (!item.dueDate || item.statusAlert === 'Paid') return;
      
      if (item.statusAlert?.includes('Overdue')) {
        overdueCount++;
        return;
      }

      const due = new Date(item.dueDate);
      if (isNaN(due.getTime())) return;
      
      due.setHours(0, 0, 0, 0);
      const diffTime = due.getTime() - today.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

      if (diffDays >= 0 && diffDays <= 30) due30Count++;
      if (diffDays >= 0 && diffDays <= 7) due7Count++;
      if (diffDays >= 0 && diffDays <= 1) due24Count++;
    });

    return { due30Count, due7Count, due24Count, overdueCount, totalAmount };
  };

  const { due30Count, due7Count, due24Count, overdueCount, totalAmount } = calculateMetrics();

  useEffect(() => {
    if (due24Count > 0) {
      setShowNotificationBox(true);
    }
  }, [due24Count]);

  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-indigo-600 rounded-2xl flex items-center justify-center shadow-md shadow-indigo-600/20 shrink-0">
              <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
              </svg>
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900 font-display tracking-tight leading-tight">Boon Huat Payment Due Date Checker</h1>
              <p className="text-sm font-medium text-slate-500">Intelligent Payment Scheduler</p>
            </div>
          </div>

          <div className="w-full sm:w-auto overflow-x-auto pb-2 sm:pb-0 hide-scrollbar flex items-center gap-3">
            <nav className="flex items-center gap-2 p-1 bg-slate-100 rounded-xl min-w-max border border-slate-200">
              <button
                onClick={() => setActiveTab('sheetSync')}
                className={`px-4 py-2 rounded-lg font-bold text-sm transition-all flex items-center gap-2 ${
                  activeTab === 'sheetSync'
                    ? 'bg-white text-indigo-700 shadow-sm border border-slate-200/50'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50 border border-transparent'
                }`}
              >
                <FileSpreadsheet className="w-4 h-4" />
                Import Data
              </button>
              <button
                onClick={() => setActiveTab('master')}
                className={`px-4 py-2 rounded-lg font-bold text-sm transition-all flex items-center gap-2 ${
                  activeTab === 'master'
                    ? 'bg-white text-indigo-700 shadow-sm border border-slate-200/50'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50 border border-transparent'
                }`}
              >
                <span>Master Log</span>
                {items.length > 0 && (
                  <span className={`px-2 py-0.5 text-[11px] rounded-md font-extrabold border ${
                    activeTab === 'master' 
                       ? 'bg-indigo-50 text-indigo-700 border-indigo-200' 
                       : 'bg-slate-200 text-slate-700 border-slate-300'
                  }`}>
                    {items.length}
                  </span>
                )}
              </button>
            </nav>
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  fetch('/api/test-email', { method: 'POST' }).then(() => {
                    setToast({ message: 'Test email sent successfully', type: 'success' });
                    setTimeout(() => setToast(null), 3000);
                  }).catch(() => {
                    setToast({ message: 'Failed to send test email', type: 'error' });
                    setTimeout(() => setToast(null), 3000);
                  });
                }}
                className="px-3 py-2 rounded-lg font-bold text-xs bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200 transition-all flex items-center gap-1.5 whitespace-nowrap"
              >
                Test Email
              </button>
              <button
                onClick={() => setShowNotificationBox(true)}
                className="px-3 py-2 rounded-lg font-bold text-xs bg-orange-50 text-orange-700 hover:bg-orange-100 border border-orange-200 transition-all flex items-center gap-1.5 whitespace-nowrap"
              >
                Test Alert
              </button>
            </div>
          </div>
        </div>

        {/* Quick AP Metrics Banner */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mt-6 pb-2 text-sm">
          <button 
            onClick={() => { setActiveTab('master'); setFilterCategory('all'); }}
            className={`bg-white border transition-all rounded-2xl p-4 flex flex-col justify-between text-left shadow-xs group ${
              filterCategory === 'all' && activeTab === 'master' ? 'border-indigo-500 ring-4 ring-indigo-500/10' : 'border-slate-200 hover:border-indigo-300'
            }`}
          >
            <div className="flex items-center justify-between w-full mb-3">
              <span className="text-slate-500 font-semibold text-xs tracking-wide uppercase">Total AP</span>
              <div className="w-8 h-8 rounded-full bg-slate-50 flex items-center justify-center group-hover:bg-indigo-50 transition-colors">
                 <FileCheck className="w-4 h-4 text-slate-400 group-hover:text-indigo-500" />
              </div>
            </div>
            <span className="text-xl font-bold text-slate-900 font-display">
              ${totalAmount.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
            </span>
          </button>

          <button 
            onClick={() => { setActiveTab('master'); setFilterCategory('due_30_days'); }}
            className={`bg-white border transition-all rounded-2xl p-4 flex flex-col justify-between text-left shadow-xs group ${
              filterCategory === 'due_30_days' && activeTab === 'master' ? 'border-blue-500 ring-4 ring-blue-500/10' : 'border-slate-200 hover:border-blue-300'
            }`}
          >
            <div className="flex items-center justify-between w-full mb-3">
              <span className="text-slate-500 font-semibold text-xs tracking-wide uppercase">Due 30D</span>
              <div className="w-8 h-8 rounded-full bg-slate-50 flex items-center justify-center group-hover:bg-blue-50 transition-colors">
                <CalendarClock className={`w-4 h-4 ${due30Count > 0 ? 'text-blue-500' : 'text-slate-400'}`} />
              </div>
            </div>
            <span className={`text-xl font-bold font-display ${due30Count > 0 ? 'text-blue-700' : 'text-slate-900'}`}>
              {due30Count}
            </span>
          </button>

          <button 
            onClick={() => { setActiveTab('master'); setFilterCategory('due_7_days'); }}
            className={`bg-white border transition-all rounded-2xl p-4 flex flex-col justify-between text-left shadow-xs group ${
              filterCategory === 'due_7_days' && activeTab === 'master' ? 'border-amber-500 ring-4 ring-amber-500/10' : 'border-slate-200 hover:border-amber-300'
            }`}
          >
            <div className="flex items-center justify-between w-full mb-3">
              <span className="text-slate-500 font-semibold text-xs tracking-wide uppercase">Due 7D</span>
              <div className="w-8 h-8 rounded-full bg-slate-50 flex items-center justify-center group-hover:bg-amber-50 transition-colors">
                <AlertCircle className={`w-4 h-4 ${due7Count > 0 ? 'text-amber-500' : 'text-slate-400'}`} />
              </div>
            </div>
            <span className={`text-xl font-bold font-display ${due7Count > 0 ? 'text-amber-600' : 'text-slate-900'}`}>
              {due7Count}
            </span>
          </button>
          
          <button 
            onClick={() => { setActiveTab('master'); setFilterCategory('due_24_hours'); }}
            className={`bg-white border transition-all rounded-2xl p-4 flex flex-col justify-between text-left shadow-xs group ${
              filterCategory === 'due_24_hours' && activeTab === 'master' ? 'border-orange-500 ring-4 ring-orange-500/10' : 'border-slate-200 hover:border-orange-300'
            }`}
          >
            <div className="flex items-center justify-between w-full mb-3">
              <span className="text-slate-500 font-semibold text-xs tracking-wide uppercase">Due 24H</span>
              <div className="w-8 h-8 rounded-full bg-slate-50 flex items-center justify-center group-hover:bg-orange-50 transition-colors">
                <Clock className={`w-4 h-4 ${due24Count > 0 ? 'text-orange-500' : 'text-slate-400'}`} />
              </div>
            </div>
            <span className={`text-xl font-bold font-display ${due24Count > 0 ? 'text-orange-600' : 'text-slate-900'}`}>
              {due24Count}
            </span>
          </button>

          <button 
            onClick={() => { setActiveTab('master'); setFilterCategory('overdue'); }}
            className={`bg-white border transition-all rounded-2xl p-4 flex flex-col justify-between text-left shadow-xs col-span-2 md:col-span-1 group ${
              filterCategory === 'overdue' && activeTab === 'master' ? 'border-rose-500 ring-4 ring-rose-500/10' : 'border-slate-200 hover:border-rose-300'
            }`}
          >
             <div className="flex items-center justify-between w-full mb-3">
              <span className="text-slate-500 font-semibold text-xs tracking-wide uppercase">Overdue</span>
              <div className="w-8 h-8 rounded-full bg-slate-50 flex items-center justify-center group-hover:bg-rose-50 transition-colors">
                 <AlertTriangle className={`w-4 h-4 ${overdueCount > 0 ? 'text-rose-500' : 'text-slate-400'}`} />
              </div>
            </div>
            <span className={`text-xl font-bold font-display ${overdueCount > 0 ? 'text-rose-600' : 'text-slate-900'}`}>
              {overdueCount}
            </span>
          </button>
        </div>
      </div>

      {/* Floating Notification Box */}
      {showNotificationBox && (
        <div className="fixed bottom-6 right-6 w-80 sm:w-96 bg-white border border-slate-200 rounded-2xl shadow-2xl z-50 animate-in slide-in-from-bottom-8 fade-in duration-300">
          <div className="p-5">
            <div className="flex items-start justify-between">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-full bg-orange-100 flex items-center justify-center text-orange-600 shrink-0 border border-orange-200">
                  <Bell className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-900 mt-0.5">Urgent Payment Alert</h4>
                  <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                    You have <span className="font-bold text-orange-700">{due24Count} invoice{due24Count === 1 ? '' : 's'}</span> due in less than 24 hours.
                  </p>
                </div>
              </div>
              <button onClick={() => setShowNotificationBox(false)} className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100 transition-colors">
                <XCircle className="w-5 h-5" />
              </button>
            </div>
            <div className="mt-5 flex gap-2">
               <button onClick={() => { setShowNotificationBox(false); setActiveTab('master'); setFilterCategory('due_24_hours'); }} className="flex-1 bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold py-2.5 rounded-xl transition-colors shadow-md shadow-orange-500/20">
                 View Due Invoices
               </button>
               <button onClick={() => setShowNotificationBox(false)} className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold py-2.5 rounded-xl transition-colors">
                 Dismiss
               </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Message */}
      {toast && (
        <div className="fixed top-4 right-4 z-50 animate-in fade-in slide-in-from-top-4 duration-300">
          <div className={`px-4 py-3 rounded-xl shadow-lg border flex items-center gap-2 ${
            toast.type === 'success' 
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800' 
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}>
            {toast.type === 'success' ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            ) : (
              <AlertCircle className="w-5 h-5 text-rose-600" />
            )}
            <span className="text-sm font-bold">{toast.message}</span>
            <button 
              onClick={() => setToast(null)}
              className="ml-2 text-current opacity-70 hover:opacity-100 p-1"
            >
              <XCircle className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
