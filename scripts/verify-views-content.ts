import http from 'http';

function request(options: any, data?: string): Promise<{ statusCode: number, headers: any, body: string }> {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', chunk => body += chunk);
      res.on('end', () => resolve({ statusCode: res.statusCode || 0, headers: res.headers, body }));
    });
    req.on('error', reject);
    if (data) req.write(data);
    req.end();
  });
}

const SIDEBAR_FEATURES = [
  // Supply Chain, Storage & Trade
  { name: 'Commodity Marketplace', path: '/marketplace' },
  { name: 'Vendor & Supplier Hub', path: '/vendors' },
  { name: 'Buyer & Off-Taker Hub', path: '/buyers' },
  { name: 'Warehouses & Silos', path: '/warehouse' },
  { name: 'Physical Inventory', path: '/inventory' },
  { name: 'Quality & Grading', path: '/quality' },
  { name: 'Logistics & Haulage', path: '/logistics' },
  { name: 'Orders & Fulfillment', path: '/orders' },

  // Financial & Compliance
  { name: 'Finance & Treasury Panel', path: '/finance' },
  { name: 'Settlement & Reconciliation', path: '/settlements' },
  { name: 'Payments & Escrow', path: '/payments' },
  { name: 'Capital & Grants', path: '/financing' },
  { name: 'Financing Dossier (FRI)', path: '/financing/readiness' },
  { name: 'Compliance & Approvals', path: '/approvals' },

  // Intelligence & Analytics
  { name: 'Platform Analytics', path: '/analytics' },
  { name: 'Reports & Exports', path: '/analytics?tab=scheduled' },

  // Customer Care & Support
  { name: 'Support & Helpdesk', path: '/support' },
  { name: 'Agent Ticket Queue', path: '/support/workspace' },
  { name: 'Support SLA Analytics', path: '/support/dashboard' },

  // Platform Administration
  { name: 'User & Role Governance', path: '/admin/users' },
  { name: 'Communications & Templates', path: '/admin/communications' },
  { name: 'Immutable Audit Trail', path: '/admin/audit' },
  { name: 'Security Monitoring', path: '/admin/security' },
  { name: 'System Config & Rules', path: '/admin/settings' },
  { name: 'Integrations & APIs', path: '/admin/integrations' },
  { name: 'Background Jobs & Cron', path: '/admin/jobs' },
  { name: 'Backups & Disaster Recovery', path: '/admin/backups' },

  // Core & Field
  { name: 'Role Dashboard', path: '/dashboard' },
  { name: 'Global Search', path: '/search' },
  { name: 'Notifications', path: '/notifications' },
  { name: 'Digital Wallet', path: '/wallet' },
  { name: 'Verified Enterprise Profile & KYC', path: '/profile' },
  { name: 'Farms & Polygons', path: '/farms' },
  { name: 'Crop Cycles & Yields', path: '/production' },
  { name: 'Field Visits & Tasks', path: '/field-operations' }
];

async function main() {
  const loginBody = JSON.stringify({ email: 'admin@madox.com', password: 'AdminPassword2026!' });
  const loginRes = await request({
    hostname: 'localhost',
    port: 3000,
    path: '/api/v1/auth/login',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Content-Length': Buffer.byteLength(loginBody)
    }
  }, loginBody);

  const cookie = (loginRes.headers['set-cookie'] || []).map((c: string) => c.split(';')[0]).join('; ');
  console.log('Admin session established. Status:', loginRes.statusCode);

  let passed = 0;
  let failed = 0;

  for (const feat of SIDEBAR_FEATURES) {
    const res = await request({
      hostname: 'localhost',
      port: 3000,
      path: feat.path,
      method: 'GET',
      headers: {
        'Cookie': cookie,
        'Accept': 'text/html'
      }
    });

    const titleMatch = res.body.match(/<title>(.*?)<\/title>/i);
    const title = titleMatch ? titleMatch[1] : 'NO TITLE';
    const hasUndefined = title.includes('undefined');
    const is200 = res.statusCode === 200;
    const bodySize = res.body.length;

    // Check sidebar does NOT contain "Agricultural Passport"
    const sidebarMatch = res.body.match(/<aside class="mx-sidebar"[\s\S]*?<\/aside>/i);
    const sidebarHasPassport = sidebarMatch ? sidebarMatch[0].includes('Agricultural Passport') : false;

    const ok = is200 && !hasUndefined && !sidebarHasPassport && bodySize > 15000;

    if (ok) {
      passed++;
      console.log(`[PASS] ${feat.name.padEnd(32)} -> ${res.statusCode} | Title: "${title.split('|')[0].trim()}" (${bodySize} B)`);
    } else {
      failed++;
      console.error(`[FAIL] ${feat.name.padEnd(32)} -> ${res.statusCode} | Title: "${title}" | SidebarPassport: ${sidebarHasPassport} | Size: ${bodySize} B`);
    }
  }

  console.log(`\n========================================`);
  console.log(`Total Verified Features: ${passed}/${SIDEBAR_FEATURES.length} (Failed: ${failed})`);
  console.log(`========================================`);
}

main().catch(console.error);
