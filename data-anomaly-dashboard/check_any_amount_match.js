const XLSX = require('xlsx');

function checkAnyAmountMatch() {
  const workbook = XLSX.readFile('dataset.xlsx');
  const invoices = XLSX.utils.sheet_to_json(workbook.Sheets['Invoices'], { defval: "" });
  const estimates = XLSX.utils.sheet_to_json(workbook.Sheets['Estimates'], { defval: "" });

  const invoiceAmounts = new Set(invoices.map(inv => Number(inv.amount).toFixed(2)));
  const estimateAmounts = estimates.map(est => ({ id: est.estimate_id, amount: Number(est.amount).toFixed(2), client: est.client_name }));

  console.log('Checking if any estimate amount matches any invoice amount at all:');
  let matchCount = 0;
  estimateAmounts.forEach(est => {
    if (invoiceAmounts.has(est.amount)) {
      matchCount++;
      const matchingInvoices = invoices.filter(inv => Number(inv.amount).toFixed(2) === est.amount);
      console.log(`Estimate ${est.id} ($${est.amount}, Client: ${est.client}) matches Invoice(s): ${matchingInvoices.map(i => `${i.invoice_id} ($${i.amount}, Client: ${i.client_name})`).join(', ')}`);
    }
  });
  console.log(`Total cross-amount matches: ${matchCount}`);
}

checkAnyAmountMatch();
