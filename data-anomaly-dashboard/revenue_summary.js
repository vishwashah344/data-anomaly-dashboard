const XLSX = require('xlsx');

function revenueSummary() {
  const workbook = XLSX.readFile('dataset.xlsx');
  const invoices = XLSX.utils.sheet_to_json(workbook.Sheets['Invoices'], { defval: "" });

  let totals = { Paid: 0, Overdue: 0, Sent: 0, Draft: 0 };
  let counts = { Paid: 0, Overdue: 0, Sent: 0, Draft: 0 };

  invoices.forEach(inv => {
    const status = inv.status;
    const amount = Number(inv.amount);
    if (totals[status] !== undefined) {
      totals[status] += amount;
      counts[status] += 1;
    } else {
      console.log(`Unknown status: ${status} for invoice ${inv.invoice_id}`);
    }
  });

  console.log('=== INVOICE REVENUE SUMMARY ===');
  Object.keys(totals).forEach(status => {
    console.log(`${status}: Total Amount: $${totals[status].toFixed(2)} | Count: ${counts[status]}`);
  });

  const totalInvoiced = totals.Paid + totals.Overdue + totals.Sent;
  console.log(`Total Invoiced (Excl Drafts): $${totalInvoiced.toFixed(2)}`);
  console.log(`Overdue % of Total Invoiced: ${((totals.Overdue / totalInvoiced) * 100).toFixed(1)}%`);
}

revenueSummary();
