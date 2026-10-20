const http = require('http');
const fs = require('fs');
const path = require('path');

const pages = [
  { path: '/finance', name: 'Finance & Treasury Panel' },
  { path: '/settlements', name: 'Settlement & Reconciliation' },
  { path: '/payments', name: 'Payments & Escrow' },
  { path: '/financing', name: 'Capital & Grants' },
  { path: '/financing/readiness', name: 'Financing Dossier (FRI)' },
  { path: '/approvals', name: 'Compliance & Approvals' },
  { path: '/analytics', name: 'Platform Analytics' },
  { path: '/support', name: 'Support & Helpdesk' },
  { path: '/support/workspace', name: 'Agent Ticket Queue' },
  { path: '/support/dashboard', name: 'Support SLA Analytics' },
  { path: '/admin/users', name: 'User & Role Governance' },
  { path: '/admin/communications', name: 'Communications & Templates' },
  { path: '/admin/audit', name: 'Immutable Audit Trail' },
  { path: '/admin/security', name: 'Security Monitoring' },
  { path: '/admin/settings', name: 'System Config & Rules' },
  { path: '/admin/integrations', name: 'Integrations & APIs' },
  { path: '/admin/jobs', name: 'Background Jobs & Cron' },
  { path: '/admin/backups', name: 'Backups & Disaster Recovery' }
];

function request(options, postData) {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', (chunk) => body += chunk);
      res.on('end', () => {
        resolve({
          statusCode: res.statusCode,
          headers: res.headers,
          body
        });
      });
    });
    req.on('error', reject);
    if (postData) {
      req.write(postData);
    }
    req.end();
  });
}

async function run() {
  console.log('=== Step 1: Authenticating as Admin ===');
  const loginData = JSON.stringify({
    email: 'admin@madox.com',
    password: 'AdminPassword2026!'
  });

  const loginRes = await request({
    hostname: 'localhost',
    port: 3000,
    path: '/api/v1/auth/login',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Content-Length': Buffer.byteLength(loginData)
    }
  }, loginData);

  console.log('Login status:', loginRes.statusCode);
  const setCookie = loginRes.headers['set-cookie'];
  let cookieHeader = '';
  if (setCookie) {
    cookieHeader = Array.isArray(setCookie) ? setCookie.map(c => c.split(';')[0]).join('; ') : setCookie.split(';')[0];
    console.log('Cookie obtained:', cookieHeader);
    // Write cookies3.txt in Netscape format or simple format
    fs.writeFileSync(path.join(__dirname, 'cookies3.txt'), cookieHeader);
  } else {
    console.log('No set-cookie returned in login! Response:', loginRes.body);
    // Let's parse JSON body if token is there
    try {
      const data = JSON.parse(loginRes.body);
      if (data.sessionToken) {
        cookieHeader = `matip_session=${data.sessionToken}`;
      } else if (data.token) {
        cookieHeader = `matip_token=${data.token}; matip_session=${data.token}`;
      }
      console.log('Constructed cookie from body:', cookieHeader);
      fs.writeFileSync(path.join(__dirname, 'cookies3.txt'), cookieHeader);
    } catch (e) {
      console.error('Failed to parse login response JSON');
    }
  }

  const results = [];
  const stubPatterns = /coming soon|placeholder|under construction|lorem ipsum|TODO|stub|Not Found|Page Not Found/gi;
  const uiPatterns = /<h[1-6]|<table|<form|class=["'][^"']*(?:mx-card|mx-metric|card|metric)[^"']*["']/gi;

  console.log('\n=== Step 2: Testing Pages ===');
  for (const page of pages) {
    try {
      const res = await request({
        hostname: 'localhost',
        port: 3000,
        path: page.path,
        method: 'GET',
        headers: {
          'Cookie': cookieHeader
        }
      });

      const body = res.body;
      const size = Buffer.byteLength(body, 'utf8');
      
      // Check stub patterns
      const stubMatches = body.match(stubPatterns) || [];
      // Filter out false positives if any (e.g. "Not Found" in comments or legitimate text)
      
      // Check UI elements
      const uiMatches = body.match(uiPatterns) || [];

      // Write to test_page3.txt for inspection
      fs.writeFileSync(path.join(__dirname, 'test_page3.txt'), body);

      // Save page-specific html file for debugging if needed
      const safeName = page.path.replace(/\//g, '_');
      fs.writeFileSync(path.join(__dirname, `page${safeName}.html`), body);

      // Extract title and key elements
      const titleMatch = body.match(/<title>([^<]*)<\/title>/i);
      const h1Matches = Array.from(body.matchAll(/<h1[^>]*>([^<]*)<\/h1>/gi)).map(m => m[1].trim());
      const h2Matches = Array.from(body.matchAll(/<h2[^>]*>([^<]*)<\/h2>/gi)).map(m => m[1].trim());
      const hasTables = /<table/i.test(body);
      const tableCount = (body.match(/<table/gi) || []).length;
      const formCount = (body.match(/<form/gi) || []).length;
      const cardCount = (body.match(/class=["'][^"']*card[^"']*["']/gi) || []).length;
      const metricCount = (body.match(/class=["'][^"']*metric[^"']*["']/gi) || []).length;
      const is404 = res.statusCode === 404 || /404|Page Not Found/i.test(titleMatch ? titleMatch[1] : '');

      const isStub = is404 || body.length < 500 || /coming soon|under construction/i.test(body);

      const result = {
        name: page.name,
        path: page.path,
        statusCode: res.statusCode,
        size,
        title: titleMatch ? titleMatch[1] : 'N/A',
        h1: h1Matches.join(' | '),
        h2: h2Matches.slice(0, 5).join(' | '),
        tableCount,
        formCount,
        cardCount,
        metricCount,
        stubMatches: [...new Set(stubMatches)],
        isStub,
        realContent: !isStub && res.statusCode === 200
      };

      results.push(result);
      console.log(`[${res.statusCode}] ${page.path} - ${size} bytes - ${result.realContent ? 'REAL' : 'STUB/ISSUE'}`);
      if (stubMatches.length > 0) {
        console.log(`   Stub matches:`, [...new Set(stubMatches)]);
      }
    } catch (err) {
      console.error(`Error requesting ${page.path}:`, err.message);
      results.push({
        name: page.name,
        path: page.path,
        statusCode: 0,
        size: 0,
        error: err.message,
        isStub: true,
        realContent: false
      });
    }
  }

  fs.writeFileSync(path.join(__dirname, 'audit_results.json'), JSON.stringify(results, null, 2));
  console.log('\nAudit complete! Results saved to audit_results.json');
}

run().catch(console.error);
