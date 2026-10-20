import http from 'http';

function request(opts: any, postData?: string): Promise<{ statusCode: number; headers: http.IncomingHttpHeaders; body: string }> {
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

async function checkButtons() {
  const loginBody = JSON.stringify({ email: 'admin@madox.com', password: 'AdminPassword2026!' });
  const loginRes = await request({
    hostname: 'localhost',
    port: 3000,
    path: '/api/v1/auth/login',
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(loginBody).toString() }
  }, loginBody);

  const cookie = (loginRes.headers['set-cookie'] || []).map((c: string) => c.split(';')[0]).join('; ');

  // 1. Marketplace
  const mpRes = await request({
    hostname: 'localhost',
    port: 3000,
    path: '/marketplace',
    headers: { Cookie: cookie, Accept: 'text/html' }
  });

  console.log('=== MARKETPLACE VERIFICATION ===');
  const mpBody = mpRes.body;
  const mpHeaderIdx = mpBody.indexOf('My Orders');
  if (mpHeaderIdx !== -1) {
    const slice = mpBody.substring(mpHeaderIdx - 150, mpHeaderIdx + 450);
    console.log('MARKETPLACE HEADER SNIPPET:\n' + slice);
  }
  console.log('Contains shopping-cart SVG:', mpBody.includes('shopping-cart') || mpBody.includes('circle cx="9" cy="21"'));
  console.log('Contains shopping-bag SVG:', mpBody.includes('shopping-bag') || mpBody.includes('path d="M6 2 3 6v14'));
  console.log('Contains cart-count-badge:', mpBody.includes('id="cart-count-badge"'));

  // 2. Buyer Dashboard
  const buyerRes = await request({
    hostname: 'localhost',
    port: 3000,
    path: '/buyer',
    headers: { Cookie: cookie, Accept: 'text/html' }
  });
  console.log('\n=== BUYER DASHBOARD VERIFICATION ===');
  const buyerBody = buyerRes.body;
  console.log('Status:', buyerRes.statusCode);
  console.log('Contains All My Orders:', buyerBody.includes('All My Orders'));
  console.log('Contains shopping-bag SVG:', buyerBody.includes('M6 2 3 6v14'));
  console.log('Contains Browse Full Marketplace with search SVG:', buyerBody.includes('Browse Full Marketplace') && buyerBody.includes('circle cx="11" cy="11"'));

  // 3. Vendor Dashboard
  const vendorRes = await request({
    hostname: 'localhost',
    port: 3000,
    path: '/vendor',
    headers: { Cookie: cookie, Accept: 'text/html' }
  });
  console.log('\n=== VENDOR DASHBOARD VERIFICATION ===');
  const vendorBody = vendorRes.body;
  console.log('Status:', vendorRes.statusCode);
  console.log('Contains Wallet & Withdrawals with credit-card SVG:', vendorBody.includes('Wallet & Withdrawals') && vendorBody.includes('rect width="20" height="14"'));
  console.log('Contains New Commodity Listing with plus SVG:', vendorBody.includes('New Commodity Listing') && vendorBody.includes('line x1="12" x2="12" y1="5" y2="19"'));

  // 4. Warehouse Dashboard
  const whRes = await request({
    hostname: 'localhost',
    port: 3000,
    path: '/warehouses',
    headers: { Cookie: cookie, Accept: 'text/html' }
  });
  console.log('\n=== WAREHOUSE DASHBOARD VERIFICATION ===');
  const whBody = whRes.body;
  console.log('Status:', whRes.statusCode);
  console.log('Contains Receive Goods with plus SVG:', whBody.includes('Receive Goods') && whBody.includes('line x1="12" x2="12" y1="5" y2="19"'));
  console.log('Contains Transfers with truck SVG:', whBody.includes('Inter-Warehouse Transfers') && whBody.includes('circle cx="17" cy="18.5"'));

  // 5. CSS Theme Check
  const cssRes = await request({
    hostname: 'localhost',
    port: 3000,
    path: '/assets/theme.css',
    headers: { Cookie: cookie }
  });
  console.log('\n=== CSS THEME VERIFICATION ===');
  const css = cssRes.body;
  console.log('Status:', cssRes.statusCode, 'Length:', css.length);
  console.log('CSS includes .mx-btn-primary:', css.includes('.mx-btn-primary'));
  console.log('CSS includes .mx-btn--primary:', css.includes('.mx-btn--primary'));
  console.log('CSS includes .mx-btn-secondary:', css.includes('.mx-btn-secondary'));
  console.log('CSS includes .mx-btn--secondary:', css.includes('.mx-btn--secondary'));
  console.log('CSS includes a.mx-btn color reset:', css.includes('a.mx-btn'));
}

checkButtons().catch(console.error);

