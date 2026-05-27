const XLSX = require('xlsx');

function excelDateToJSDate(serial) {
  if (!serial) return null;
  const utc_days = Math.floor(serial - 25569);
  const utc_value = utc_days * 86400;
  return new Date(utc_value * 1000);
}

function analyzeOverdue() {
  const workbook = XLSX.readFile('dataset.xlsx');
  const invoices = XLSX.utils.sheet_to_json(workbook.Sheets['Invoices'], { defval: "" });
  const clients = XLSX.utils.sheet_to_json(workbook.Sheets['Clients'], { defval: "" });

  const clientMap = {};
  clients.forEach(c => { clientMap[c.client_id] = c; });

  const clientOverdue = {};
  let totalOverdueAmount = 0;
  let dateErrorsCount = 0;

  invoices.forEach(inv => {
    const issueDate = excelDateToJSDate(inv.issue_date);
    const dueDate = excelDateToJSDate(inv.due_date);
    const amount = Number(inv.amount);
    
    if (issueDate && dueDate && dueDate < issueDate) {
      dateErrorsCount++;
      console.log(`INV-DATE-ERROR: Invoice ${inv.invoice_id} (Client: ${inv.client_name}) has due date ${dueDate.toISOString().split('T')[0]} which is BEFORE issue date ${issueDate.toISOString().split('T')[0]}`);
    }

    if (inv.status === 'Overdue') {
      totalOverdueAmount += amount;
      if (!clientOverdue[inv.client_id]) {
        clientOverdue[inv.client_id] = {
          name: inv.client_name,
          amount: 0,
          count: 0,
          health: clientMap[inv.client_id] ? clientMap[inv.client_id].health : 'unknown'
        };
      }
      clientOverdue[inv.client_id].amount += amount;
      clientOverdue[inv.client_id].count += 1;
    }
  });

  console.log(`\nTotal Overdue Amount: $${totalOverdueAmount.toFixed(2)}`);
  console.log(`Total Invoice Date Errors: ${dateErrorsCount}`);

  console.log('\n=== OVERDUE AMOUNT BY CLIENT ===');
  const sortedClients = Object.values(clientOverdue).sort((a, b) => b.amount - a.amount);
  sortedClients.forEach(c => {
    console.log(`Client: ${c.name} (${c.health}) | Overdue Amount: $${c.amount.toFixed(2)} | Invoice Count: ${c.count}`);
  });
}

analyzeOverdue();
