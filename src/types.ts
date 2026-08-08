export type FilterCategory = 'all' | 'overdue' | 'due_30_days' | 'due_7_days' | 'due_24_hours';

export interface InvoiceItem {
  id: string;
  vendor: string;
  amount: string;
  invoiceDate: string; // YYYY-MM-DD or empty
  dueDate: string; // YYYY-MM-DD or 'Pending Manual Review'
  invoiceNumber?: string;
  poNumber?: string;
  grn?: string;
  terms: string; // e.g. Net 30, Net 60, Due on Receipt
  statusAlert: string; // 'Clear', 'Missing Date', 'Missing Terms', 'Missing Date & Terms', 'Overdue', etc.
  discountDueDate?: string;
  discountPercentage?: number;
  lineItems?: Array<{ description: string; qty?: number; amount?: number }>;
  notes?: string;
  rawInputText?: string;
  sourceType?: 'pasted_text' | 'file_upload' | 'sample' | 'manual_entry';
  fileName?: string;
  processedAt: string;
  googleCalendarEventId?: string;
}

export interface ExtractInvoiceResponse {
  vendor: string;
  amount: string;
  invoiceDate: string | null;
  invoiceNumber: string | null;
  poNumber: string | null;
  grn: string | null;
  terms: string | null;
  notes?: string;
  lineItems?: Array<{ description: string; qty?: number; amount?: number }>;
}
