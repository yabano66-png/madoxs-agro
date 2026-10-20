import http from 'http';

const URLS = [
  // Core
  '/dashboard',
  '/search',
  '/notifications',
  '/profile',
  '/wallet',

  // Organizations & Programmes
  '/organizations',
  '/projects',
  '/participants',
  '/field-officers',

  // Production & Field
  '/farms',
  '/production',
  '/field-operations',
  '/commodities',
  '/procurement',

  // Supply Chain, Storage & Trade
  '/marketplace',
  '/vendors',
  '/buyers',
  '/warehouse',
  '/inventory',
  '/quality',
  '/logistics',
  '/orders',

  // Financial & Compliance
  '/finance',
  '/settlements',
  '/payments',
  '/financing',
  '/financing/readiness',
  '/approvals',

  // Intelligence & Analytics
  '/analytics',
  '/analytics?tab=scheduled',

  // Customer Care & Support
  '/support',
  '/support/workspace',
  '/support/dashboard',

  // Platform Administration
  '/admin/users',
  '/admin/communications',
  '/admin/audit',
  '/admin/security',
  '/admin/settings',
  '/admin/integrations',
  '/admin/jobs',
  '/admin/backups'
];

function request(options, data) {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', chunk => body += chunk);
      res.on('end', () => resolve({ statusCode: res.statusCode, headers: res.headers, body }));
    });
    req.on('error', reject);
    if (data) req.write(data);
    req.end();
  });
}

async function main() {
  console.log('Logging in as admin@madox.com...');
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

  const cookie = (loginRes.headers['set-cookie'] || []).map(c => c.split(';')[0]).join('; ');
  console.log('Login result:', loginRes.statusCode, 'Cookie obtained:', !!cookie);

  console.log('\n--- CHECKING ALL SIDEBAR / NAVIGATION ROUTES ---\n');
  for (const path of URLS) {
    const res = await request({
      hostname: 'localhost',
      port: 3000,
      path: path,
      method: 'GET',
      headers: {
        'Cookie': cookie,
        'Accept': 'text/html,application/xhtml+xml,application/xml'
      }
    });

    const isHtml = (res.headers['content-type'] || '').includes('text/html');
    const titleMatch = res.body.match(/<title>(.*?)<\/title>/i);
    const title = titleMatch ? titleMatch[1] : (res.statusCode === 302 ? `REDIRECT -> ${res.headers['location']}` : 'NO TITLE');
    const bodyLen = res.body.length;

    console.log(`${res.statusCode} | ${path.padEnd(28)} | ${title} (${bodyLen} bytes)`);
  }
}

main().catch(console.error);
