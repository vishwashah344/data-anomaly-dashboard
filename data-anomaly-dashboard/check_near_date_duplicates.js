const XLSX = require('xlsx');

function excelDateToJSDate(serial) {
  if (!serial) return null;
  const utc_days = Math.floor(serial - 25569);
  const utc_value = utc_days * 86400;
  return new Date(utc_value * 1000);
}

function checkNearDateDuplicates() {
  const workbook = XLSX.readFile('dataset.xlsx');
  const invoices = XLSX.utils.sheet_to_json(workbook.Sheets['Invoices'], { defval: "" });

  console.log('=== INVOICES FOR SAME CLIENT AND SAME AMOUNT ISSUED WITHIN 10 DAYS ===');
  
  for (let i = 0; i < invoices.length; i++) {
    for (let j = i + 1; j < invoices.length; j++) {
      const inv1 = invoices[i];
      const inv2 = invoices[j];
      
      if (inv1.client_id === inv2.client_id && Math.abs(Number(inv1.amount) - Number(inv2.amount)) < 0.01) {
        const d1 = excelDateToJSDate(inv1.issue_date);
        const d2 = excelDateToJSDate(inv2.issue_date);
        if (d1 && d2) {
          const diffDays = Math.abs(d1 - d2) / (1000 * 60 * 60 * 24);
          if (diffDays <= 10) {
            console.log(`Potential Duplicates (Diff: ${diffDays.toFixed(1)} days):`);
            console.log(`  - ${inv1.invoice_id}: Client ${inv1.client_name}, Date: ${d1.toISOString().split('T')[0]}, Amount: $${inv1.amount}, Line: "${inv1.line_items}", Status: ${inv1.status}`);
            console.log(`  - ${inv2.invoice_id}: Client ${inv2.client_name}, Date: ${d2.toISOString().split('T')[0]}, Amount: $${inv2.amount}, Line: "${inv2.line_items}", Status: ${inv2.status}`);
          }
        }
      }
    }
  }
}

checkNearDateDuplicates();
