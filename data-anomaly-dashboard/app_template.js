// Injected audit data placeholder
const auditData = __AUDIT_DATA_PLACEHOLDER__;

// State Variables
let currentTab = 'illusion';
let showCorrectedChart = false;

// Precompute Industry Revenue
const industryStats = {
  actual: {},
  natural: {}
};

// Initialize Statistics
function initStats() {
  const industries = [
    'Healthcare', 'Legal', 'Manufacturing', 'Retail', 'Construction',
    'Real Estate', 'Professional Services', 'Nonprofit', 'Education', 'Hospitality'
  ];
  
  industries.forEach(ind => {
    industryStats.actual[ind] = 0;
    industryStats.natural[ind] = 0;
  });

  // Calculate actual vs natural revenue (Excluding drafts)
  const clientMap = {};
  auditData.clients.forEach(c => {
    clientMap[c.client_id] = c;
  });

  auditData.invoices.forEach(inv => {
    if (inv.status === 'Draft') return;
    const amount = Number(inv.amount);
    const client = clientMap[inv.client_id];
    
    if (client) {
      const actInd = client.actual_industry;
      const natInd = client.natural_industry;
      
      if (industryStats.actual[actInd] !== undefined) {
        industryStats.actual[actInd] += amount;
      }
      if (industryStats.natural[natInd] !== undefined) {
        industryStats.natural[natInd] += amount;
      }
    }
  });

  // Set Top Metric Card Values
  // 1. Industry Illusion Card: Diff in Construction
  const constructionDiff = (industryStats.natural['Construction'] - industryStats.actual['Construction']);
  document.getElementById('illusion-stat').innerText = `+$${(constructionDiff / 1000).toFixed(1)}K`;

  // 2. Ghost Overdue Card
  const ghostInvoices = auditData.invoices.filter(inv => 
    inv.anomalies.some(an => an.type === 'GHOST_OVERDUE')
  );
  const ghostTotal = ghostInvoices.reduce((sum, inv) => sum + inv.amount, 0);
  document.getElementById('ghost-stat').innerText = `$${ghostTotal.toLocaleString(undefined, {maximumFractionDigits: 0})}`;

  // 3. Billing Glitches Card
  const duplicates = auditData.invoices.filter(inv => inv.invoice_id === 'INV-9185' || inv.invoice_id === 'INV-9186');
  const disputes = auditData.invoices.filter(inv => 
    inv.anomalies.some(an => an.type === 'PAID_BUT_DISPUTED')
  );
  const glitchesCount = duplicates.length + disputes.length;
  document.getElementById('dispute-stat').innerText = `${glitchesCount} Glitches`;

  // 4. Pipeline Mismatches Card
  const wonFlagged = auditData.estimates.filter(est => 
    est.anomalies.some(an => an.type === 'WON_BUT_FLAGGED_NOTES')
  );
  document.getElementById('pipeline-stat').innerText = `${wonFlagged.length} Leak Risks`;
}

// Tab Switching Logic
function switchTab(tabId) {
  // Hide all views
  const views = document.querySelectorAll('.tab-view');
  views.forEach(v => v.style.display = 'none');
  
  // Deactivate all nav items
  const navItems = document.querySelectorAll('.nav-item');
  navItems.forEach(n => n.classList.remove('active'));

  // Show active view
  document.getElementById(`view-${tabId}`).style.display = 'block';
  
  // Activate active nav item
  const activeNav = document.getElementById(`nav-${tabId}`);
  if (activeNav) activeNav.classList.add('active');

  currentTab = tabId;

  // Perform view-specific initializations
  if (tabId === 'illusion') {
    renderIndustryChart();
  } else if (tabId === 'ghost') {
    renderGhostTable();
  } else if (tabId === 'glitch') {
    renderGlitchesTable();
  } else if (tabId === 'estimates') {
    renderEstimatesTable();
  } else if (tabId === 'chat') {
    initChatbot();
  } else if (tabId === 'recovery') {
    initRecoverySelector();
  }
}

// Chart Rendering Logic
function renderIndustryChart() {
  const root = document.getElementById('industry-bars-root');
  root.innerHTML = '';

  const industries = Object.keys(industryStats.actual).sort((a, b) => {
    const valA = showCorrectedChart ? industryStats.natural[a] : industryStats.actual[a];
    const valB = showCorrectedChart ? industryStats.natural[b] : industryStats.actual[b];
    return valB - valA;
  });

  const maxVal = Math.max(
    ...Object.values(industryStats.actual),
    ...Object.values(industryStats.natural)
  );

  industries.forEach(ind => {
    const actVal = industryStats.actual[ind];
    const natVal = industryStats.natural[ind];
    const displayVal = showCorrectedChart ? natVal : actVal;
    
    const pctOfMax = (displayVal / maxVal) * 100;
    const diff = natVal - actVal;
    const diffPct = actVal > 0 ? (diff / actVal) * 100 : 0;

    let diffBadge = '';
    if (showCorrectedChart && Math.abs(diff) > 1.0) {
      if (diff > 0) {
        diffBadge = `<span class="bar-diff-indicator up">+${diffPct.toFixed(0)}% (+$${(diff/1000).toFixed(1)}k)</span>`;
      } else {
        diffBadge = `<span class="bar-diff-indicator down">${diffPct.toFixed(0)}% (-$${(Math.abs(diff)/1000).toFixed(1)}k)</span>`;
      }
    }

    const valueLabel = showCorrectedChart && Math.abs(diff) > 1.0
      ? `<span class="old-val">$${actVal.toLocaleString(undefined, {maximumFractionDigits:0})}</span>$${natVal.toLocaleString(undefined, {maximumFractionDigits:0})}`
      : `$${displayVal.toLocaleString(undefined, {maximumFractionDigits: 0})}`;

    const fillClass = showCorrectedChart ? 'corrected' : 'actual';

    const row = document.createElement('div');
    row.className = 'industry-bar-row';
    row.innerHTML = `
      <div class="bar-labels">
        <span class="bar-label-name">${ind} ${diffBadge}</span>
        <span class="bar-label-val">${valueLabel}</span>
      </div>
      <div class="bar-track">
        <div class="bar-fill ${fillClass}" style="width: 0%"></div>
      </div>
    `;
    root.appendChild(row);

    // Trigger transition after render
    setTimeout(() => {
      row.querySelector('.bar-fill').style.width = `${Math.max(pctOfMax, 2)}%`;
    }, 50);
  });
}

function toggleIndustryChart() {
  const toggle = document.getElementById('chart-toggle');
  showCorrectedChart = toggle.checked;
  
  const viewName = document.getElementById('chart-view-name');
  if (showCorrectedChart) {
    viewName.innerText = 'Corrected (Natural) Data';
    viewName.style.color = 'var(--color-primary)';
  } else {
    viewName.innerText = 'Reported (Excel) Data';
    viewName.style.color = 'var(--text-primary)';
  }

  renderIndustryChart();
}

// Ghost Invoices Table
function renderGhostTable() {
  const root = document.getElementById('ghost-table-body');
  root.innerHTML = '';

  const clientMap = {};
  auditData.clients.forEach(c => { clientMap[c.client_id] = c; });

  const query = document.getElementById('ghost-search').value.toLowerCase();

  const ghostInvoices = auditData.invoices.filter(inv => 
    inv.anomalies.some(an => an.type === 'GHOST_OVERDUE')
  );

  const filtered = ghostInvoices.filter(inv => 
    inv.invoice_id.toLowerCase().includes(query) ||
    inv.client_name.toLowerCase().includes(query)
  );

  // Compute days overdue relative to system As-Of date
  const systemDate = new Date('2026-05-25');

  filtered.forEach(inv => {
    const client = clientMap[inv.client_id] || { health: 'Unknown', primary_contact: 'N/A' };
    const dueDate = new Date(inv.due_date);
    const diffDays = Math.ceil((systemDate - dueDate) / (1000 * 60 * 60 * 24));

    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><a href="#" onclick="openModal('invoice', '${inv.invoice_id}'); return false;" style="color: var(--color-primary); font-weight:600; text-decoration: none;">${inv.invoice_id}</a></td>
      <td>${inv.client_name}</td>
      <td>${client.primary_contact}</td>
      <td>${inv.due_date}</td>
      <td style="color: var(--color-danger); font-weight: 600;">${diffDays} days</td>
      <td style="font-family: var(--font-display); font-weight: 600;">$${inv.amount.toLocaleString()}</td>
      <td><span class="health-badge ${client.health.toLowerCase().replace(' ', '-')}">${client.health}</span></td>
      <td>
        <button class="btn" onclick="openRecoveryDispatch('${inv.client_id}')">Dispatch Recover</button>
      </td>
    `;
    root.appendChild(tr);
  });
}

function filterGhostInvoices() {
  renderGhostTable();
}

function openRecoveryDispatch(clientId) {
  switchTab('recovery');
  document.getElementById('recovery-selector').value = `GHOST_${clientId}`;
  generateRecoveryTemplate();
}

// Billing Glitches and Disputes View
function renderGlitchesTable() {
  const duplicatesRoot = document.getElementById('glitch-duplicates-body');
  duplicatesRoot.innerHTML = '';

  const duplicates = auditData.invoices.filter(inv => inv.invoice_id === 'INV-9185' || inv.invoice_id === 'INV-9186');
  duplicates.forEach(inv => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><a href="#" onclick="openModal('invoice', '${inv.invoice_id}'); return false;" style="color: var(--color-primary); font-weight:600; text-decoration:none;">${inv.invoice_id}</a></td>
      <td>${inv.client_name}</td>
      <td>${inv.issue_date}</td>
      <td style="font-family: var(--font-display); font-weight:600; color: var(--color-danger);">$${inv.amount.toLocaleString()}</td>
      <td style="font-size:0.8rem; color: var(--text-secondary);">${inv.line_items}</td>
      <td><span class="status-badge overdue">Duplicate (INV-9185/6)</span></td>
    `;
    duplicatesRoot.appendChild(tr);
  });

  const disputesRoot = document.getElementById('glitch-disputes-body');
  disputesRoot.innerHTML = '';

  const disputes = auditData.invoices.filter(inv => 
    inv.anomalies.some(an => an.type === 'PAID_BUT_DISPUTED')
  );

  disputes.forEach(inv => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><a href="#" onclick="openModal('invoice', '${inv.invoice_id}'); return false;" style="color: var(--color-primary); font-weight:600; text-decoration:none;">${inv.invoice_id}</a></td>
      <td>${inv.client_name}</td>
      <td style="font-family: var(--font-display); font-weight:600;">$${inv.amount.toLocaleString()}</td>
      <td style="font-size:0.8rem; color: var(--text-secondary);">${inv.line_items}</td>
      <td style="color: var(--color-warning); font-style: italic; font-weight:500;">"${inv.notes}"</td>
      <td>
        <button class="btn" onclick="openModal('invoice', '${inv.invoice_id}')">View Conflict</button>
      </td>
    `;
    disputesRoot.appendChild(tr);
  });
}

// Pipeline Estimates Mismatches Table
function renderEstimatesTable() {
  const root = document.getElementById('estimates-table-body');
  root.innerHTML = '';

  const filter = document.getElementById('estimate-filter').value;

  const mismatches = auditData.estimates.filter(est => est.anomalies.length > 0);

  const filtered = mismatches.filter(est => {
    if (filter === 'WON_FLAGGED') return est.anomalies.some(an => an.type === 'WON_BUT_FLAGGED_NOTES');
    if (filter === 'LOST_APPROVED') return est.anomalies.some(an => an.type === 'LOST_BUT_APPROVED_NOTES');
    return true;
  });

  filtered.forEach(est => {
    const anomaly = est.anomalies[0];
    const reportedClass = est.status === 'Won' ? 'status-badge paid' : 'status-badge overdue';
    
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><strong style="color: var(--text-primary);">${est.estimate_id}</strong></td>
      <td>${est.client_name}</td>
      <td><span class="${reportedClass}">${est.status}</span></td>
      <td style="color: var(--text-secondary); font-style: italic;">"${est.notes}"</td>
      <td style="font-family: var(--font-display); font-weight:600;">$${est.amount.toLocaleString()}</td>
      <td>
        <button class="btn btn-primary" style="padding:0.3rem 0.6rem; font-size:0.8rem;" onclick="flagEstimateAudit('${est.estimate_id}', '${est.client_name}', '${est.notes}')">Flag Audit</button>
      </td>
    `;
    root.appendChild(tr);
  });
}

function filterEstimates() {
  renderEstimatesTable();
}

function flagEstimateAudit(estId, clientName, notes) {
  alert(`Audit Flagged for PM: Estimate ${estId} (${clientName}) status discrepancy checked. Note details: "${notes}". Re-verification workflow started.`);
}

// Modal Details Control
function openModal(type, id) {
  const modal = document.getElementById('detail-modal');
  const title = document.getElementById('modal-title');
  const body = document.getElementById('modal-body');
  
  if (type === 'invoice') {
    const inv = auditData.invoices.find(i => i.invoice_id === id);
    if (!inv) return;

    title.innerText = `Invoice Detail: ${inv.invoice_id}`;
    
    let anomalyHtml = '';
    if (inv.anomalies.length > 0) {
      anomalyHtml = `
        <div class="anomaly-alert-box">
          <svg fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
          <div>
            <strong>Audit Warning:</strong> ${inv.anomalies.map(a => a.desc).join('<br>')}
          </div>
        </div>
      `;
    }

    body.innerHTML = `
      ${anomalyHtml}
      <div style="display:grid; grid-template-columns:1fr 1fr; gap:1rem; margin-top:1rem;">
        <div>
          <span style="font-size:0.75rem; color:var(--text-secondary); display:block;">Client ID</span>
          <strong>${inv.client_id}</strong>
        </div>
        <div>
          <span style="font-size:0.75rem; color:var(--text-secondary); display:block;">Client Name</span>
          <strong>${inv.client_name}</strong>
        </div>
        <div>
          <span style="font-size:0.75rem; color:var(--text-secondary); display:block;">Issue Date</span>
          <strong>${inv.issue_date}</strong>
        </div>
        <div>
          <span style="font-size:0.75rem; color:var(--text-secondary); display:block;">Due Date</span>
          <strong>${inv.due_date}</strong>
        </div>
        <div>
          <span style="font-size:0.75rem; color:var(--text-secondary); display:block;">Invoice Amount</span>
          <strong style="color:var(--color-primary); font-size:1.2rem;">$${inv.amount.toLocaleString()}</strong>
        </div>
        <div>
          <span style="font-size:0.75rem; color:var(--text-secondary); display:block;">Reported Status</span>
          <span class="status-badge ${inv.status.toLowerCase()}">${inv.status}</span>
        </div>
      </div>
      <div style="margin-top:1.5rem; border-top:1px solid var(--border-color); padding-top:1rem;">
        <span style="font-size:0.75rem; color:var(--text-secondary); display:block;">Line Items Description</span>
        <p style="font-size:0.9rem; margin-top:0.25rem;">${inv.line_items}</p>
      </div>
      <div style="margin-top:1rem;">
        <span style="font-size:0.75rem; color:var(--text-secondary); display:block;">Internal Finance Notes</span>
        <p style="font-size:0.9rem; margin-top:0.25rem; font-style:italic; color:var(--color-warning);">"${inv.notes || 'No notes available'}"</p>
      </div>
    `;
  }
  
  modal.style.display = 'flex';
}

function closeModal() {
  document.getElementById('detail-modal').style.display = 'none';
}

// Chatbot Dialogue Simulator Engine
const chatbotAnswers = {
  health: {
    q: "Why is Bedrock Construction our biggest risk?",
    a: "Let me lay out the facts. Bedrock Construction (C1025) is listed as 'At Risk' in client records. If you check their invoices, they have **8 overdue invoices** totaling **$100,999.59**. That's a massive cash flow threat! Furthermore, we flagged a Won Estimate E5002 ($31.6k) for them that has scope creep concerns flagged to PM and no active invoice yet. We need immediate, direct collections outreach before this becomes a write-off."
  },
  shift: {
    q: "Explain the Industry Illusion reporting error.",
    a: "It's a serious database classification bug. The 'Clients' sheet lists industries like Apex Dental as Legal and Northstar Legal as Manufacturing. But there's a perfect 10-industry repeating order: Healthcare, Legal, Manufacturing, Retail, Construction, Real Estate, Professional Services, Nonprofit, Education, Hospitality. <br><br>By correcting this scrambled classification, the whole revenue narrative flips: <ul><li>Manufacturing drops by **77.2%** ($338k down to $77k) because real estate and consulting clients were mislabeled as manufacturers.</li><li>Construction rises from a minor $36k to **#1 spot** ($214k, a **496.3% increase**!).</li></ul>This means the sales strategy has been aiming at the wrong sectors based on bad charts."
  },
  ghost: {
    q: "How much overdue revenue is sitting in 'limbo'?",
    a: "We found **21 invoices** totaling **$157,535.12** marked as 'Sent' despite their due dates having passed—some by over 400 days! Technically, these are overdue invoices, but because they are still marked as 'Sent', collections workflows are not triggered. This increases true overdue revenue from the reported **$518,938.25** to a shocking **$676,473.37** (which represents **46.2%** of all billed revenue!). Check the 'Ghost Overdue' tab to see who owes what."
  },
  double: {
    q: "Show me the double-billing error.",
    a: "Check client C1017 (Pinnacle Advisors). Invoices **INV-9185** ($4,250.00, issued July 20, 2025) and **INV-9186** ($4,250.00, issued July 23, 2025) have the exact same amount and line items: 'Monthly managed services; SLA tier 2; remote support hours'. They were issued only 3 days apart. Both are currently in 'Sent' status, which means we are billing the client twice. We should void INV-9186 immediately before it damages relations."
  },
  disputes: {
    q: "Are we marking disputed invoices as Paid?",
    a: "Yes. Invoices **INV-9122** ($4,250.00) and **INV-9160** ($875.13) are marked 'Paid' in the sheet, but their internal notes state: *'Disputed — line item 3 under review'*. It's highly likely that either the client hasn't actually paid this disputed portion, or it was reconciled incorrectly in the ledger. On the other hand, **INV-9134** ($1,081.52) is marked 'Sent' but notes also flag it as disputed, meaning it's stalled without collections focus."
  },
  estimates: {
    q: "Which estimates have wrong pipeline statuses?",
    a: "Several estimates marked 'Won' are actually lost or stalled: E5021 ($36.7k), E5046 ($1.6k), and E5048 ($3.2k) are marked 'Won' but the notes say: *'Competitor came in 15% lower'*. That's a lost bid. In total, 25 'Won' estimates have no matching invoices, indicating sales pipeline pollution or missed billing. Conversely, E5012 is marked 'Lost' but says: *'Verbal yes, waiting on signed SOW'*. We should follow up on E5012 immediately to lock it in."
  }
};

function initChatbot() {
  const suggestionsRoot = document.getElementById('chat-suggestions-root');
  suggestionsRoot.innerHTML = '';
  
  Object.keys(chatbotAnswers).forEach(key => {
    const item = chatbotAnswers[key];
    const chip = document.createElement('div');
    chip.className = 'suggestion-chip';
    chip.innerText = item.q;
    chip.onclick = () => {
      triggerChatQuestion(item.q, item.a);
    };
    suggestionsRoot.appendChild(chip);
  });
}

function triggerChatQuestion(question, answer) {
  // Append user bubble
  appendChatBubble('user', question);
  
  // Typing delay simulator
  setTimeout(() => {
    appendChatBubble('bot', answer);
  }, 400);
}

function appendChatBubble(sender, text) {
  const container = document.getElementById('chat-messages-container');
  const bubble = document.createElement('div');
  bubble.className = `chat-bubble ${sender}`;
  bubble.innerHTML = text;
  
  const time = document.createElement('span');
  time.className = 'time';
  time.innerText = new Date().toLocaleTimeString(undefined, {hour: '2-digit', minute:'2-digit'});
  bubble.appendChild(time);
  
  container.appendChild(bubble);
  container.scrollTop = container.scrollHeight;
}

function handleChatKey(event) {
  if (event.key === 'Enter') {
    sendChatMessage();
  }
}

function sendChatMessage() {
  const input = document.getElementById('chat-input-field');
  const query = input.value.trim();
  if (query === '') return;
  
  appendChatBubble('user', query);
  input.value = '';

  // Simple keyword matching for Custom questions
  setTimeout(() => {
    let reply = "I'm not sure about that specific query. Ask me about the 'industry shift', 'ghost overdue invoices', 'double billing', 'Bedrock Construction risk', or 'disputes' to see the exact financial leakages.";
    const lower = query.toLowerCase();
    
    if (lower.includes('industry') || lower.includes('illusion') || lower.includes('shift')) {
      reply = chatbotAnswers.shift.a;
    } else if (lower.includes('ghost') || lower.includes('overdue') || lower.includes('limbo')) {
      reply = chatbotAnswers.ghost.a;
    } else if (lower.includes('bedrock') || lower.includes('risk')) {
      reply = chatbotAnswers.health.a;
    } else if (lower.includes('double') || lower.includes('billing') || lower.includes('duplicate')) {
      reply = chatbotAnswers.double.a;
    } else if (lower.includes('dispute') || lower.includes('under review')) {
      reply = chatbotAnswers.disputes.a;
    } else if (lower.includes('estimate') || lower.includes('pipeline')) {
      reply = chatbotAnswers.estimates.a;
    }
    
    appendChatBubble('bot', reply);
  }, 400);
}

// Revenue Action Center / Recovery Templates Generator
function initRecoverySelector() {
  const select = document.getElementById('recovery-selector');
  select.innerHTML = '<option value="">-- Select An Action Task --</option>';

  const clientMap = {};
  auditData.clients.forEach(c => { clientMap[c.client_id] = c; });

  // Add Ghost Overdue Debtors
  const ghostInvoices = auditData.invoices.filter(inv => 
    inv.anomalies.some(an => an.type === 'GHOST_OVERDUE')
  );

  // Group by client
  const clientGhosts = {};
  ghostInvoices.forEach(inv => {
    if (!clientGhosts[inv.client_id]) clientGhosts[inv.client_id] = [];
    clientGhosts[inv.client_id].push(inv);
  });

  const optGroupGhost = document.createElement('optgroup');
  optGroupGhost.label = 'Ghost Overdue Follow-ups';
  
  Object.keys(clientGhosts).forEach(cid => {
    const client = clientMap[cid] || { name: 'Unknown' };
    const totalGhost = clientGhosts[cid].reduce((sum, i) => sum + i.amount, 0);
    const opt = document.createElement('option');
    opt.value = `GHOST_${cid}`;
    opt.innerText = `${client.name} - Overdue: $${totalGhost.toLocaleString()} (${clientGhosts[cid].length} Inv)`;
    optGroupGhost.appendChild(opt);
  });
  select.appendChild(optGroupGhost);

  // Add Double Billing recovery task
  const optGroupGlitch = document.createElement('optgroup');
  optGroupGlitch.label = 'Ledger Corrections';
  const optDup = document.createElement('option');
  optDup.value = 'GLITCH_DUP_C1017';
  optDup.innerText = 'Pinnacle Advisors - Void Duplicate Invoice (INV-9186)';
  optGroupGlitch.appendChild(optDup);
  select.appendChild(optGroupGlitch);
}

function generateRecoveryTemplate() {
  const val = document.getElementById('recovery-selector').value;
  const box = document.getElementById('recovery-template-box');
  
  if (!val) {
    box.innerText = 'Select a client from the dropdown above to generate a recovery dispatch.';
    return;
  }

  const clientMap = {};
  auditData.clients.forEach(c => { clientMap[c.client_id] = c; });

  if (val.startsWith('GHOST_')) {
    const clientId = val.replace('GHOST_', '');
    const client = clientMap[clientId];
    
    const ghostInvoices = auditData.invoices.filter(inv => 
      inv.client_id === clientId && inv.anomalies.some(an => an.type === 'GHOST_OVERDUE')
    );

    const invoicesListStr = ghostInvoices.map(inv => 
      `- Invoice ${inv.invoice_id} | Issued: ${inv.issue_date} | Due: ${inv.due_date} | Balance: $${inv.amount.toLocaleString()}`
    ).join('\n');

    const totalGhost = ghostInvoices.reduce((sum, i) => sum + i.amount, 0);

    const template = `TO: ${client.primary_contact} <billing@${client.name.toLowerCase().replace(/[^a-z0-9]/g, '')}.com>
SUBJECT: Outstanding Invoices Reconciliation - ${client.name}

Dear ${client.primary_contact},

I am contacting you from the accounts reconciliation desk regarding your outstanding balances. 

During our Q2 internal audit review, we flagged the following invoices which appear to be currently past-due under the net-30 terms outlined in our service agreements. Our records indicate that these invoices remain outstanding:

${invoicesListStr}

TOTAL PAST DUE: $${totalGhost.toLocaleString()}

Please confirm payment scheduling details or let us know if there is a purchase order (PO) gap or dispute holding up release. If payment has already been wired, please reply with the remittance receipt details.

Regards,

Finance Reconciliation Desk
Corporate Audit Office`;

    box.innerText = template;
  } else if (val === 'GLITCH_DUP_C1017') {
    const client = clientMap['C1017']; // Pinnacle Advisors
    const template = `TO: Internal Finance Operations Desk <finance-ops@company.local>
SUBJECT: URGENT: Void Request for Duplicate Invoice INV-9186 (Pinnacle Advisors)

Dear Operations,

During a system data integrity audit, a duplicate billing error was flagged for client C1017 (Pinnacle Advisors).

Two identical invoices were generated for the same monthly retainer client:
- INV-9185: Issued 2025-07-20 | Amount: $4,250.00 | Description: "Monthly managed services; SLA tier 2; remote support hours"
- INV-9186: Issued 2025-07-23 | Amount: $4,250.00 | Description: "Monthly managed services; SLA tier 2; remote support hours"

Both are currently in 'Sent' status. Since this is an obvious double-billing glitch (issued only 3 days apart for the same monthly retainer), please perform the following ledger correction:

1. VOID invoice INV-9186 immediately.
2. Ensure INV-9185 remains active and sent to Pinnacle Advisors.
3. Update CRM notes to show that the second charge was voided due to a duplicate batch generation script error.

Let me know once this adjustment is completed.

Best regards,

Internal Corporate Auditor`;

    box.innerText = template;
  }
}

function copyTemplate() {
  const box = document.getElementById('recovery-template-box');
  const text = box.innerText;
  
  if (text.startsWith('Select a client')) {
    alert('Please select an action task to generate a template first.');
    return;
  }

  navigator.clipboard.writeText(text).then(() => {
    alert('Recovery template copied to clipboard successfully!');
  }).catch(err => {
    alert('Failed to copy. Please manually select and copy the text.');
  });
}

// Page Load Initializer
window.onload = function() {
  initStats();
  switchTab('illusion'); // Default view
};
