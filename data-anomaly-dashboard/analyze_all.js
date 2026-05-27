const XLSX = require('xlsx');

// Helper to convert Excel date number to JS Date
function excelDateToJSDate(serial) {
  if (!serial) return null;
  const utc_days = Math.floor(serial - 25569);
  const utc_value = utc_days * 86400;
  const date_info = new Date(utc_value * 1000);
  const fractional_day = serial - Math.floor(serial) + 0.0000001;
  let total_seconds = Math.floor(86400 * fractional_day);
  const seconds = total_seconds % 60;
  total_seconds -= seconds;
  const minutes = Math.floor(total_seconds / 60) % 60;
  const hours = Math.floor(total_seconds / 3600);
  return new Date(date_info.getFullYear(), date_info.getMonth(), date_info.getDate(), hours, minutes, seconds);
}

function formatDate(date) {
  if (!date) return '';
  return date.toISOString().split('T')[0];
}

function runAnalysis() {
  const workbook = XLSX.readFile('dataset.xlsx');
  
  const invoices = XLSX.utils.sheet_to_json(workbook.Sheets['Invoices'], { defval: "" });
  const estimates = XLSX.utils.sheet_to_json(workbook.Sheets['Estimates'], { defval: "" });
  const clients = XLSX.utils.sheet_to_json(workbook.Sheets['Clients'], { defval: "" });

  console.log(`--- Loaded ${invoices.length} invoices, ${estimates.length} estimates, ${clients.length} clients ---`);

  // 1. Client Mismatches (ID vs Name vs Industry)
  console.log('\n=== 1. CLIENT ID & NAME MISMATCHES ===');
  const clientMap = {};
  clients.forEach(c => {
    clientMap[c.client_id] = c;
  });

  const invoiceClientNames = {};
  const estimateClientNames = {};

  invoices.forEach(inv => {
    if (!invoiceClientNames[inv.client_id]) invoiceClientNames[inv.client_id] = new Set();
    invoiceClientNames[inv.client_id].add(inv.client_name);
  });

  estimates.forEach(est => {
    if (!estimateClientNames[est.client_id]) estimateClientNames[est.client_id] = new Set();
    estimateClientNames[est.client_id].add(est.client_name);
  });

  console.log('Mismatches in Invoices client names vs Clients sheet:');
  Object.keys(invoiceClientNames).forEach(id => {
    const clientsSheetName = clientMap[id] ? clientMap[id].name : 'MISSING';
    const invoiceNames = Array.from(invoiceClientNames[id]);
    if (invoiceNames.length > 1 || invoiceNames[0] !== clientsSheetName) {
      console.log(`Client ID ${id}: In Clients Sheet = "${clientsSheetName}", In Invoices = [${invoiceNames.map(n => `"${n}"`).join(', ')}]`);
    }
  });

  console.log('\nMismatches in Estimates client names vs Clients sheet:');
  Object.keys(estimateClientNames).forEach(id => {
    const clientsSheetName = clientMap[id] ? clientMap[id].name : 'MISSING';
    const estimateNames = Array.from(estimateClientNames[id]);
    if (estimateNames.length > 1 || estimateNames[0] !== clientsSheetName) {
      console.log(`Client ID ${id}: In Clients Sheet = "${clientsSheetName}", In Estimates = [${estimateNames.map(n => `"${n}"`).join(', ')}]`);
    }
  });

  // 2. Invoice Date & Payment Anomalies
  console.log('\n=== 2. INVOICE ANOMALIES ===');
  invoices.forEach(inv => {
    const issueDate = excelDateToJSDate(inv.issue_date);
    const dueDate = excelDateToJSDate(inv.due_date);
    const amount = Number(inv.amount);
    
    // Check due date before issue date
    if (issueDate && dueDate && dueDate < issueDate) {
      console.log(`INV-DATE-ERR: Invoice ${inv.invoice_id} has due date (${formatDate(dueDate)}) before issue date (${formatDate(issueDate)})`);
    }

    // Check negative or zero amount
    if (amount <= 0 || isNaN(amount)) {
      console.log(`INV-AMOUNT-ERR: Invoice ${inv.invoice_id} has invalid amount: ${inv.amount}`);
    }

    // Check invoice status logic
    // Overdue check: if due date is in the past, and status is "Unpaid" or "Pending" or "Overdue", or if status is "Overdue" but due date is in the future.
    // Let's assume the "current time" for the data is around the max date in the sheet or standard 2026.
    // Let's find what the latest date is in the invoices.
  });

  // Find max issue date to understand the timeline context
  let maxDate = null;
  let minDate = null;
  invoices.forEach(inv => {
    const issueDate = excelDateToJSDate(inv.issue_date);
    if (issueDate) {
      if (!maxDate || issueDate > maxDate) maxDate = issueDate;
      if (!minDate || issueDate < minDate) minDate = issueDate;
    }
  });
  console.log(`Invoice Issue Dates range from ${formatDate(minDate)} to ${formatDate(maxDate)}`);

  // Let's see what the statuses of invoices are
  const invStatuses = {};
  invoices.forEach(inv => {
    invStatuses[inv.status] = (invStatuses[inv.status] || 0) + 1;
  });
  console.log('Invoice Statuses:', invStatuses);

  // Let's see if there are invoices marked as Paid but have notes saying they are unpaid, or vice-versa.
  console.log('\n=== 3. TEXT & STATUS DISCREPANCIES ===');
  invoices.forEach(inv => {
    const notes = inv.notes.toLowerCase();
    const status = inv.status.toLowerCase();
    const line = inv.line_items.toLowerCase();

    if (status === 'paid' && (notes.includes('unpaid') || notes.includes('overdue') || notes.includes('dispute') || notes.includes('write off') || notes.includes('outstanding') || notes.includes('refuse'))) {
      console.log(`INV-DISPUTE-PAID: Invoice ${inv.invoice_id} status is Paid, but notes say: "${inv.notes}"`);
    }

    if (status === 'overdue' && (notes.includes('paid in full') || notes.includes('cleared') || notes.includes('settled'))) {
      console.log(`INV-SETTLED-OVERDUE: Invoice ${inv.invoice_id} status is Overdue, but notes say: "${inv.notes}"`);
    }

    // Any double invoice IDs?
  });

  // Check duplicate invoice IDs
  const invIds = {};
  invoices.forEach(inv => {
    invIds[inv.invoice_id] = (invIds[inv.invoice_id] || 0) + 1;
  });
  const dupInvs = Object.keys(invIds).filter(id => invIds[id] > 1);
  if (dupInvs.length > 0) {
    console.log('Duplicate Invoice IDs:', dupInvs);
  } else {
    console.log('No duplicate Invoice IDs.');
  }

  // Check estimate status won/lost and match with invoices
  console.log('\n=== 4. ESTIMATE TO INVOICE LINKAGE AND REVENUE LEAKS ===');
  // How do estimates transition to invoices?
  // Let's see if we can match won estimates to invoices.
  // Can we match by amount, client_id, and timing?
  const wonEstimates = estimates.filter(e => e.status.toLowerCase() === 'won');
  console.log(`Total won estimates: ${wonEstimates.length}`);
  
  wonEstimates.forEach(est => {
    const estDate = excelDateToJSDate(est.issue_date);
    const estAmount = Number(est.amount);
    
    // Find matching invoice
    // A matching invoice would have same client_id, and issue_date >= est.issue_date, and amount close to est.amount or similar line items.
    const matches = invoices.filter(inv => {
      const invDate = excelDateToJSDate(inv.issue_date);
      const invAmount = Number(inv.amount);
      const clientMatch = inv.client_id === est.client_id;
      const dateMatch = invDate && estDate && invDate >= estDate;
      // Let's see if amount matches or is close
      const amountMatch = Math.abs(invAmount - estAmount) < 5.0; // within $5
      return clientMatch && amountMatch;
    });

    if (matches.length === 0) {
      console.log(`EST-LEAK: Won Estimate ${est.estimate_id} for client ${est.client_id} (${est.client_name}) of amount $${est.amount} (issued ${formatDate(estDate)}) has no matching invoice! Notes: "${est.notes}"`);
    } else if (matches.length > 1) {
      console.log(`EST-MULTIPLE-MATCHES: Won Estimate ${est.estimate_id} has multiple invoice matches: ${matches.map(m => m.invoice_id).join(', ')}`);
    }
  });

  // What about "Lost" estimates that actually have invoices? Or "Pending" estimates that have invoices?
  console.log('\n=== 5. OTHER ESTIMATE STATUS ANOMALIES ===');
  estimates.forEach(est => {
    const estDate = excelDateToJSDate(est.issue_date);
    const estAmount = Number(est.amount);
    
    if (est.status.toLowerCase() === 'lost' || est.status.toLowerCase() === 'pending') {
      const matches = invoices.filter(inv => {
        const invDate = excelDateToJSDate(inv.issue_date);
        const invAmount = Number(inv.amount);
        return inv.client_id === est.client_id && Math.abs(invAmount - estAmount) < 5.0 && invDate >= estDate;
      });

      if (matches.length > 0) {
        console.log(`EST-MISMATCHED-STATUS: Estimate ${est.estimate_id} (${est.status}) of amount $${est.amount} has matching Invoice(s) ${matches.map(m => m.invoice_id).join(', ')}! Notes: "${est.notes}"`);
      }
    }
  });
}

runAnalysis();
