import React, { useState, useEffect } from 'react';
import { Header } from './components/Header';
import { MasterLogTable } from './components/MasterLogTable';
import { InvoiceEditModal } from './components/InvoiceEditModal';
import { SheetSync } from './components/SheetSync';
import { FilterCategory, InvoiceItem } from './types';
import { GoogleCalendarConnect } from './components/GoogleCalendarConnect';

export default function App() {
  const [activeTab, setActiveTab] = useState<'sheetSync' | 'master'>('sheetSync');
  const [filterCategory, setFilterCategory] = useState<FilterCategory>('all');
  const [masterItems, setMasterItems] = useState<InvoiceItem[]>([]);
  const [editingItem, setEditingItem] = useState<InvoiceItem | null>(null);

  // Fetch invoices from backend on mount
  useEffect(() => {
    fetchInvoices();
  }, []);

  const fetchInvoices = async () => {
    try {
      const res = await fetch('/api/invoices');
      const json = await res.json();
      if (json.success) {
        setMasterItems(json.data);
      }
    } catch (err) {
      console.error('Failed to fetch invoices', err);
    }
  };

  // Edit item
  const handleSaveEdit = async (updatedItem: InvoiceItem) => {
    try {
      await fetch('/api/invoices', {
        method: 'POST', // We use POST for both Add and Update (INSERT OR REPLACE)
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedItem),
      });
      fetchInvoices();
    } catch (err) {
      console.error('Failed to update invoice', err);
    }
  };

  // Delete single item from master log
  const handleDeleteItem = async (id: string) => {
    try {
      await fetch(`/api/invoices/${id}`, { method: 'DELETE' });
      fetchInvoices();
    } catch (err) {
      console.error('Failed to delete invoice', err);
    }
  };

  // Clear all items from master log
  const handleClearAll = async () => {
    if (window.confirm('Are you sure you want to clear the AP Master Schedule Log?')) {
      try {
        await fetch('/api/invoices', { method: 'DELETE' });
        fetchInvoices();
      } catch (err) {
        console.error('Failed to clear invoices', err);
      }
    }
  };

  return (
    <div className="min-h-screen bg-slate-50/50 font-sans text-slate-900 flex flex-col selection:bg-indigo-500/20 selection:text-indigo-900">
      {/* Top Header */}
      <Header 
        items={masterItems} 
        activeTab={activeTab} 
        setActiveTab={setActiveTab}
        filterCategory={filterCategory}
        setFilterCategory={setFilterCategory}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col gap-8">
        <div>
          <GoogleCalendarConnect />
        </div>

        <div className="animate-in slide-in-from-bottom-4 fade-in duration-500">
          {activeTab === 'sheetSync' && (
            <SheetSync onSyncComplete={() => { fetchInvoices(); setActiveTab('master'); setFilterCategory('all'); }} />
          )}

          {activeTab === 'master' && (
            <MasterLogTable
              items={masterItems}
              filterCategory={filterCategory}
              setFilterCategory={setFilterCategory}
              onEditItem={(item) => setEditingItem(item)}
              onDeleteItem={handleDeleteItem}
              onClearAll={handleClearAll}
            />
          )}
        </div>
      </main>

      {/* Edit Modal */}
      {editingItem && (
        <InvoiceEditModal
          item={editingItem}
          onClose={() => setEditingItem(null)}
          onSave={handleSaveEdit}
        />
      )}

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white py-8 text-center text-xs text-slate-500 mt-auto">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p>© 2026 Boon Huat Payment Due Date Checker</p>
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
            <p className="text-slate-500 font-medium tracking-wide">Automated AP Intelligence</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
