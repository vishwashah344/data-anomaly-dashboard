const XLSX = require('xlsx');

function checkDuplicates() {
  const workbook = XLSX.readFile('dataset.xlsx');
  const invoices = XLSX.utils.sheet_to_json(workbook.Sheets['Invoices'], { defval: "" });
  const estimates = XLSX.utils.sheet_to_json(workbook.Sheets['Estimates'], { defval: "" });

  console.log('=== DUPLICATE INVOICES (Same Client, Date, Amount) ===');
  const invSeen = {};
  invoices.forEach(inv => {
    const key = `${inv.client_id}_${inv.issue_date}_${Number(inv.amount).toFixed(2)}`;
    if (invSeen[key]) {
      invSeen[key].push(inv);
    } else {
      invSeen[key] = [inv];
    }
  });

  Object.keys(invSeen).forEach(key => {
    if (invSeen[key].length > 1) {
      console.log(`Key ${key} has duplicates:`);
      invSeen[key].forEach(inv => {
        console.log(`  - ID: ${inv.invoice_id}, Name: ${inv.client_name}, Line Items: "${inv.line_items}", Status: ${inv.status}, Notes: "${inv.notes}"`);
      });
    }
  });

  console.log('\n=== DUPLICATE ESTIMATES (Same Client, Date, Amount) ===');
  const estSeen = {};
  estimates.forEach(est => {
    const key = `${est.client_id}_${est.issue_date}_${Number(est.amount).toFixed(2)}`;
    if (estSeen[key]) {
      estSeen[key].push(est);
    } else {
      estSeen[key] = [est];
    }
  });

  Object.keys(estSeen).forEach(key => {
    if (estSeen[key].length > 1) {
      console.log(`Key ${key} has duplicates:`);
      estSeen[key].forEach(est => {
        console.log(`  - ID: ${est.estimate_id}, Name: ${est.client_name}, Status: ${est.status}, Notes: "${est.notes}"`);
      });
    }
  });
}

checkDuplicates();
