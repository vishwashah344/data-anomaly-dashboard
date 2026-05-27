const XLSX = require('xlsx');

const naturalIndustries = {
  'C1001': 'Healthcare',
  'C1002': 'Legal',
  'C1003': 'Manufacturing',
  'C1004': 'Retail',
  'C1005': 'Construction',
  'C1006': 'Real Estate',
  'C1007': 'Professional Services',
  'C1008': 'Nonprofit',
  'C1009': 'Education',
  'C1010': 'Hospitality',
  'C1011': 'Healthcare',
  'C1012': 'Legal',
  'C1013': 'Manufacturing',
  'C1014': 'Retail',
  'C1015': 'Construction',
  'C1016': 'Real Estate',
  'C1017': 'Professional Services',
  'C1018': 'Nonprofit',
  'C1019': 'Education',
  'C1020': 'Hospitality',
  'C1021': 'Healthcare',
  'C1022': 'Legal',
  'C1023': 'Manufacturing',
  'C1024': 'Retail',
  'C1025': 'Construction',
  'C1026': 'Real Estate',
  'C1027': 'Professional Services',
  'C1028': 'Nonprofit',
  'C1029': 'Education',
  'C1030': 'Hospitality'
};

function compareRevenue() {
  const workbook = XLSX.readFile('dataset.xlsx');
  const invoices = XLSX.utils.sheet_to_json(workbook.Sheets['Invoices'], { defval: "" });
  const clients = XLSX.utils.sheet_to_json(workbook.Sheets['Clients'], { defval: "" });

  const clientActualIndustry = {};
  clients.forEach(c => {
    clientActualIndustry[c.client_id] = c.industry;
  });

  const actualRevenue = {};
  const naturalRevenue = {};

  // Initialize
  const allIndustries = [
    'Healthcare', 'Legal', 'Manufacturing', 'Retail', 'Construction',
    'Real Estate', 'Professional Services', 'Nonprofit', 'Education', 'Hospitality'
  ];
  allIndustries.forEach(ind => {
    actualRevenue[ind] = 0;
    naturalRevenue[ind] = 0;
  });

  invoices.forEach(inv => {
    if (inv.status === 'Draft') return; // exclude drafts
    const amount = Number(inv.amount);
    const actInd = clientActualIndustry[inv.client_id];
    const natInd = naturalIndustries[inv.client_id];

    if (actInd && actualRevenue[actInd] !== undefined) {
      actualRevenue[actInd] += amount;
    }
    if (natInd && naturalRevenue[natInd] !== undefined) {
      naturalRevenue[natInd] += amount;
    }
  });

  console.log('=== INDUSTRY REVENUE COMPARISON (Excl. Drafts) ===');
  console.log('Industry'.padEnd(25) + ' | Actual Sheet Rev | Correct (Natural) Rev | Difference ($) | Diff %');
  console.log('-'.repeat(85));
  
  allIndustries.forEach(ind => {
    const act = actualRevenue[ind] || 0;
    const nat = naturalRevenue[ind] || 0;
    const diff = nat - act;
    const diffPct = act > 0 ? (diff / act) * 100 : 0;
    
    console.log(
      ind.padEnd(25) + ' | ' +
      `$${act.toFixed(2)}`.padStart(16) + ' | ' +
      `$${nat.toFixed(2)}`.padStart(21) + ' | ' +
      `$${diff.toFixed(2)}`.padStart(14) + ' | ' +
      `${diffPct >= 0 ? '+' : ''}${diffPct.toFixed(1)}%`
    );
  });
}

compareRevenue();
