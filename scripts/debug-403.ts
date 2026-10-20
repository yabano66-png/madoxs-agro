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
    headers: {
      'Content-Type': 'application/json',
      'Content-Length': Buffer.byteLength(loginBody)
    }
  }, loginBody);

  const cookie = (loginRes.headers['set-cookie'] || []).map((c: string) => c.split(';')[0]).join('; ');
  console.log('Login result:', loginRes.statusCode, 'Cookie obtained:', !!cookie);

  for (const path of ['/farms', '/production', '/field-operations', '/admin/backups']) {
    const res = await request({
      hostname: 'localhost',
      port: 3000,
      path: path,
      method: 'GET',
      headers: {
        'Cookie': cookie,
        'Accept': 'text/html'
      }
    });

    console.log(`\n=== PATH: ${path} === (Status: ${res.statusCode})`);
    console.log(res.body.slice(0, 500));
  }
}

main().catch(console.error);
