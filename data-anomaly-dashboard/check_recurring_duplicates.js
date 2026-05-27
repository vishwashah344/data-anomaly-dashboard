const XLSX = require('xlsx');

function checkRecurringDuplicates() {
  const workbook = XLSX.readFile('dataset.xlsx');
  const invoices = XLSX.utils.sheet_to_json(workbook.Sheets['Invoices'], { defval: "" });

  console.log('=== INVOICES WITH SAME CLIENT, AMOUNT, AND LINE ITEMS ===');
  const seen = {};
  invoices.forEach(inv => {
    const key = `${inv.client_id}_${Number(inv.amount).toFixed(2)}_${inv.line_items.trim().toLowerCase()}`;
    if (seen[key]) {
      seen[key].push(inv);
    } else {
      seen[key] = [inv];
    }
  });

  Object.keys(seen).forEach(key => {
    if (seen[key].length > 1) {
      console.log(`Key: ${key}`);
      seen[key].forEach(inv => {
        console.log(`  - ID: ${inv.invoice_id}, Date: ${inv.issue_date}, Status: ${inv.status}, Notes: "${inv.notes}"`);
      });
    }
  });
}

checkRecurringDuplicates();
