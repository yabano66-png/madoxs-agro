import http from 'http';

interface RequestOptions {
  hostname: string;
  port: number;
  path: string;
  method?: string;
  headers?: Record<string, string>;
}

function request(opts: RequestOptions, postData?: string): Promise<{ statusCode: number; headers: http.IncomingHttpHeaders; body: string }> {
  return new Promise((resolve, reject) => {
    const req = http.request(opts, (res) => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => resolve({ statusCode: res.statusCode || 0, headers: res.headers, body: data }));
    });
    req.on('error', reject);
    if (postData) req.write(postData);
    req.end();
  });
}

async function deepAudit() {
  const loginBody = JSON.stringify({ email: 'admin@madox.com', password: 'AdminPassword2026!' });
  const loginRes = await request({
    hostname: 'localhost',
    port: 3000,
    path: '/api/v1/auth/login',
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(loginBody).toString() }
  }, loginBody);

  const cookie = (loginRes.headers['set-cookie'] || []).map((c: string) => c.split(';')[0]).join('; ');

  const auditUrls = [
    { name: 'Compliance & Approvals', url: '/approvals' },
    { name: 'Platform Analytics', url: '/analytics' },
    { name: 'Reports & Exports', url: '/analytics?tab=scheduled' },
    { name: 'Support & Helpdesk', url: '/support' },
    { name: 'Agent Ticket Queue', url: '/support/workspace' },
    { name: 'Support SLA Analytics', url: '/support/dashboard' },
    { name: 'User & Role Governance', url: '/admin/users' },
    { name: 'Communications & Templates', url: '/admin/communications' },
    { name: 'Immutable Audit Trail', url: '/admin/audit' },
    { name: 'Security Monitoring', url: '/admin/security' },
    { name: 'System Config & Rules', url: '/admin/settings' },
    { name: 'Integrations & APIs', url: '/admin/integrations' },
    { name: 'Background Jobs & Cron', url: '/admin/jobs' },
    { name: 'Backups & Disaster Recovery', url: '/admin/backups' }
  ];

  console.log('---------------------------------------------------------------------------------------------------------');
  console.log('Feature Name'.padEnd(30) + 'Status'.padEnd(8) + 'Cards'.padEnd(8) + 'Tables'.padEnd(8) + 'Rows'.padEnd(8) + 'Badges'.padEnd(8) + 'Notes');
  console.log('---------------------------------------------------------------------------------------------------------');

  for (const item of auditUrls) {
    const res = await request({
      hostname: 'localhost',
      port: 3000,
      path: item.url,
      method: 'GET',
      headers: { Cookie: cookie, Accept: 'text/html' }
    });

    const body = res.body;
    const cards = (body.match(/class=["'][^"']*mx-card[^"']*["']/gi) || []).length;
    const tables = (body.match(/<tbody[\s\S]*?<\/tbody>/gi) || []).length;
    const rows = (body.match(/<tr/gi) || []).length;
    const badges = (body.match(/class=["'][^"']*mx-badge[^"']*["']/gi) || []).length;

    const notes: string[] = [];
    if (body.includes('403 Forbidden') || body.includes('Access Denied')) notes.push('ACCESS_DENIED');
    if (body.includes('500 Internal')) notes.push('SERVER_ERROR');
    if (rows <= 1 && tables > 0) notes.push('POSSIBLY_EMPTY_TABLE');
    if (body.includes('undefined')) notes.push('CONTAINS_UNDEFINED');

    console.log(
      item.name.padEnd(30) +
      res.statusCode.toString().padEnd(8) +
      cards.toString().padEnd(8) +
      tables.toString().padEnd(8) +
      rows.toString().padEnd(8) +
      badges.toString().padEnd(8) +
      (notes.length > 0 ? notes.join(', ') : 'OK - POPULATED')
    );
  }
}

deepAudit().catch(console.error);
