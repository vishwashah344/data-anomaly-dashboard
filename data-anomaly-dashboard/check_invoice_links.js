const XLSX = require('xlsx');

function checkInvoiceLinks() {
  const workbook = XLSX.readFile('dataset.xlsx');
  const invoices = XLSX.utils.sheet_to_json(workbook.Sheets['Invoices'], { defval: "" });

  invoices.forEach(inv => {
    const text = (inv.notes + " " + inv.line_items).toLowerCase();
    if (text.includes('estimate') || text.includes('est') || /e\d{4}/.test(text)) {
      console.log(`Invoice ${inv.invoice_id} mention: notes="${inv.notes}" line_items="${inv.line_items}"`);
    }
  });
}

checkInvoiceLinks();
