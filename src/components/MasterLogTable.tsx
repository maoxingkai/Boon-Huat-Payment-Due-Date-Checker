import React, { useState, useMemo } from 'react';
import { Search, Download, Trash2, Edit3, Copy, Check, Filter, AlertTriangle, ShieldCheck, Clock, FileText, ChevronDown, ChevronUp, AlertCircle, CheckCircle2 } from 'lucide-react';
import { FilterCategory, InvoiceItem } from '../types';
import { formatStandardizedOutput } from '../utils/dueDateCalculator';

interface MasterLogTableProps {
  items: InvoiceItem[];
  filterCategory: FilterCategory;
  setFilterCategory: (category: FilterCategory) => void;
  onEditItem: (item: InvoiceItem) => void;
  onDeleteItem: (id: string) => void;
  onClearAll: () => void;
}

const parseAmount = (val: any) => {
  if (typeof val === 'number') return val;
  if (!val) return 0;
  const cleaned = String(val).replace(/[^0-9.-]+/g, '');
  return parseFloat(cleaned) || 0;
};

export const MasterLogTable: React.FC<MasterLogTableProps> = ({
  items,
  filterCategory,
  setFilterCategory,
  onEditItem,
  onDeleteItem,
  onClearAll,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [copiedIndex, setCopiedIndex] = useState<string | null>(null);
  const [sortConfig, setSortConfig] = useState<{ key: keyof InvoiceItem, direction: 'asc' | 'desc' } | null>(null);

  // Filter items
  const filteredItems = items.filter((item) => {
    const matchesSearch =
      (item.vendor || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (item.invoiceNumber || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (item.statusAlert || '').toLowerCase().includes(searchTerm.toLowerCase());

    if (!matchesSearch) return false;

    if (filterCategory === 'overdue') {
      return (item.statusAlert || '').includes('Overdue');
    }

    if (filterCategory === 'due_30_days' || filterCategory === 'due_7_days' || filterCategory === 'due_24_hours') {
      if (!item.dueDate || item.statusAlert === 'Paid') return false;
      
      const due = new Date(item.dueDate);
      if (isNaN(due.getTime())) return false;
      
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      due.setHours(0, 0, 0, 0);
      
      const diffTime = due.getTime() - today.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      
      if (filterCategory === 'due_30_days') {
        return diffDays >= 0 && diffDays <= 30;
      }
      if (filterCategory === 'due_7_days') {
        return diffDays >= 0 && diffDays <= 7;
      }
      if (filterCategory === 'due_24_hours') {
        return diffDays >= 0 && diffDays <= 1;
      }
    }

    return true;
  });

  const handleSort = (key: keyof InvoiceItem) => {
    let direction: 'asc' | 'desc' = 'asc';
    if (sortConfig && sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  const sortedItems = useMemo(() => {
    let sortableItems = [...filteredItems];
    if (sortConfig !== null) {
      sortableItems.sort((a, b) => {
        let aValue: any = a[sortConfig.key];
        let bValue: any = b[sortConfig.key];

        if (sortConfig.key === 'amount') {
           aValue = parseAmount(a.amount);
           bValue = parseAmount(b.amount);
        } else if (sortConfig.key === 'dueDate' || sortConfig.key === 'invoiceDate') {
           aValue = new Date(a[sortConfig.key] || '9999-12-31').getTime();
           bValue = new Date(b[sortConfig.key] || '9999-12-31').getTime();
        } else {
           aValue = aValue ? aValue.toString().toLowerCase() : '';
           bValue = bValue ? bValue.toString().toLowerCase() : '';
        }

        if (aValue < bValue) {
          return sortConfig.direction === 'asc' ? -1 : 1;
        }
        if (aValue > bValue) {
          return sortConfig.direction === 'asc' ? 1 : -1;
        }
        return 0;
      });
    }
    return sortableItems;
  }, [filteredItems, sortConfig]);

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(id);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  const exportCSV = () => {
    const headers = ['PO Number', 'Invoice Date', 'Supplier', 'Amount', 'Due Date', 'Status'];
    const rows = sortedItems.map((i) => [
      i.poNumber || '',
      i.invoiceDate || '',
      i.vendor || '',
      `"${i.amount || ''}"`,
      i.dueDate || '',
      i.statusAlert || '',
    ]);

    const csvContent = [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `ap_master_log_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="bg-white border border-slate-200 rounded-3xl shadow-xs overflow-hidden flex flex-col">
      <div className="p-6 md:p-8 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-6 bg-slate-50/50">
        <div>
          <h2 className="text-xl font-bold text-slate-900 font-display tracking-tight">AP Master Log</h2>
          <p className="text-sm text-slate-500 mt-1">Manage and track your imported payment records.</p>
        </div>
        
        <div className="flex flex-col sm:flex-row items-center gap-3">
          <div className="relative w-full sm:w-72">
            <Search className="w-5 h-5 absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search vendor, invoice..."
              className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-sm shadow-2xs"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              onClick={exportCSV}
              className="flex-1 sm:flex-none flex items-center justify-center gap-2 bg-white border border-slate-200 hover:bg-slate-50 hover:border-slate-300 text-slate-700 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all shadow-2xs"
            >
              <Download className="w-4 h-4" />
              Export
            </button>
            <button
              onClick={onClearAll}
              className="flex-1 sm:flex-none flex items-center justify-center gap-2 bg-rose-50 border border-rose-100 text-rose-600 hover:bg-rose-100 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all shadow-2xs"
            >
              <Trash2 className="w-4 h-4" />
              Clear
            </button>
          </div>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500 font-bold">
              <th className="px-6 py-4 cursor-pointer hover:bg-slate-100 transition-colors" onClick={() => handleSort('poNumber')}>
                <div className="flex items-center gap-1">PO / INV <SortIcon column="poNumber" sortConfig={sortConfig} /></div>
              </th>
              <th className="px-6 py-4 cursor-pointer hover:bg-slate-100 transition-colors" onClick={() => handleSort('invoiceDate')}>
                <div className="flex items-center gap-1">Inv Date <SortIcon column="invoiceDate" sortConfig={sortConfig} /></div>
              </th>
              <th className="px-6 py-4 cursor-pointer hover:bg-slate-100 transition-colors" onClick={() => handleSort('vendor')}>
                <div className="flex items-center gap-1">Supplier <SortIcon column="vendor" sortConfig={sortConfig} /></div>
              </th>
              <th className="px-6 py-4 cursor-pointer hover:bg-slate-100 transition-colors text-right" onClick={() => handleSort('amount')}>
                <div className="flex items-center justify-end gap-1">Amount <SortIcon column="amount" sortConfig={sortConfig} /></div>
              </th>
              <th className="px-6 py-4 cursor-pointer hover:bg-slate-100 transition-colors" onClick={() => handleSort('dueDate')}>
                <div className="flex items-center gap-1">Due Date <SortIcon column="dueDate" sortConfig={sortConfig} /></div>
              </th>
              <th className="px-6 py-4 cursor-pointer hover:bg-slate-100 transition-colors text-center" onClick={() => handleSort('statusAlert')}>
                <div className="flex items-center justify-center gap-1">Status <SortIcon column="statusAlert" sortConfig={sortConfig} /></div>
              </th>
              <th className="px-6 py-4 text-center">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {sortedItems.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-6 py-12 text-center text-slate-500 bg-slate-50/30">
                  <div className="flex flex-col items-center justify-center">
                    <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mb-4">
                      <FileText className="w-8 h-8 text-slate-300" />
                    </div>
                    <p className="font-semibold text-slate-600">No records found</p>
                    <p className="text-sm mt-1">Import a sheet or adjust your search filters.</p>
                  </div>
                </td>
              </tr>
            ) : (
              sortedItems.map((item) => {
                const standardizedOutput = formatStandardizedOutput(item);
                const isOverdue = (item.statusAlert || '').includes('Overdue');
                const isDueSoon = (item.statusAlert || '').includes('Due in');
                const isPaid = item.statusAlert === 'Paid';
                const hasWarning = (item.statusAlert || '').includes('Missing');

                return (
                  <tr key={item.id} className="hover:bg-slate-50/80 transition-colors group">
                    <td className="px-6 py-4">
                      <div className="flex flex-col">
                        <span className="font-semibold text-slate-900">{item.poNumber || '—'}</span>
                        <span className="text-xs text-slate-500 flex items-center gap-1 mt-1">
                          <span className="w-4 h-4 rounded bg-slate-100 flex items-center justify-center border border-slate-200 font-medium">#</span>
                          {item.invoiceNumber || 'No Inv'}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-600 font-medium whitespace-nowrap">
                      {item.invoiceDate || '—'}
                    </td>
                    <td className="px-6 py-4">
                      <div className="font-semibold text-slate-900">{item.vendor}</div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <span className="font-bold font-display text-slate-900 bg-slate-100 px-2 py-1 rounded-md text-sm border border-slate-200 shadow-2xs">
                        {typeof item.amount === 'number' 
                          ? `$${item.amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}` 
                          : item.amount}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex flex-col">
                        <span className={`font-semibold ${isOverdue ? 'text-rose-600' : isDueSoon ? 'text-orange-600' : 'text-slate-700'}`}>
                          {item.dueDate || '—'}
                        </span>
                        {item.googleCalendarEventId && (
                           <span className="text-[10px] uppercase font-bold tracking-wider text-emerald-600 flex items-center gap-1 mt-1 bg-emerald-50 w-fit px-1.5 py-0.5 rounded border border-emerald-100">
                             <Check className="w-3 h-3" /> Synced
                           </span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <div className="flex justify-center">
                        {isPaid ? (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-700 border border-emerald-200 shadow-2xs">
                            <ShieldCheck className="w-3.5 h-3.5" /> Paid
                          </span>
                        ) : isOverdue ? (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-rose-100 text-rose-700 border border-rose-200 shadow-2xs">
                            <AlertTriangle className="w-3.5 h-3.5" /> {item.statusAlert}
                          </span>
                        ) : isDueSoon ? (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-orange-100 text-orange-700 border border-orange-200 shadow-2xs">
                            <Clock className="w-3.5 h-3.5" /> {item.statusAlert}
                          </span>
                        ) : hasWarning ? (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-700 border border-amber-200 shadow-2xs">
                            <AlertCircle className="w-3.5 h-3.5" /> {item.statusAlert}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-600 border border-slate-200 shadow-2xs">
                            <CheckCircle2 className="w-3.5 h-3.5 text-slate-400" /> {item.statusAlert}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={() => copyToClipboard(standardizedOutput, item.id)}
                          className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors border border-transparent hover:border-indigo-100 relative"
                          title="Copy details"
                        >
                          {copiedIndex === item.id ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
                        </button>
                        <button
                          onClick={() => onEditItem(item)}
                          className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors border border-transparent hover:border-blue-100"
                          title="Edit record"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => {
                            if (window.confirm('Delete this record?')) {
                              onDeleteItem(item.id);
                            }
                          }}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors border border-transparent hover:border-rose-100"
                          title="Delete record"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

const SortIcon = ({ column, sortConfig }: { column: string, sortConfig: any }) => {
  if (sortConfig?.key !== column) return <ChevronDown className="w-3 h-3 text-slate-300 opacity-0 group-hover:opacity-100" />;
  return sortConfig.direction === 'asc' ? <ChevronUp className="w-3 h-3 text-indigo-500" /> : <ChevronDown className="w-3 h-3 text-indigo-500" />;
};
