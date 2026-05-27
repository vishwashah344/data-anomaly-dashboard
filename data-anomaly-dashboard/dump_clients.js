const XLSX = require('xlsx');

function dumpClients() {
  const workbook = XLSX.readFile('dataset.xlsx');
  const sheet = workbook.Sheets['Clients'];
  const data = XLSX.utils.sheet_to_json(sheet, { defval: "" });
  console.log(data);
}

dumpClients();
