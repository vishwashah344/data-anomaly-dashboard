const XLSX = require('xlsx');

function excelDateToJSDate(serial) {
  if (!serial) return null;
  const utc_days = Math.floor(serial - 25569);
  const utc_value = utc_days * 86400;
  return new Date(utc_value * 1000);
}

function formatDate(d) {
  return d ? d.toISOString().split('T')[0] : '';
}

function checkStatusDates() {
  const workbook = XLSX.readFile('dataset.xlsx');
  const invoices = XLSX.utils.sheet_to_json(workbook.Sheets['Invoices'], { defval: "" });

  // Assume the "as-of" date is the max issue date
  let maxIssueDate = null;
  invoices.forEach(inv => {
    const d = excelDateToJSDate(inv.issue_date);
    if (d && (!maxIssueDate || d > maxIssueDate)) {
      maxIssueDate = d;
    }
  });

  console.log(`Assuming dataset 'As-Of' Date is ${formatDate(maxIssueDate)} (Max issue date)`);

  console.log('\n=== CHECKING OVERDUE INVOICES ===');
  invoices.forEach(inv => {
    const dueDate = excelDateToJSDate(inv.due_date);
    if (inv.status === 'Overdue' && dueDate && dueDate > maxIssueDate) {
      console.log(`ANOMALY: Invoice ${inv.invoice_id} is marked Overdue but due date is ${formatDate(dueDate)} (after As-Of date)`);
    }
  });

  console.log('\n=== CHECKING SENT INVOICES (SHOULD THEY BE OVERDUE?) ===');
  let overdueSentCount = 0;
  let overdueSentTotal = 0;
  invoices.forEach(inv => {
    const dueDate = excelDateToJSDate(inv.due_date);
    if (inv.status === 'Sent' && dueDate && dueDate <= maxIssueDate) {
      overdueSentCount++;
      overdueSentTotal += Number(inv.amount);
      console.log(`ANOMALY: Invoice ${inv.invoice_id} is marked Sent but its due date was ${formatDate(dueDate)} (which has passed!) Amount: $${inv.amount}`);
    }
  });
  console.log(`Total Sent invoices that are actually overdue: ${overdueSentCount} (Total amount: $${overdueSentTotal.toFixed(2)})`);
}

checkStatusDates();
