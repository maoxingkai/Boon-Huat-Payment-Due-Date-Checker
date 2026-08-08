export interface SampleInvoice {
  id: string;
  title: string;
  description: string;
  text: string;
  category: 'standard' | 'discount' | 'anomaly_date' | 'anomaly_terms' | 'overdue' | 'email_raw';
}

export const SAMPLE_INVOICES: SampleInvoice[] = [
  {
    id: 'sample-1',
    title: 'Acme Fasteners & Supply (Net 30)',
    description: 'Standard hardware shipment invoice with clear Net 30 terms.',
    category: 'standard',
    text: `INVOICE #INV-2026-8810
Vendor: Acme Fasteners & Supply Co.
Date: 2026-07-15
PO Number: PO-99421
Ship To: Main Hardware Store #1

Description                        Qty     Unit Price     Total
----------------------------------------------------------------
5/16" Stainless Steel Bolts (100x) 10      $18.50        $185.00
3/8" Zinc Heavy Nuts (200x)        5       $24.00        $120.00
Galvanized Washers 1/2" Box        8       $14.25        $114.00
----------------------------------------------------------------
Subtotal:                                                $419.00
Tax (8%):                                                $33.52
TOTAL AMOUNT DUE:                                        $452.52

Payment Terms: Net 30
Remit to: payments@acmefasteners.com`,
  },
  {
    id: 'sample-2',
    title: 'Milwaukee Power Tools (2/10 Net 30 Discount)',
    description: 'Hardware distributor invoice offering a 2% discount if paid within 10 days.',
    category: 'discount',
    text: `INVOICE STATEMENT
Supplier: Milwaukee Power Tool Direct
Invoice #: MKE-90412
Invoice Date: 2026-07-28
Customer: Hardware Depot

Items:
- M18 FUEL 1/2" Hammer Drill Kit x 2 @ $299.00 = $598.00
- M12 RedLithium XC5.0 Battery Pack x 4 @ $89.00 = $356.00

Balance Due: $954.00
Payment Terms: 2/10 Net 30
Note: Take 2% off total if paid within 10 days of invoice date.`,
  },
  {
    id: 'sample-3',
    title: 'Pacific Lumber Yard (Missing Date Anomaly)',
    description: 'Invoice email missing the invoice date. Should trigger "Missing Date" flag.',
    category: 'anomaly_date',
    text: `INVOICE NOTICE - Order #PL-4412
Vendor: Pacific Lumber & Building Materials
Amount Due: $2,840.00
Payment Terms: Net 45

Hi Accounts Payable team,
Please find attached the billing for the 2x4 Douglas Fir studs and 3/4" CDX Plywood delivered to jobsite B last week.
Please process under Net 45 terms as per our vendor agreement.

Thank you!
Pacific Lumber Billing Dept.`,
  },
  {
    id: 'sample-4',
    title: 'Titan Hardware Depot (Missing Terms Anomaly)',
    description: 'Invoice with valid date and amount but missing payment terms. Should trigger "Missing Terms" flag.',
    category: 'anomaly_terms',
    text: `TITAN HARDWARE MANUFACTURING
Invoice Date: 2026-07-20
Invoice No: TH-88210
Billed To: Hardware Express LLC

Itemized List:
- Heavy Duty Brass Door Hinges (Box of 50): $420.00
- Commercial Door Closers Grade 1: $680.00
-----------------------------------------
Total Amount Due: $1,100.00

Thank you for your business! Please mail check to Titan Hardware, PO Box 412, Chicago IL.`,
  },
  {
    id: 'sample-5',
    title: 'National Coatings & Paint (Overdue / Due on Receipt)',
    description: 'Older invoice billed as Due on Receipt, requiring urgent flag.',
    category: 'overdue',
    text: `URGENT INVOICE REMINDER
Vendor: National Coatings & Industrial Paint
Invoice #: NC-10492
Invoice Date: 2026-06-01
Original Amount: $1,650.00

Terms: Due on Receipt
Status: Unpaid

Please remit $1,650.00 immediately via ACH or card.`,
  },
  {
    id: 'sample-6',
    title: 'Email Request - Apex Plumbing Supplies (Net 60)',
    description: 'Informal email body containing payment details buried in text.',
    category: 'email_raw',
    text: `From: billing@apexplumbing.com
Subject: Invoice for Copper Fittings Order #9012

Hello Accounts Payable,

Here is the statement for invoice #APX-77401 dated August 1, 2026.
Total for the 3/4" Copper Elbows and Brass Valves comes out to $1,895.50.
As agreed in our annual contract, payment terms are Net 60 from invoice date.

Let me know if you need any receipt copies!

Best,
Sarah Jenkins
Apex Plumbing Distributors`,
  },
];
