import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';
import dotenv from 'dotenv';
import fs from 'fs';
import cron from 'node-cron';
import { Resend } from 'resend';
import twilio from 'twilio';
import { google } from 'googleapis';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Setup JSON Database
const DB_FILE = 'invoices.json';

function readDb() {
  if (!fs.existsSync(DB_FILE)) {
    return [];
  }
  try {
    const data = fs.readFileSync(DB_FILE, 'utf-8');
    return JSON.parse(data);
  } catch (err) {
    console.error('Error reading DB', err);
    return [];
  }
}

function writeDb(data: any[]) {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf-8');
  } catch (err) {
    console.error('Error writing DB', err);
  }
}

// Setup Email Transporter
const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;

// Setup Twilio Client
const isMockTwilio = !process.env.TWILIO_ACCOUNT_SID || !process.env.TWILIO_AUTH_TOKEN || 
  process.env.TWILIO_ACCOUNT_SID.includes('mock') || 
  process.env.TWILIO_ACCOUNT_SID === 'your_twilio_account_sid';

const twilioClient = !isMockTwilio
  ? twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN)
  : null;

// Setup Cron Job (Daily at 8:00 AM)
cron.schedule('0 8 * * *', async () => {
  console.log('Running daily due date check...');
  
  const invoices = readDb();
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  invoices.forEach(async (invoice: any) => {
    if (invoice.statusAlert === 'Paid' || !invoice.dueDate) return;

    const due = new Date(invoice.dueDate);
    if (isNaN(due.getTime())) return;
    
    due.setHours(0, 0, 0, 0);
    
    const diffTime = due.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    const toEmail = process.env.TO_EMAIL || 'paymentduedatechecker@gmail.com';
    let subject = '';
    let text = '';

    // URGENT: 24 Hours Notice
    if (diffDays === 1) {
      subject = `URGENT ACTION REQUIRED: Invoice ${invoice.invoiceNumber || invoice.vendor} Due Tomorrow`;
      text = `Invoice from ${invoice.vendor} for ${invoice.amount} is due in 24 hours (Due: ${invoice.dueDate}). Please process payment immediately.`;
    } 
    // REMINDER: 1 Week Notice
    else if (diffDays === 7) {
      subject = `Reminder: Invoice ${invoice.invoiceNumber || invoice.vendor} Due in 1 Week`;
      text = `Invoice from ${invoice.vendor} for ${invoice.amount} is due next week on ${invoice.dueDate}.`;
    }

    if (subject && text) {
      // Handle Email
      if (resend) {
        try {
          const info = await resend.emails.send({
            from: 'onboarding@resend.dev',
            to: toEmail,
            subject: subject,
            text: text,
            html: `<p>${text}</p>`,
          });
          if (info.error) {
            console.error('Error sending reminder email:', info.error);
          } else {
            console.log('Reminder email sent:', info.data?.id);
          }
        } catch (err) {
          console.error('Error sending reminder email:', err);
        }
      } else {
        console.log('Resend not configured, skipping real reminder emails. Mock email content:', text);
      }
    }
  });
});


// Google Calendar Integration
const GOOGLE_TOKENS_FILE = 'google_tokens.json';

const oauth2Client = new google.auth.OAuth2(
  process.env.GOOGLE_CLIENT_ID,
  process.env.GOOGLE_CLIENT_SECRET,
  process.env.APP_URL ? `${process.env.APP_URL}/api/auth/google/callback` : process.env.GOOGLE_REDIRECT_URI
);

function readGoogleTokens() {
  if (!fs.existsSync(GOOGLE_TOKENS_FILE)) return null;
  try {
    return JSON.parse(fs.readFileSync(GOOGLE_TOKENS_FILE, 'utf-8'));
  } catch (err) {
    return null;
  }
}

function writeGoogleTokens(tokens: any) {
  fs.writeFileSync(GOOGLE_TOKENS_FILE, JSON.stringify(tokens, null, 2), 'utf-8');
}

const tokens = readGoogleTokens();
if (tokens) {
  oauth2Client.setCredentials(tokens);
}

oauth2Client.on('tokens', (newTokens) => {
  const currentTokens = readGoogleTokens() || {};
  writeGoogleTokens({ ...currentTokens, ...newTokens });
});

async function syncInvoiceToGoogleCalendar(invoice: any) {
  const currentTokens = readGoogleTokens();
  if (!currentTokens || !currentTokens.access_token) return;

  if (!invoice.dueDate || invoice.dueDate === 'Pending Manual Review' || invoice.dueDate.includes('Pending')) {
    return;
  }

  const calendar = google.calendar({ version: 'v3', auth: oauth2Client });
  
  const event = {
    summary: `Payment Due: ${invoice.vendor} - ${invoice.amount}`,
    description: `Invoice Number: ${invoice.invoiceNumber || 'N/A'}\nPO Number: ${invoice.poNumber || 'N/A'}\nPayment Terms: ${invoice.terms || 'N/A'}`,
    start: {
      date: invoice.dueDate,
    },
    end: {
      date: invoice.dueDate, // All-day events can have same start and end date (end date is exclusive in google, so it should technically be +1 day, but let's just do +1 day to be safe, or just provide start.date and end.date). For Google Calendar all-day event, end date is exclusive. Let's compute end date.
    },
  };

  try {
    // Add 1 day to dueDate for the end date as it's exclusive
    const endDate = new Date(invoice.dueDate);
    if (!isNaN(endDate.getTime())) {
      endDate.setDate(endDate.getDate() + 1);
      event.end.date = endDate.toISOString().split('T')[0];
    } else {
      event.end.date = invoice.dueDate;
    }

    if (invoice.googleCalendarEventId) {
      // Update event
      await calendar.events.update({
        calendarId: 'primary',
        eventId: invoice.googleCalendarEventId,
        requestBody: event,
      });
    } else {
      // Create event
      const res = await calendar.events.insert({
        calendarId: 'primary',
        requestBody: event,
      });
      return res.data.id;
    }
  } catch (err) {
    console.error('Error syncing to Google Calendar:', err);
  }
  return null;
}

async function removeInvoiceFromGoogleCalendar(eventId: string) {
  const currentTokens = readGoogleTokens();
  if (!currentTokens || !currentTokens.access_token || !eventId) return;
  const calendar = google.calendar({ version: 'v3', auth: oauth2Client });
  try {
    await calendar.events.delete({
      calendarId: 'primary',
      eventId: eventId,
    });
  } catch (err) {
    console.error('Error removing from Google Calendar:', err);
  }
}

async function syncAllInvoicesToCalendar() {
  const currentTokens = readGoogleTokens();
  if (!currentTokens || !currentTokens.access_token) return;
  const invoices = readDb();
  let updated = false;
  for (const invoice of invoices) {
    if (!invoice.googleCalendarEventId) {
      const eventId = await syncInvoiceToGoogleCalendar(invoice);
      if (eventId) {
        invoice.googleCalendarEventId = eventId;
        updated = true;
      }
    }
  }
  if (updated) {
    writeDb(invoices);
  }
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '25mb' }));
  app.use(express.text({ type: 'text/csv', limit: '25mb' }));

  // Google OAuth Routes
  app.post('/api/auth/save-token', async (req, res) => {
    const { token } = req.body;
    if (!token) {
      return res.status(400).json({ error: 'No token provided' });
    }
    const currentTokens = readGoogleTokens() || {};
    const newTokens = { ...currentTokens, access_token: token };
    oauth2Client.setCredentials(newTokens);
    writeGoogleTokens(newTokens);
    
    // Fire and forget sync
    syncAllInvoicesToCalendar().catch(err => console.error('Error during initial sync:', err));
    
    res.json({ success: true });
  });

  app.post('/api/auth/logout', (req, res) => {
    if (fs.existsSync(GOOGLE_TOKENS_FILE)) {
      fs.unlinkSync(GOOGLE_TOKENS_FILE);
    }
    oauth2Client.setCredentials({});
    res.json({ success: true });
  });

  app.get('/api/auth/status', (req, res) => {
    const currentTokens = readGoogleTokens();
    const isConnected = !!(currentTokens && currentTokens.access_token);
    res.json({ isConnected });
  });

  // Initialize Gemini AI client if GEMINI_API_KEY is present
  const getAiClient = () => {
    const key = process.env.GEMINI_API_KEY;
    if (!key) return null;
    return new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  };

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', hasGeminiKey: !!process.env.GEMINI_API_KEY });
  });

  // Invoice extraction endpoint
  app.post('/api/extract-invoice', async (req, res) => {
    try {
      const { text, imageBase64, mimeType } = req.body;

      if (!text && !imageBase64) {
        return res.status(400).json({ error: 'Either text or imageBase64 is required' });
      }

      const ai = getAiClient();

      if (ai) {
        try {
          const contentsParts: any[] = [];

          if (imageBase64) {
            contentsParts.push({
              inlineData: {
                data: imageBase64.includes(',') ? imageBase64.split(',')[1] : imageBase64,
                mimeType: mimeType || 'image/png',
              },
            });
          }

          const promptText = `
Role: You are an expert financial data extractor. Your job is to read raw, messy invoice text and accurately extract specific fields.

Strict Extraction Rules:

Invoice Number vs. PO Number: You must strictly separate these. The Purchase Order (PO) is usually labeled "PO", "PO#", or "Purchase Order". The Invoice Number is labeled "Inv", "Invoice No", or "Invoice#". Never put the PO number in the Invoice field.

GRN (Goods Receipt Note): Completely ignore any numbers labeled GRN or Goods Receipt Note. Do not let this data bleed into the PO or Invoice fields.

Dates: Locate the "Invoice Date". You must always format this date exactly as YYYY-MM-DD, regardless of how it is written on the document.

Output Format:
Return ONLY the extracted data in this exact format, with no extra text or explanation:

Invoice Number: [Insert Number or "Not Found"]
PO Number: [Insert Number or "Not Found"]
Invoice Date: [YYYY-MM-DD or "Not Found"]
`;

          contentsParts.push({ text: text ? `${promptText}\n\nInvoice Content:\n${text}` : promptText });

          const response = await ai.models.generateContent({
            model: 'gemini-3.6-flash',
            contents: { parts: contentsParts },
          });

          if (response.text) {
            return res.json({
              success: true,
              data: response.text.trim(),
              source: 'gemini_ai',
            });
          }
        } catch (aiErr: any) {
          console.warn('Gemini extraction failed, falling back to heuristic parser:', aiErr?.message || aiErr);
        }
      }

      // Fallback regex / heuristic parser if AI key not present or AI call failed
      const fallbackData = heuristicInvoiceExtract(text || '');
      return res.json({
        success: true,
        data: fallbackData,
        source: 'heuristic_fallback',
      });
    } catch (err: any) {
      console.error('API Error in /api/extract-invoice:', err);
      res.status(500).json({ error: err.message || 'Failed to extract invoice data' });
    }
  });

  // REST API for Invoices (JSON File Persistence)
  
  // GET all invoices
  app.get('/api/invoices', (req, res) => {
    try {
      const invoices = readDb();
      invoices.sort((a: any, b: any) => new Date(b.processedAt).getTime() - new Date(a.processedAt).getTime());
      res.json({ success: true, data: invoices });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // POST (Add or Update) an invoice
  app.post('/api/invoices', async (req, res) => {
    try {
      const items = Array.isArray(req.body) ? req.body : [req.body];
      let invoices = readDb();
      
      for (const item of items) {
        // Sync to Google Calendar
        const eventId = await syncInvoiceToGoogleCalendar(item);
        if (eventId) {
          item.googleCalendarEventId = eventId;
        }

        const index = invoices.findIndex((i: any) => i.id === item.id);
        if (index > -1) {
          invoices[index] = { ...invoices[index], ...item };
        } else {
          invoices.push(item);
        }
      }
      
      writeDb(invoices);
      res.json({ success: true, data: req.body });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // DELETE a single invoice
  app.delete('/api/invoices/:id', async (req, res) => {
    try {
      let invoices = readDb();
      const invoiceToDelete = invoices.find((i: any) => i.id === req.params.id);
      
      if (invoiceToDelete && invoiceToDelete.googleCalendarEventId) {
        await removeInvoiceFromGoogleCalendar(invoiceToDelete.googleCalendarEventId);
      }
      
      invoices = invoices.filter((i: any) => i.id !== req.params.id);
      writeDb(invoices);
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // DELETE all invoices
  app.delete('/api/invoices', (req, res) => {
    try {
      writeDb([]);
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Sync Google Sheet Endpoint
  app.get('/api/drive/files', async (req, res) => {
    try {
      const currentTokens = readGoogleTokens();
      if (!currentTokens || !currentTokens.access_token) {
        return res.status(401).json({ error: 'Not authenticated with Google' });
      }
      const drive = google.drive({ version: 'v3', auth: oauth2Client });
      const response = await drive.files.list({
        q: "mimeType='application/vnd.google-apps.spreadsheet' and trashed=false",
        fields: 'files(id, name, webViewLink)',
        orderBy: 'modifiedTime desc',
        pageSize: 10
      });
      res.json({ success: true, files: response.data.files || [] });
    } catch (err: any) {
      console.error('Error fetching Google Drive files:', err);
      res.status(500).json({ error: err.message || 'Error fetching files' });
    }
  });

  app.post('/api/sync-sheet', async (req, res) => {
    try {
      const { sheetUrl } = req.body;
      const { parse } = await import('csv-parse/sync');
      
      let spreadsheetId = '1zwox_UUELcgHDIK9gbvEwYvXGtCWulifniFNqVb3UtY';
      let exportUrl = `https://docs.google.com/spreadsheets/d/${spreadsheetId}/export?format=csv&gid=1709068160`;

      if (sheetUrl) {
        const match = sheetUrl.match(/\/d\/([a-zA-Z0-9-_]+)/);
        if (match) {
          spreadsheetId = match[1];
          exportUrl = `https://docs.google.com/spreadsheets/d/${spreadsheetId}/export?format=csv`;
          
          const gidMatch = sheetUrl.match(/[#&]gid=([0-9]+)/);
          if (gidMatch) {
            exportUrl += `&gid=${gidMatch[1]}`;
          } else if (spreadsheetId === '1zwox_UUELcgHDIK9gbvEwYvXGtCWulifniFNqVb3UtY') {
            exportUrl += `&gid=1709068160`;
          }
        }
      }
      
      let fetchOptions: any = {};
      if (oauth2Client.credentials && oauth2Client.credentials.access_token) {
        fetchOptions.headers = {
          Authorization: `Bearer ${oauth2Client.credentials.access_token}`
        };
      }
      
      const response = await fetch(exportUrl, fetchOptions);
      if (!response.ok) {
        throw new Error(`Failed to fetch sheet: ${response.statusText} (${response.status})`);
      }
      const csvText = await response.text();
      
      const records = parse(csvText, {
        columns: true,
        skip_empty_lines: true,
        trim: true,
        bom: true
      });

      let invoices = readDb();

      for (let idx = 0; idx < records.length; idx++) {
        const row = records[idx];
        // Map the columns from the expected CSV format
        // Matching actual CSV headers: 'PO Number', 'PO Date', 'Supplier Name', 'Total Amount ($)', 'Expected Delivery'
        const vendor = row['Supplier'] || row['Supplier Name'] || row['Vendor'] || row['vendor'] || 'Unknown Vendor';
        let rawAmount = row['Total'] || row['Amount'] || row['Total Amount ($)'] || row['amount'] || '0';
        
        // Ensure amount has $ if it doesn't already
        if (!rawAmount.startsWith('$')) {
            rawAmount = `$${rawAmount}`;
        }
        
        const invoiceDate = row['Invoice Date'] || row['invoiceDate'] || row['PO Date'] || null;
        const terms = row['Payment Terms'] || row['Terms'] || row['terms'] || 'Net 30';
        const dueDate = row['Due Date'] || row['dueDate'] || row['Expected Delivery'] || null;
        
        const invoiceNumber = row['Invoice No.'] || row['Invoice No'] || row['Invoice Number'] || row['invoiceNumber'] || null;
        const poNumber = row['PO No.'] || row['PO No'] || row['PO Number'] || row['poNumber'] || null;
        const grn = row['GRN'] || row['grn'] || null;

        // Generate an ID (can use invoice number or index)
        const id = invoiceNumber || poNumber || `sheet-sync-${Date.now()}-${idx}`;

        const item: any = {
          id,
          vendor,
          amount: rawAmount,
          invoiceDate,
          terms,
          dueDate,
          poNumber,
          grn,
          statusAlert: 'Clear (Synced)',
          sourceType: 'sheet',
          processedAt: new Date().toISOString(),
          invoiceNumber,
        };

        const eventId = await syncInvoiceToGoogleCalendar(item);
        if (eventId) {
          item.googleCalendarEventId = eventId;
        }

        const index = invoices.findIndex((i: any) => i.id === item.id);
        if (index > -1) {
          invoices[index] = { ...invoices[index], ...item };
        } else {
          invoices.push(item);
        }
      }

      writeDb(invoices);
      res.json({ success: true, count: records.length, data: invoices });
    } catch (err: any) {
      console.error('Error syncing sheet:', err);
      res.status(500).json({ error: err.message });
    }
  });

  // Upload CSV Endpoint
  app.post('/api/invoices/upload', async (req, res) => {
    try {
      const csvText = req.body;
      if (!csvText || typeof csvText !== 'string') {
        throw new Error('No valid CSV body provided.');
      }

      const { parse } = await import('csv-parse/sync');
      const records = parse(csvText, {
        columns: true,
        skip_empty_lines: true,
        trim: true,
        bom: true
      });

      let invoices = readDb();

      for (let idx = 0; idx < records.length; idx++) {
        const row = records[idx];
        // Map the columns from the expected CSV format
        const vendor = row['Supplier'] || row['Supplier Name'] || row['Vendor'] || row['vendor'] || 'Unknown Vendor';
        let rawAmount = row['Total'] || row['Amount'] || row['Total Amount ($)'] || row['amount'] || '0';
        
        if (!rawAmount.startsWith('$')) {
            rawAmount = `$${rawAmount}`;
        }
        
        const invoiceDate = row['Invoice Date'] || row['invoiceDate'] || row['PO Date'] || null;
        const terms = row['Payment Terms'] || row['Terms'] || row['terms'] || 'Net 30';
        const dueDate = row['Due Date'] || row['dueDate'] || row['Expected Delivery'] || null;
        
        const invoiceNumber = row['Invoice No.'] || row['Invoice No'] || row['Invoice Number'] || row['invoiceNumber'] || null;
        const poNumber = row['PO No.'] || row['PO No'] || row['PO Number'] || row['poNumber'] || null;
        const grn = row['GRN'] || row['grn'] || null;

        // Generate an ID (can use invoice number or index)
        const id = invoiceNumber || poNumber || `csv-upload-${Date.now()}-${idx}`;

        const item: any = {
          id,
          vendor,
          amount: rawAmount,
          invoiceDate,
          terms,
          dueDate,
          poNumber,
          grn,
          statusAlert: 'Clear (Uploaded)',
          sourceType: 'csv',
          processedAt: new Date().toISOString(),
          invoiceNumber,
        };

        const eventId = await syncInvoiceToGoogleCalendar(item);
        if (eventId) {
          item.googleCalendarEventId = eventId;
        }

        const index = invoices.findIndex((i: any) => i.id === item.id);
        if (index > -1) {
          invoices[index] = { ...invoices[index], ...item };
        } else {
          invoices.push(item);
        }
      }

      writeDb(invoices);
      res.json({ success: true, count: records.length, data: invoices });
    } catch (err: any) {
      console.error('Error parsing CSV:', err);
      res.status(500).json({ error: err.message });
    }
  });

  // Test Email Endpoint
  app.post('/api/test-email', async (req, res) => {
    if (!resend) {
      console.log('Resend not configured or using mock, logging mock email.');
      return res.json({ success: true, isMock: true, message: 'Mock email logged to server console.' });
    }
    try {
      const info = await resend.emails.send({
        from: 'onboarding@resend.dev',
        to: 'paymentduedatechecker@gmail.com',
        subject: 'Test Reminder Email',
        text: 'Hi Madam Lim,\n\nThis is a test notification from your AP Assistant to verify the email system is working correctly.\n\nBest,\nAP Assistant',
        html: '<p>Hi Madam Lim,</p><p>This is a test notification from your AP Assistant to verify the email system is working correctly.</p><p>Best,<br>AP Assistant</p>',
      });
      if (info.error) {
        throw new Error(info.error.message);
      }
      res.json({ success: true, messageId: info.data?.id });
    } catch (err: any) {
      console.error('Error sending test email:', err);
      res.status(500).json({ error: err.message || 'Unknown error' });
    }
  });

 

  // Vite development vs production static setup
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*all', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Payment Due Date Checker server running on http://0.0.0.0:${PORT}`);
  });
}

/**
 * Deterministic fallback regex extractor when offline / no Gemini key
 */
function heuristicInvoiceExtract(text: string) {
  let vendor = 'Unknown Vendor';
  let amount = '$0.00';
  let invoiceDate: string | null = null;
  let invoiceNumber: string | null = null;
  let terms: string | null = null;
  let notes: string | null = null;

  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);

  // Vendor extraction
  const vendorMatch =
    text.match(/Vendor:\s*([^\n]+)/i) ||
    text.match(/Supplier:\s*([^\n]+)/i) ||
    text.match(/From:\s*([^\n]+)/i) ||
    text.match(/([A-Z0-9\s&,.'"-]+ (?:Inc|LLC|Co|Corp|Supplies|Distributors|Depot|Hardware|Lumber|Paint|Tools))/i);
  if (vendorMatch) {
    vendor = vendorMatch[1].trim();
  } else if (lines.length > 0 && !lines[0].toLowerCase().includes('invoice')) {
    vendor = lines[0];
  }

  // Amount extraction
  const amountMatch =
    text.match(/(?:TOTAL|Amount Due|Balance Due|Total Due|Payable):\s*(\$?\d{1,3}(?:,\d{3})*(?:\.\d{2})?)/i) ||
    text.match(/(\$\d{1,3}(?:,\d{3})*(?:\.\d{2})?)/);
  if (amountMatch) {
    amount = amountMatch[1].startsWith('$') ? amountMatch[1] : `$${amountMatch[1]}`;
  }

  // Invoice Date extraction
  const dateMatch =
    text.match(/(?:Invoice Date|Date):\s*(\d{4}[-/.]\d{1,2}[-/.]\d{1,2}|\d{1,2}[-/.]\d{1,2}[-/.]\d{4}|[A-Za-z]+\s+\d{1,2},?\s+\d{4})/i) ||
    text.match(/(\d{4}-\d{2}-\d{2})/);
  if (dateMatch) {
    const rawD = dateMatch[1];
    const parsed = new Date(rawD);
    if (!isNaN(parsed.getTime())) {
      const yyyy = parsed.getFullYear();
      const mm = String(parsed.getMonth() + 1).padStart(2, '0');
      const dd = String(parsed.getDate()).padStart(2, '0');
      invoiceDate = `${yyyy}-${mm}-${dd}`;
    }
  }

  // Invoice Number
  const invNoMatch = text.match(/(?:Invoice\s*(?:#|No|Number)?|INV#):\s*([A-Z0-9-]+)/i);
  if (invNoMatch) {
    invoiceNumber = invNoMatch[1];
  }

  // Terms extraction
  const termsMatch =
    text.match(/(?:Payment Terms|Terms):\s*([^\n]+)/i) ||
    text.match(/(2\/10\s*Net\s*30|Net\s*\d+|Due on Receipt|End of Month|COD|EOM)/i);
  if (termsMatch) {
    terms = termsMatch[1].trim();
  }

  return {
    vendor,
    amount,
    invoiceDate,
    invoiceNumber,
    terms,
    notes,
  };
}

startServer();
