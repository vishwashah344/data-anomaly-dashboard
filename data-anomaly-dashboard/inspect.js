const XLSX = require('xlsx');

function inspect() {
  const workbook = XLSX.readFile('dataset.xlsx');
  console.log('Sheet Names:', workbook.SheetNames);

  workbook.SheetNames.forEach(sheetName => {
    console.log(`\n--- Sheet: ${sheetName} ---`);
    const sheet = workbook.Sheets[sheetName];
    const data = XLSX.utils.sheet_to_json(sheet, { defval: "" });
    console.log(`Total Rows: ${data.length}`);
    if (data.length > 0) {
      console.log('Columns:', Object.keys(data[0]));
      console.log('First 3 rows sample:');
      console.log(data.slice(0, 3));
    }
  });
}

inspect();
