import React, { useState } from 'react';
import { Copy, Check, Edit3, AlertTriangle, ShieldCheck, Clock, PlusCircle, Sparkles } from 'lucide-react';
import { InvoiceItem } from '../types';
import { formatStandardizedOutput } from '../utils/dueDateCalculator';

interface OutputDisplayCardProps {
  item: InvoiceItem;
  onEdit?: (item: InvoiceItem) => void;
  onAddToMaster?: (item: InvoiceItem) => void;
  isSaved?: boolean;
}

export const OutputDisplayCard: React.FC<OutputDisplayCardProps> = ({
  item,
  onEdit,
  onAddToMaster,
  isSaved = false,
}) => {
  const [copiedText, setCopiedText] = useState(false);
  const [copiedJson, setCopiedJson] = useState(false);

  const formattedText = formatStandardizedOutput(item);

  const handleCopyText = () => {
    navigator.clipboard.writeText(formattedText);
    setCopiedText(true);
    setTimeout(() => setCopiedText(false), 2000);
  };

  const handleCopyJson = () => {
    navigator.clipboard.writeText(JSON.stringify(item, null, 2));
    setCopiedJson(true);
    setTimeout(() => setCopiedJson(false), 2000);
  };

  const isMissingDate = (item.statusAlert || '').includes('Missing Date');
  const isMissingTerms = (item.statusAlert || '').includes('Missing Terms');
  const isOverdue = (item.statusAlert || '').includes('Overdue');
  const isClear = (item.statusAlert || '').startsWith('Clear');

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col h-full">
      {/* Top Banner Status Header */}
      <div
        className={`px-4 py-3 border-b flex items-center justify-between text-sm font-semibold ${
          isMissingDate || isMissingTerms
            ? 'bg-amber-50 border-amber-200 text-amber-900'
            : isOverdue
            ? 'bg-rose-50 border-rose-200 text-rose-900'
            : 'bg-emerald-50 border-emerald-200 text-emerald-900'
        }`}
      >
        <div className="flex items-center gap-2">
          {isMissingDate || isMissingTerms ? (
            <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0" />
          ) : isOverdue ? (
            <Clock className="w-4 h-4 text-rose-600 flex-shrink-0" />
          ) : (
            <ShieldCheck className="w-4 h-4 text-emerald-600 flex-shrink-0" />
          )}
          <span>Status: {item.statusAlert}</span>
        </div>

        <div className="flex items-center gap-2">
          {onEdit && (
            <button
              onClick={() => onEdit(item)}
              className="text-xs bg-white/90 hover:bg-white border border-slate-300 text-slate-700 px-2.5 py-1 rounded-md shadow-xs flex items-center gap-1 font-medium hover:border-slate-400 transition-all"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Edit / Resolve</span>
            </button>
          )}

          {onAddToMaster && (
            <button
              onClick={() => onAddToMaster(item)}
              disabled={isSaved}
              className={`text-xs px-2.5 py-1 rounded-md font-medium flex items-center gap-1 transition-all ${
                isSaved
                  ? 'bg-emerald-100 text-emerald-800 cursor-default'
                  : 'bg-slate-900 text-white hover:bg-slate-800 shadow-xs'
              }`}
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>{isSaved ? 'Saved to AP Log' : 'Save to AP Log'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Standard Output View */}
      <div className="p-5 space-y-4 flex-1">
        {/* Highlight Alert Box if missing fields */}
        {(isMissingDate || isMissingTerms) && (
          <div className="bg-amber-50/80 border border-amber-200/80 rounded-lg p-3 text-xs text-amber-800 flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-600 mt-0.5 flex-shrink-0" />
            <div className="flex-1">
              <span className="font-semibold block mb-0.5">Flagged for Manual Review</span>
              <p>
                {isMissingDate && isMissingTerms
                  ? 'Both Invoice Date and Payment Terms are missing from input. Please edit or supply missing information to calculate exact due date.'
                  : isMissingDate
                  ? 'Invoice Date was missing. Please enter the invoice date to calculate the payment due date.'
                  : 'Payment Terms were missing or unparseable. Please specify terms (e.g., Net 30, Net 60).'}
              </p>
            </div>
          </div>
        )}

        {/* Discount Callout if applicable */}
        {item.discountPercentage && item.discountDueDate && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-3 text-xs text-emerald-900 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-emerald-600" />
              <div>
                <span className="font-semibold">Early Payment Discount ({item.discountPercentage}%)</span>
                <p className="text-emerald-700">Pay by {item.discountDueDate} to save on this invoice.</p>
              </div>
            </div>
          </div>
        )}

        {/* Exact Standardized Format Copy Box */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Standardized Output Format
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={handleCopyJson}
                className="text-xs text-slate-600 hover:text-slate-900 flex items-center gap-1 font-medium bg-slate-100 hover:bg-slate-200 px-2 py-1 rounded transition-all"
                title="Copy as JSON"
              >
                {copiedJson ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedJson ? 'JSON Copied' : 'JSON'}</span>
              </button>
              <button
                onClick={handleCopyText}
                className="text-xs bg-blue-600 hover:bg-blue-700 text-white font-bold px-3 py-1 rounded shadow-xs flex items-center gap-1.5 transition-all"
              >
                {copiedText ? <Check className="w-3.5 h-3.5 text-white" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedText ? 'Copied Standard Output' : 'Copy Standard Output'}</span>
              </button>
            </div>
          </div>

          <pre className="bg-slate-100 text-slate-800 p-4 rounded-xl text-xs font-mono leading-relaxed overflow-x-auto whitespace-pre-wrap border border-slate-200 select-all shadow-inner">
            {formattedText}
          </pre>
        </div>

        {/* Breakdown Grid for quick human readability */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs pt-2 border-t border-slate-100">
          <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-100">
            <span className="text-slate-400 block font-medium">Vendor</span>
            <span className="font-semibold text-slate-800 truncate block">{item.vendor}</span>
          </div>

          <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-100">
            <span className="text-slate-400 block font-medium">Amount Due</span>
            <span className="font-semibold text-slate-900 text-sm">{item.amount}</span>
          </div>

          <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-100">
            <span className="text-slate-400 block font-medium">Invoice Date</span>
            <span className="font-semibold text-slate-800">{item.invoiceDate}</span>
          </div>

          <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-100">
            <span className="text-slate-400 block font-medium">Terms</span>
            <span className="font-semibold text-slate-800">{item.terms}</span>
          </div>

          <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-100 col-span-2 sm:col-span-1">
            <span className="text-slate-400 block font-medium">Calculated Due Date</span>
            <span
              className={`font-bold ${
                (item.dueDate || '').includes('-') ? 'text-amber-600' : 'text-slate-500'
              }`}
            >
              {item.dueDate}
            </span>
          </div>
        </div>

        {/* Additional Line Items if extracted */}
        {item.lineItems && item.lineItems.length > 0 && (
          <div className="pt-2 border-t border-slate-100 text-xs">
            <span className="font-bold text-slate-600 block mb-1.5">Extracted Line Items ({item.lineItems.length}):</span>
            <div className="space-y-1 bg-slate-50 p-2 rounded border border-slate-100 max-h-32 overflow-y-auto">
              {item.lineItems.map((line, idx) => (
                <div key={idx} className="flex justify-between text-slate-600 py-0.5 border-b border-slate-100 last:border-none">
                  <span>{line.description} {line.qty ? `(x${line.qty})` : ''}</span>
                  <span className="font-medium text-slate-800">${line.amount ? line.amount.toFixed(2) : '-'}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
