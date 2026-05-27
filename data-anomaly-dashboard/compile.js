const fs = require('fs');

function compile() {
  console.log('Compiling app.js...');
  const data = fs.readFileSync('data.json', 'utf8');
  const template = fs.readFileSync('app_template.js', 'utf8');
  
  const result = template.replace('__AUDIT_DATA_PLACEHOLDER__', data);
  
  fs.writeFileSync('app.js', result, 'utf8');
  console.log('Successfully compiled app.js with embedded audit data!');
}

compile();
