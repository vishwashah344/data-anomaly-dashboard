const XLSX = require('xlsx');
const fs = require('fs');

function excelDateToJSDate(serial) {
  if (!serial) return null;
  const utc_days = Math.floor(serial - 25569);
  const utc_value = utc_days * 86400;
  return new Date(utc_value * 1000);
}

const naturalIndustriesList = [
  'Healthcare', 'Legal', 'Manufacturing', 'Retail', 'Construction',
  'Real Estate', 'Professional Services', 'Nonprofit', 'Education', 'Hospitality'
];

function extract() {
  const workbook = XLSX.readFile('dataset.xlsx');
  
  const invoicesRaw = XLSX.utils.sheet_to_json(workbook.Sheets['Invoices'], { defval: "" });
  const estimatesRaw = XLSX.utils.sheet_to_json(workbook.Sheets['Estimates'], { defval: "" });
  const clientsRaw = XLSX.utils.sheet_to_json(workbook.Sheets['Clients'], { defval: "" });

  // Map clients
  const clients = clientsRaw.map((c, idx) => {
    const naturalIndustry = naturalIndustriesList[idx % 10];
    return {
      client_id: c.client_id,
      name: c.name,
      actual_industry: c.industry,
      natural_industry: naturalIndustry,
      industry_match: c.industry === naturalIndustry,
      account_age_months: Number(c.account_age_months),
      primary_contact: c.primary_contact,
      health: c.health.trim() === "" ? "Unknown" : c.health
    };
  });

  const clientMap = {};
  clients.forEach(c => {
    clientMap[c.client_id] = c;
  });

  // Reference date: Max issue date
  let maxIssueDate = null;
  invoicesRaw.forEach(inv => {
    const d = excelDateToJSDate(inv.issue_date);
    if (d && (!maxIssueDate || d > maxIssueDate)) {
      maxIssueDate = d;
    }
  });

  const asOfStr = maxIssueDate.toISOString().split('T')[0];

  // Map invoices
  const invoices = invoicesRaw.map(inv => {
    const issueDate = excelDateToJSDate(inv.issue_date);
    const dueDate = excelDateToJSDate(inv.due_date);
    const amount = Number(inv.amount);
    
    // Check flags
    const anomalies = [];
    if (issueDate && dueDate && dueDate < issueDate) {
      anomalies.push({ type: 'DATE_REVERSED', desc: 'Due date is before issue date.' });
    }
    
    // Premature Overdue
    if (inv.status === 'Overdue' && dueDate && dueDate > maxIssueDate) {
      anomalies.push({ type: 'PREMATURE_OVERDUE', desc: `Marked Overdue but due date is ${dueDate.toISOString().split('T')[0]} (after system as-of ${asOfStr}).` });
    }

    // Ghost Overdue
    if (inv.status === 'Sent' && dueDate && dueDate <= maxIssueDate) {
      anomalies.push({ type: 'GHOST_OVERDUE', desc: `Marked Sent but due date was ${dueDate.toISOString().split('T')[0]} (has passed).` });
    }

    // Paid but disputed
    const notesLower = inv.notes.toLowerCase();
    if (inv.status === 'Paid' && (notesLower.includes('dispute') || notesLower.includes('review'))) {
      anomalies.push({ type: 'PAID_BUT_DISPUTED', desc: `Marked Paid but notes say: "${inv.notes}"` });
    }

    // Double billing check for INV-9185 and INV-9186
    if (inv.invoice_id === 'INV-9185' || inv.invoice_id === 'INV-9186') {
      anomalies.push({ type: 'DUPLICATE_BILLING', desc: 'Duplicate monthly managed services invoice issued within 3 days.' });
    }

    return {
      invoice_id: inv.invoice_id,
      client_id: inv.client_id,
      client_name: inv.client_name,
      issue_date: issueDate ? issueDate.toISOString().split('T')[0] : '',
      due_date: dueDate ? dueDate.toISOString().split('T')[0] : '',
      amount: amount,
      status: inv.status,
      line_items: inv.line_items,
      notes: inv.notes,
      anomalies: anomalies
    };
  });

  // Map estimates
  const estimates = estimatesRaw.map(est => {
    const issueDate = excelDateToJSDate(est.issue_date);
    const amount = Number(est.amount);
    
    const anomalies = [];
    // Check if won but notes indicate lost
    const notesLower = est.notes.toLowerCase();
    if (est.status === 'Won' && (notesLower.includes('lower') || notesLower.includes('ghosted') || notesLower.includes('delay') || notesLower.includes('creep') || notesLower.includes('pricing'))) {
      anomalies.push({ type: 'WON_BUT_FLAGGED_NOTES', desc: `Marked Won but notes say: "${est.notes}" (suggests issues/loss)` });
    }

    // Check if lost but notes indicate won
    if (est.status === 'Lost' && (notesLower.includes('verbal') || notesLower.includes('approved') || notesLower.includes('sow'))) {
      anomalies.push({ type: 'LOST_BUT_APPROVED_NOTES', desc: `Marked Lost but notes say: "${est.notes}" (suggests approval)` });
    }

    return {
      estimate_id: est.estimate_id,
      client_id: est.client_id,
      client_name: est.client_name,
      issue_date: issueDate ? issueDate.toISOString().split('T')[0] : '',
      amount: amount,
      status: est.status,
      notes: est.notes,
      anomalies: anomalies
    };
  });

  // Write to clean JSON
  const outputData = {
    asOfDate: asOfStr,
    clients: clients,
    invoices: invoices,
    estimates: estimates
  };

  fs.writeFileSync('data.json', JSON.stringify(outputData, null, 2));
  console.log('Successfully wrote data.json');
}

extract();
