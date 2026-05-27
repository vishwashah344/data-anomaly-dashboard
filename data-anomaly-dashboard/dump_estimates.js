const XLSX = require('xlsx');

function dumpEstimates() {
  const workbook = XLSX.readFile('dataset.xlsx');
  const sheet = workbook.Sheets['Estimates'];
  const data = XLSX.utils.sheet_to_json(sheet, { defval: "" });
  data.forEach((est, index) => {
    console.log(`${index + 1}. ID: ${est.estimate_id}, Status: ${est.status}, Notes: "${est.notes}"`);
  });
}

dumpEstimates();
