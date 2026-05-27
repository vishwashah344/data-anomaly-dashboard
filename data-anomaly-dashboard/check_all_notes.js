const XLSX = require('xlsx');

function checkAllNotes() {
  const workbook = XLSX.readFile('dataset.xlsx');
  const invoices = XLSX.utils.sheet_to_json(workbook.Sheets['Invoices'], { defval: "" });
  const estimates = XLSX.utils.sheet_to_json(workbook.Sheets['Estimates'], { defval: "" });

  console.log('=== INVOICE NOTES ANALYSIS ===');
  invoices.forEach(inv => {
    if (inv.notes.trim() !== "") {
      console.log(`- Invoice ${inv.invoice_id} (${inv.status}, $${inv.amount}): "${inv.notes}"`);
    }
  });

  console.log('\n=== ESTIMATE NOTES ANALYSIS ===');
  estimates.forEach(est => {
    if (est.notes.trim() !== "") {
      console.log(`- Estimate ${est.estimate_id} (${est.status}, $${est.amount}): "${est.notes}"`);
    }
  });
}

checkAllNotes();
