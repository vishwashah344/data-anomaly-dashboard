const XLSX = require('xlsx');

function checkWon() {
  const workbook = XLSX.readFile('dataset.xlsx');
  const invoices = XLSX.utils.sheet_to_json(workbook.Sheets['Invoices'], { defval: "" });
  const estimates = XLSX.utils.sheet_to_json(workbook.Sheets['Estimates'], { defval: "" });

  const won = estimates.filter(e => e.status.toLowerCase() === 'won');
  console.log(`Total Estimates: ${estimates.length}`);
  console.log(`Won Estimates: ${won.length}`);

  won.forEach(est => {
    console.log(`\nWon Est: ${est.estimate_id}, Client: ${est.client_id} (${est.client_name}), Amount: ${est.amount}, Note: "${est.notes}"`);
    // Find all invoices for this client
    const clientInvoices = invoices.filter(inv => inv.client_id === est.client_id);
    console.log(`Invoices for this client: ${clientInvoices.length}`);
    clientInvoices.forEach(inv => {
      console.log(`  - Inv: ${inv.invoice_id}, Amount: ${inv.amount}, Status: ${inv.status}, Date: ${inv.issue_date}`);
    });
  });
}

checkWon();
