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

async function main() {
  const loginBody = JSON.stringify({ email: 'admin@madox.com', password: 'AdminPassword2026!' });
  const loginRes = await request({
    hostname: 'localhost',
    port: 3000,
    path: '/api/v1/auth/login',
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(loginBody) }
  }, loginBody);
  const cookie = (loginRes.headers['set-cookie'] || []).map((c: string) => c.split(';')[0]).join('; ');

  for (const path of ['/approvals', '/admin/communications', '/admin/settings', '/admin/integrations', '/admin/jobs', '/analytics']) {
    const res = await request({
      hostname: 'localhost',
      port: 3000,
      path: path,
      method: 'GET',
      headers: { 'Cookie': cookie, 'Accept': 'text/html' }
    });

    const lines = res.body.split('\n');
    lines.forEach((line, idx) => {
      if (line.includes('undefined')) {
        // filter out javascript keywords like typeof x !== 'undefined'
        if (!line.includes('typeof') && !line.includes('!== undefined') && !line.includes('=== undefined')) {
          console.log(`[${path}:${idx + 1}] ${line.trim().slice(0, 160)}`);
        }
      }
    });
  }
}
main().catch(console.error);
