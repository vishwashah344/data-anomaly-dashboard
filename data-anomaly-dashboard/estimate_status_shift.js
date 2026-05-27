const XLSX = require('xlsx');

const noteToNaturalStatus = {
  "Competitor came in 15% lower": "Lost",
  "Scope creep concerns — flagged to PM": "Pending",
  "Verbal yes, waiting on signed SOW": "Won",
  "Client requested itemized breakdown": "Pending",
  "Budget approved Q3": "Won",
  "Referral from existing client": "Pending",
  "Client ghosted after second follow-up": "Lost",
  "Wants payment plan": "Pending",
  "Needs revised pricing": "Pending",
  "Decision delayed — board meeting next month": "Pending",
  "": "Pending" // Default or ignore
};

function checkEstimateShifts() {
  const workbook = XLSX.readFile('dataset.xlsx');
  const estimates = XLSX.utils.sheet_to_json(workbook.Sheets['Estimates'], { defval: "" });

  const actualStatuses = estimates.map(e => e.status);
  const naturalStatuses = estimates.map(e => noteToNaturalStatus[e.notes]);

  console.log('Comparing Actual Statuses to Natural Statuses based on Notes:');
  
  // Try different shifts
  for (let shift = -10; shift <= 10; shift++) {
    let matches = 0;
    let totalCompared = 0;
    for (let i = 0; i < estimates.length; i++) {
      const naturalIndex = i;
      const actualIndex = i + shift;
      if (actualIndex >= 0 && actualIndex < estimates.length) {
        if (estimates[naturalIndex].notes === "") continue; // Skip blank notes
        if (actualStatuses[actualIndex] === naturalStatuses[naturalIndex]) {
          matches++;
        }
        totalCompared++;
      }
    }
    console.log(`Shift ${shift}: Matches = ${matches} / ${totalCompared} (${((matches / totalCompared) * 100).toFixed(1)}%)`);
  }
}

checkEstimateShifts();
