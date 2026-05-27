const XLSX = require('xlsx');

const naturalIndustries = [
  'Healthcare',             // 1: Apex Dental Group
  'Legal',                  // 2: Northstar Legal LLP
  'Manufacturing',          // 3: Brightway Manufacturing
  'Retail',                 // 4: Coral Retail Co
  'Construction',           // 5: Ironclad Construction
  'Real Estate',            // 6: Summit Realty
  'Professional Services',  // 7: Vector Consulting
  'Nonprofit',              // 8: Helping Hands Foundation
  'Education',              // 9: Riverside Academy
  'Hospitality',            // 10: Bluepoint Hospitality
  'Healthcare',             // 11: Greenfield Medical
  'Legal',                  // 12: Mason & Associates
  'Manufacturing',          // 13: Precision Tooling Inc
  'Retail',                 // 14: Marketplace Outfitters
  'Construction',           // 15: Cornerstone Builders
  'Real Estate',            // 16: Horizon Properties
  'Professional Services',  // 17: Pinnacle Advisors
  'Nonprofit',              // 18: Open Door Charity
  'Education',              // 19: Westlake Schools
  'Hospitality',            // 20: Lakeshore Inn
  'Healthcare',             // 21: MedTrust Partners
  'Legal',                  // 22: Cole Litigation
  'Manufacturing',          // 23: Forge Industries
  'Retail',                 // 24: Threadcount Apparel
  'Construction',           // 25: Bedrock Construction
  'Real Estate',            // 26: Skyline Holdings
  'Professional Services',  // 27: Crestview Strategy
  'Nonprofit',              // 28: Hope Forward
  'Education',              // 29: Lighthouse Academy
  'Hospitality'             // 30: Bayside Resort
];

function compare() {
  const workbook = XLSX.readFile('dataset.xlsx');
  const clients = XLSX.utils.sheet_to_json(workbook.Sheets['Clients'], { defval: "" });

  console.log('ID | Client Name | Actual in Sheet | Natural (Correct) | Match?');
  clients.forEach((c, idx) => {
    const nat = naturalIndustries[idx];
    const match = c.industry === nat ? 'YES' : 'NO';
    console.log(`${c.client_id} | ${c.name.padEnd(25)} | ${c.industry.padEnd(20)} | ${nat.padEnd(20)} | ${match}`);
  });
}

compare();
