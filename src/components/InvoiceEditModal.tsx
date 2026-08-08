import React, { useState, useEffect } from 'react';
import { X, CheckCircle2, AlertTriangle, Sparkles, FileText, LayoutDashboard, Clock } from 'lucide-react';
import { InvoiceItem } from '../types';
import { calculateInvoiceFields, formatStandardizedOutput } from '../utils/dueDateCalculator';

interface InvoiceEditModalProps {
  item: InvoiceItem | null;
  onClose: () => void;
  onSave: (updatedItem: InvoiceItem) => void;
}

export const InvoiceEditModal: React.FC<InvoiceEditModalProps> = ({ item, onClose, onSave }) => {
  if (!item) return null;

  const [vendor, setVendor] = useState(item.vendor);
  const [amount, setAmount] = useState(item.amount);
  const [invoiceDate, setInvoiceDate] = useState(item.invoiceDate === 'Missing' ? '' : item.invoiceDate);
  const [terms, setTerms] = useState(item.terms === 'Missing' ? '' : item.terms || '');
  const [invoiceNumber, setInvoiceNumber] = useState(item.invoiceNumber || '');
  const [poNumber, setPoNumber] = useState(item.poNumber || '');
  const [grn, setGrn] = useState(item.grn || '');

  // Live calculated preview
  const [liveCalc, setLiveCalc] = useState(() =>
    calculateInvoiceFields({
      vendor,
      amount,
      invoiceDate,
      terms,
      invoiceNumber,
    })
  );

  useEffect(() => {
    const calc = calculateInvoiceFields({
      vendor,
      amount,
      invoiceDate,
      terms,
      invoiceNumber,
    });
    setLiveCalc(calc);
  }, [vendor, amount, invoiceDate, terms, invoiceNumber]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const updated: InvoiceItem = {
      ...item,
      vendor: liveCalc.vendor,
      amount: liveCalc.amount,
      invoiceDate: liveCalc.invoiceDate,
      terms: liveCalc.terms,
      dueDate: liveCalc.dueDate,
      statusAlert: liveCalc.statusAlert,
      discountDueDate: liveCalc.discountDueDate,
      discountPercentage: liveCalc.discountPercentage,
      invoiceNumber: invoiceNumber || undefined,
      poNumber: poNumber || undefined,
      grn: grn || undefined,
    };
    onSave(updated);
    onClose();
  };

  const previewOutput = formatStandardizedOutput({
    vendor: liveCalc.vendor,
    amount: liveCalc.amount,
    invoiceDate: liveCalc.invoiceDate,
    terms: liveCalc.terms,
    dueDate: liveCalc.dueDate,
    statusAlert: liveCalc.statusAlert,
  });

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
      <div className="bg-white rounded-3xl shadow-2xl shadow-indigo-900/10 border border-slate-200 w-full max-w-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-300">
        
        {/* Modal Header */}
        <div className="bg-slate-50 border-b border-slate-200 px-6 py-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
             <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600">
               <FileText className="w-5 h-5" />
             </div>
             <div>
                <h3 className="text-lg font-bold text-slate-900 font-display">Edit Invoice Record</h3>
                <p className="text-xs font-medium text-slate-500">ID: {item.id}</p>
             </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-900 hover:bg-slate-200/50 rounded-full transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="p-6 md:p-8 space-y-8">
            {/* Form Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block">Supplier / Vendor</label>
                <input
                  type="text"
                  value={vendor}
                  onChange={(e) => setVendor(e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all font-semibold text-slate-900"
                  required
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block">Amount (with currency)</label>
                <input
                  type="text"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all font-display font-semibold text-slate-900"
                  required
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block">Invoice Date (DD-MMM-YY)</label>
                <input
                  type="text"
                  value={invoiceDate}
                  onChange={(e) => setInvoiceDate(e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all font-semibold text-slate-900"
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block">Payment Terms</label>
                <input
                  type="text"
                  value={terms}
                  onChange={(e) => setTerms(e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all font-semibold text-slate-900"
                />
              </div>

              {/* Added optional tracking fields */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block">Invoice Number</label>
                <input
                  type="text"
                  value={invoiceNumber}
                  onChange={(e) => setInvoiceNumber(e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all font-semibold text-slate-900"
                  placeholder="e.g. INV-2026-001"
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block">PO Number</label>
                <input
                  type="text"
                  value={poNumber}
                  onChange={(e) => setPoNumber(e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all font-semibold text-slate-900"
                  placeholder="e.g. PO-8892"
                />
              </div>
            </div>

            {/* Live Calculation Preview Banner */}
            <div className="bg-indigo-50/50 rounded-2xl border border-indigo-100 p-5">
              <div className="flex items-center gap-2 mb-4">
                <Sparkles className="w-4 h-4 text-indigo-600" />
                <h4 className="text-sm font-bold text-indigo-900 font-display">Live Due Date Intelligence</h4>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                 <div className="bg-white rounded-xl p-3 shadow-2xs border border-indigo-50">
                    <span className="block text-xs font-medium text-slate-500 mb-1">Calculated Due Date</span>
                    <span className={`text-base font-bold ${liveCalc.dueDate === 'Missing Date' ? 'text-rose-500' : 'text-slate-900'}`}>
                      {liveCalc.dueDate || '—'}
                    </span>
                 </div>
                 <div className="bg-white rounded-xl p-3 shadow-2xs border border-indigo-50">
                    <span className="block text-xs font-medium text-slate-500 mb-1">Status Alert</span>
                    <span className={`text-base font-bold ${
                      liveCalc.statusAlert.includes('Overdue') ? 'text-rose-600' :
                      liveCalc.statusAlert.includes('Missing') ? 'text-amber-600' :
                      'text-emerald-600'
                    }`}>
                      {liveCalc.statusAlert || '—'}
                    </span>
                 </div>
                 {liveCalc.discountDueDate && (
                   <div className="bg-white rounded-xl p-3 shadow-2xs border border-indigo-50 col-span-2 flex items-center justify-between">
                      <div>
                        <span className="block text-xs font-medium text-slate-500 mb-1">Early Discount Available</span>
                        <span className="text-sm font-bold text-emerald-700">Due by {liveCalc.discountDueDate}</span>
                      </div>
                      <span className="px-2 py-1 bg-emerald-100 text-emerald-800 rounded-lg text-xs font-black">
                        -{liveCalc.discountPercentage}%
                      </span>
                   </div>
                 )}
              </div>
            </div>
          </div>

          <div className="bg-slate-50 border-t border-slate-200 px-6 py-5 flex items-center justify-end gap-3 rounded-b-3xl">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl font-bold text-sm text-slate-600 hover:bg-slate-200/50 hover:text-slate-900 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-sm transition-all shadow-md shadow-indigo-600/20 flex items-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4" />
              Save Record
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
