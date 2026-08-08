import { InvoiceItem } from '../types';

/**
 * Calculates due date and detects alerts based on invoice details.
 */
export function calculateInvoiceFields(input: {
  vendor?: string;
  amount?: string;
  invoiceDate?: string;
  terms?: string;
  invoiceNumber?: string;
  lineItems?: Array<{ description: string; qty?: number; amount?: number }>;
  notes?: string;
}): {
  vendor: string;
  amount: string;
  invoiceDate: string;
  terms: string;
  dueDate: string;
  statusAlert: string;
  discountDueDate?: string;
  discountPercentage?: number;
} {
  const vendor = input.vendor?.trim() || 'Unknown Vendor';
  const amount = input.amount?.trim() || '$0.00';
  const rawDate = input.invoiceDate?.trim() || '';
  const rawTerms = input.terms?.trim() || '';

  let invoiceDateValid = false;
  let parsedInvoiceDate: Date | null = null;
  let formattedInvoiceDate = '';

  if (rawDate) {
    const d = parseFlexibleDate(rawDate);
    if (d && !isNaN(d.getTime())) {
      parsedInvoiceDate = d;
      invoiceDateValid = true;
      formattedInvoiceDate = formatDateToYYYYMMDD(d);
    }
  }

  let termsValid = false;
  let normalizedTerms = rawTerms;

  if (rawTerms) {
    termsValid = true;
  }

  // Determine status & alerts first for missing inputs
  let statusAlert = 'Clear';

  if (!invoiceDateValid && !termsValid) {
    statusAlert = 'Missing Date & Terms';
  } else if (!invoiceDateValid) {
    statusAlert = 'Missing Date';
  } else if (!termsValid) {
    statusAlert = 'Missing Terms';
  }

  let dueDateStr = 'Pending Manual Review';
  let discountDueDateStr: string | undefined = undefined;
  let discountPct: number | undefined = undefined;

  if (invoiceDateValid && termsValid && parsedInvoiceDate) {
    const termResult = parseAndApplyTerms(parsedInvoiceDate, rawTerms);
    if (termResult) {
      dueDateStr = formatDateToYYYYMMDD(termResult.dueDate);
      if (termResult.discountDate && termResult.discountPercent) {
        discountDueDateStr = formatDateToYYYYMMDD(termResult.discountDate);
        discountPct = termResult.discountPercent;
      }
      normalizedTerms = termResult.normalizedTermLabel || rawTerms;

      // Check if overdue relative to current date (local time)
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const dueDateObj = new Date(termResult.dueDate);
      dueDateObj.setHours(0, 0, 0, 0);

      const diffTime = dueDateObj.getTime() - today.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

      if (diffDays < 0) {
        statusAlert = `Overdue (${Math.abs(diffDays)} day${Math.abs(diffDays) > 1 ? 's' : ''})`;
      } else if (discountDueDateStr && new Date(termResult.discountDate!) >= today) {
        statusAlert = `Clear (Early Discount ${discountPct}% by ${discountDueDateStr})`;
      } else if (diffDays <= 5) {
        statusAlert = `Due Soon (${diffDays === 0 ? 'Today' : `in ${diffDays} day${diffDays > 1 ? 's' : ''}`})`;
      } else {
        statusAlert = 'Clear';
      }
    } else {
      statusAlert = 'Unrecognized Terms (Flagged)';
    }
  }

  return {
    vendor,
    amount,
    invoiceDate: formattedInvoiceDate || (rawDate ? rawDate : 'Missing'),
    terms: normalizedTerms || 'Missing',
    dueDate: dueDateStr,
    statusAlert,
    discountDueDate: discountDueDateStr,
    discountPercentage: discountPct,
  };
}

/**
 * Flexible date parser for YYYY-MM-DD, MM/DD/YYYY, DD-MM-YYYY, Month DD YYYY, etc.
 */
export function parseFlexibleDate(dateStr: string): Date | null {
  if (!dateStr) return null;
  const cleanStr = dateStr.trim();

  // 1. Standard ISO format: YYYY-MM-DD or YYYY/MM/DD
  const isoMatch = cleanStr.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/);
  if (isoMatch) {
    const year = parseInt(isoMatch[1], 10);
    const month = parseInt(isoMatch[2], 10) - 1;
    const day = parseInt(isoMatch[3], 10);
    return new Date(year, month, day);
  }

  // 2. Day/Month/Year or Month/Day/Year (DD/MM/YYYY priority for SG context)
  const slashedMatch = cleanStr.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/);
  if (slashedMatch) {
    const part1 = parseInt(slashedMatch[1], 10);
    const part2 = parseInt(slashedMatch[2], 10);
    const year = parseInt(slashedMatch[3], 10);

    let day: number;
    let month: number;

    if (part1 > 12) {
      // Part 1 must be Day (e.g., 28/03/2026)
      day = part1;
      month = part2 - 1;
    } else if (part2 > 12) {
      // Part 2 must be Day (e.g., 03/28/2026)
      day = part2;
      month = part1 - 1;
    } else {
      // Both <= 12: SG Standard defaults to DD/MM/YYYY (e.g., 02/03/2026 = 2nd March 2026)
      day = part1;
      month = part2 - 1;
    }

    return new Date(year, month, day);
  }

  // Standard Date parse fallback
  const d = new Date(cleanStr);
  if (!isNaN(d.getTime())) {
    return d;
  }
  return null;
}

export function formatDateToYYYYMMDD(date: Date): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

interface TermParseResult {
  dueDate: Date;
  normalizedTermLabel: string;
  discountDate?: Date;
  discountPercent?: number;
}

function parseAndApplyTerms(invoiceDate: Date, termsStr: string): TermParseResult | null {
  const clean = (termsStr || '').trim().toLowerCase();
  const baseDate = new Date(invoiceDate.getTime());

  // 1. Due on Receipt / Immediate / COD
  if (
    clean.includes('receipt') ||
    clean.includes('cod') ||
    clean.includes('immediate') ||
    clean === 'due on receipt' ||
    clean === 'due upon receipt'
  ) {
    return {
      dueDate: baseDate,
      normalizedTermLabel: 'Due on Receipt',
    };
  }

  // 2. Discount terms like 2/10 Net 30 or 1/15 Net 45
  const discountMatch = clean.match(/(\d+(?:\.\d+)?)%\s*\/\s*(\d+)\s*(?:days)?\s*,?\s*net\s*(\d+)/) ||
                       clean.match(/(\d+(?:\.\d+)?)\/(\d+)\s*net\s*(\d+)/);
  if (discountMatch) {
    const discPct = parseFloat(discountMatch[1]);
    const discDays = parseInt(discountMatch[2], 10);
    const netDays = parseInt(discountMatch[3], 10);

    const dueDate = new Date(baseDate.getTime());
    dueDate.setDate(dueDate.getDate() + netDays);

    const discountDate = new Date(baseDate.getTime());
    discountDate.setDate(discountDate.getDate() + discDays);

    return {
      dueDate,
      discountDate,
      discountPercent: discPct,
      normalizedTermLabel: `${discPct}% / ${discDays} Net ${netDays}`,
    };
  }

  // 3. Net X Days (Net 30, Net 60, Net 15, Net 90, Net 7, 30 Days, Pay in 30 days)
  const netMatch = clean.match(/net\s*(\d+)/) || clean.match(/^(\d+)\s*days?$/) || clean.match(/within\s*(\d+)\s*days?/);
  if (netMatch) {
    const days = parseInt(netMatch[1], 10);
    const dueDate = new Date(baseDate.getTime());
    dueDate.setDate(dueDate.getDate() + days);
    return {
      dueDate,
      normalizedTermLabel: `Net ${days}`,
    };
  }

  // 4. End of Month / EOM terms
  if (clean.includes('eom') || clean.includes('end of month')) {
    // EOM: Last day of invoice month
    const year = baseDate.getFullYear();
    const month = baseDate.getMonth();
    // Setting day to 0 of month+1 gives last day of month
    const lastDayOfMonth = new Date(year, month + 1, 0);

    // Check if there is extra days after EOM e.g. "Net 30 EOM" or "15 EOM"
    const extraEomMatch = clean.match(/(\d+)\s*(?:days?)?\s*eom/) || clean.match(/net\s*(\d+)\s*eom/);
    if (extraEomMatch) {
      const addDays = parseInt(extraEomMatch[1], 10);
      lastDayOfMonth.setDate(lastDayOfMonth.getDate() + addDays);
      return {
        dueDate: lastDayOfMonth,
        normalizedTermLabel: `Net ${addDays} EOM`,
      };
    }

    return {
      dueDate: lastDayOfMonth,
      normalizedTermLabel: 'EOM (End of Month)',
    };
  }

  // 5. Just a number e.g. "30" or "60"
  if (/^\d+$/.test(clean)) {
    const days = parseInt(clean, 10);
    const dueDate = new Date(baseDate.getTime());
    dueDate.setDate(dueDate.getDate() + days);
    return {
      dueDate,
      normalizedTermLabel: `Net ${days}`,
    };
  }

  return null;
}

/**
 * Generates exact output matching prompt requirements:
 *
 * Vendor: [Vendor Name]
 *
 * Amount: [Amount Due]
 *
 * Invoice Date: [YYYY-MM-DD]
 *
 * Terms: [e.g., Net 30]
 *
 * Calculated Due Date: [YYYY-MM-DD]
 *
 * Status/Alerts: [Clear / Missing Date / Missing Terms]
 */
export function formatStandardizedOutput(item: Partial<InvoiceItem>): string {
  const vendor = item.vendor?.trim() || '[Vendor Name]';
  const amount = item.amount?.trim() || '[Amount Due]';
  const invoiceDate = item.invoiceDate?.trim() || '[YYYY-MM-DD]';
  const terms = item.terms?.trim() || '[e.g., Net 30]';
  const dueDate = item.dueDate?.trim() || '[YYYY-MM-DD]';
  const statusAlert = item.statusAlert?.trim() || '[Clear / Missing Date / Missing Terms]';

  return `Vendor: ${vendor}

Amount: ${amount}

Invoice Date: ${invoiceDate}

Terms: ${terms}

Calculated Due Date: ${dueDate}

Status/Alerts: ${statusAlert}`;
}
