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

const TARGETS = [
  { name: 'Compliance & Approvals', path: '/approvals' },
  { name: 'Platform Analytics', path: '/analytics' },
  { name: 'Reports & Exports', path: '/analytics?tab=scheduled' },
  { name: 'Support & Helpdesk', path: '/support' },
  { name: 'Agent Ticket Queue', path: '/support/workspace' },
  { name: 'Support SLA Analytics', path: '/support/dashboard' },
  { name: 'User & Role Governance', path: '/admin/users' },
  { name: 'Communications & Templates', path: '/admin/communications' },
  { name: 'Immutable Audit Trail', path: '/admin/audit' },
  { name: 'Security Monitoring', path: '/admin/security' },
  { name: 'System Config & Rules', path: '/admin/settings' },
  { name: 'Integrations & APIs', path: '/admin/integrations' },
  { name: 'Background Jobs & Cron', path: '/admin/jobs' },
  { name: 'Backups & Disaster Recovery', path: '/admin/backups' }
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

  for (const t of TARGETS) {
    const res = await request({
      hostname: 'localhost',
      port: 3000,
      path: t.path,
      method: 'GET',
      headers: {
        'Cookie': cookie,
        'Accept': 'text/html'
      }
    });

    console.log(`\n================================================================`);
    console.log(`TARGET: ${t.name} (${t.path}) -> Status: ${res.statusCode}`);
    
    // Extract title
    const titleMatch = res.body.match(/<title>(.*?)<\/title>/i);
    console.log(`Title: ${titleMatch ? titleMatch[1] : 'NONE'}`);

    // Extract H1 / H2
    const h1Match = res.body.match(/<h1[^>]*>(.*?)<\/h1>/i);
    const h2Matches = [...res.body.matchAll(/<h2[^>]*>(.*?)<\/h2>/gi)].map(m => m[1].replace(/<[^>]+>/g, '').trim());
    console.log(`H1: ${h1Match ? h1Match[1].replace(/<[^>]+>/g, '').trim() : 'NONE'}`);
    console.log(`H2s: ${h2Matches.slice(0, 5).join(' | ')}`);

    // Check for "No records" or empty state text
    const emptyMatches = res.body.match(/(No [a-z0-9\s_-]+ (found|recorded|configured|available|yet)|0 records|undefined)/gi);
    if (emptyMatches) {
      console.log(`Empty/Warning indicators: ${[...new Set(emptyMatches)].slice(0, 5).join(', ')}`);
    }

    // Check tables
    const tableCount = (res.body.match(/<table/gi) || []).length;
    const trCount = (res.body.match(/<tr/gi) || []).length;
    console.log(`Tables: ${tableCount}, Table Rows: ${trCount}`);

    // Check tabs
    const tabMatches = [...res.body.matchAll(/class="[^"]*tab[^"]*"[^>]*>(.*?)<\//gi)].map(m => m[1].replace(/<[^>]+>/g, '').trim()).filter(Boolean);
    if (tabMatches.length > 0) {
      console.log(`Tabs found: ${tabMatches.slice(0, 8).join(' | ')}`);
    }
  }
}

main().catch(console.error);
