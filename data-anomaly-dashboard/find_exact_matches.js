const XLSX = require('xlsx');

function findExactMatches() {
  const workbook = XLSX.readFile('dataset.xlsx');
  const invoices = XLSX.utils.sheet_to_json(workbook.Sheets['Invoices'], { defval: "" });
  const estimates = XLSX.utils.sheet_to_json(workbook.Sheets['Estimates'], { defval: "" });

  console.log('--- Matching Estimates to Invoices ---');
  let matchedCount = 0;
  estimates.forEach(est => {
    const estAmount = Number(est.amount);
    const matches = invoices.filter(inv => {
      const invAmount = Number(inv.amount);
      return inv.client_id === est.client_id && Math.abs(invAmount - estAmount) < 0.01;
    });

    if (matches.length > 0) {
      matchedCount++;
      console.log(`Estimate ${est.estimate_id} (Status: ${est.status}) matches Invoice(s) ${matches.map(m => `${m.invoice_id} (Status: ${m.status})`).join(', ')} for amount $${est.amount}`);
    }
  });
  console.log(`Total matched estimates by exact amount & client: ${matchedCount} / ${estimates.length}`);
}

findExactMatches();
