import test, { describe, it, before, after } from 'node:test';
import assert from 'node:assert';
import http from 'node:http';
import { MatipRepository } from '../src/database/in-memory-store.ts';
import { createServer } from '../src/api/routes.ts';
import { renderLoginPage, renderRegisterPage } from '../src/ui/views/auth-views.ts';
import { renderAdminSlideshowPage } from '../src/ui/views/admin-views.ts';

describe('Madox Agriculture - Auth Slideshow & Super Admin Manager', () => {
  let server: http.Server;
  let baseUrl: string;
  const repo = new MatipRepository();
  const adminToken = 'tok_test_admin_slideshow';
  const adminUserId = 'usr_test_admin_slideshow';
  const adminPartyId = 'pty_test_admin_slideshow';

  before(async () => {
    // Seed admin party and session
    repo.saveParty({
      partyId: adminPartyId,
      partyType: 'ORGANIZATION',
      legalName: 'Madox Super Admin Org',
      phoneNumber: '+2348000000001',
      kycTier: 'TIER_3_BIOMETRIC_LEGAL',
      roles: ['MADOX_ADMIN'],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });

    repo.saveUser({
      userId: adminUserId,
      partyId: adminPartyId,
      personId: 'per_test_admin_slideshow',
      firstName: 'Super',
      lastName: 'Admin',
      email: 'admin.slideshow@madox.com',
      passwordHash: 'hash',
      isActive: true,
      roles: ['MADOX_ADMIN'],
      createdAt: new Date().toISOString()
    } as any);

    repo.saveSession({
      token: adminToken,
      userId: adminUserId,
      partyId: adminPartyId,
      roles: ['MADOX_ADMIN'],
      createdAt: new Date().toISOString(),
      lastActivityAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 86400000).toISOString()
    });

    server = createServer(repo);
    await new Promise<void>((resolve) => {
      server.listen(0, '127.0.0.1', () => {
        const addr = server.address() as any;
        baseUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });
  });

  after(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  it('should seed 5 default agricultural pictures covering farmers, farm, seed, fertilizer, and plants', () => {
    const slides = repo.getAllSlideImages();
    assert.strictEqual(slides.length, 5);

    const categories = slides.map(s => s.category);
    assert.ok(categories.includes('farmer'), 'Should include farmer');
    assert.ok(categories.includes('farm'), 'Should include farm');
    assert.ok(categories.includes('seed'), 'Should include seed');
    assert.ok(categories.includes('fertilizer'), 'Should include fertilizer');
    assert.ok(categories.includes('plants'), 'Should include plants');

    // All default slides should be active
    const active = repo.getActiveSlideImages();
    assert.strictEqual(active.length, 5);
  });

  it('should render the slideshow on the Sign In page without removing contact details', () => {
    const html = renderLoginPage(repo.getActiveSlideImages());

    // Slideshow elements
    assert.ok(html.includes('id="authSlideshow"'), 'Should contain authSlideshow');
    assert.ok(html.includes('class="mx-slide-item active"'), 'Should contain active slide item');
    assert.ok(html.includes('Dedicated Empowered Farmers'), 'Should contain farmer slide');
    assert.ok(html.includes('Verified Farmland &amp; Land Parcels'), 'Should contain farm slide');
    assert.ok(html.includes('Certified High-Yield Seeds'), 'Should contain seed slide');
    assert.ok(html.includes('Soil Nutrition &amp; Quality Fertilizers'), 'Should contain fertilizer slide');
    assert.ok(html.includes('Healthy Crop Growth &amp; Thriving Plants'), 'Should contain plants slide');

    // Category badges
    assert.ok(html.includes('👨‍🌾 Farmers'), 'Should have farmers badge');
    assert.ok(html.includes('🚜 Farmland'), 'Should have farmland badge');
    assert.ok(html.includes('🌾 Certified Seeds'), 'Should have seeds badge');
    assert.ok(html.includes('🧪 Quality Fertilizers'), 'Should have fertilizers badge');
    assert.ok(html.includes('🌱 Thriving Plants'), 'Should have plants badge');

    // Carousel controls
    assert.ok(html.includes('class="mx-slide-nav-btn prev"'), 'Should have previous button');
    assert.ok(html.includes('class="mx-slide-nav-btn next"'), 'Should have next button');
    assert.ok(html.includes('class="mx-slide-dots"'), 'Should have dots');

    // CRITICAL: Contact details must remain intact
    assert.ok(html.includes('Madoxconsult@gmail.com'), 'Support email must be present');
    assert.ok(html.includes('+234 916 704 1994'), 'Support phone number must be present');
    assert.ok(html.includes('09167041994'), 'Support alternate phone must be present');
    assert.ok(html.includes('&copy; 2026 Madox Consulting Ltd. All Rights Reserved.'), 'Copyright must be present');
  });

  it('should render the slideshow on the Create Account (Register) page without removing contact details', () => {
    const html = renderRegisterPage(repo.getActiveSlideImages());

    // Slideshow elements
    assert.ok(html.includes('id="authSlideshow"'), 'Should contain authSlideshow on register page');
    assert.ok(html.includes('class="mx-slide-item active"'), 'Should contain active slide on register page');

    // CRITICAL: Contact details must remain intact
    assert.ok(html.includes('Madoxconsult@gmail.com'), 'Support email must be present on register page');
    assert.ok(html.includes('+234 916 704 1994'), 'Support phone number must be present on register page');
    assert.ok(html.includes('09167041994'), 'Support alternate phone must be present on register page');
    assert.ok(html.includes('&copy; 2026 Madox Consulting Ltd. All Rights Reserved.'), 'Copyright must be present on register page');
  });

  it('should render the Super Admin Slideshow Manager page with live preview, table, and modals', () => {
    const mockAdmin = { fullName: 'Super Administrator', roles: ['MADOX_ADMIN'] };
    const html = renderAdminSlideshowPage(repo.getAllSlideImages(), mockAdmin);

    assert.ok(html.includes('Auth &amp; Login Slideshow Manager'), 'Should have page heading');
    assert.ok(html.includes('id="adminLivePreview"'), 'Should have live carousel preview');
    assert.ok(html.includes('+ Add Picture'), 'Should have add picture button');
    assert.ok(html.includes('Reset to Default Pictures'), 'Should have reset button');
    assert.ok(html.includes('id="addSlideModal"'), 'Should have add slide modal');
    assert.ok(html.includes('id="editSlideModal"'), 'Should have edit slide modal');
    assert.ok(html.includes('id="resetModal"'), 'Should have reset confirmation modal');
    assert.ok(html.includes('Dedicated Empowered Farmers'), 'Should show farmer row in table');
    assert.ok(html.includes('Deactivate'), 'Should show action button');
    assert.ok(html.includes('Edit'), 'Should show edit button');
    assert.ok(html.includes('Delete'), 'Should show delete button');
  });

  it('should support adding, editing, toggling, deleting, and resetting slides via HTTP endpoints', async () => {
    // 1. GET /api/v1/auth/slideshow
    const pubRes = await fetch(`${baseUrl}/api/v1/auth/slideshow`);
    assert.strictEqual(pubRes.status, 200);
    const pubData = await pubRes.json();
    assert.strictEqual(pubData.slides.length, 5);

    // 2. GET /admin/slideshow (authenticated as Super Admin)
    const adminPageRes = await fetch(`${baseUrl}/admin/slideshow`, {
      headers: { 'Authorization': `Bearer ${adminToken}` }
    });
    assert.strictEqual(adminPageRes.status, 200);
    const adminPageHtml = await adminPageRes.text();
    assert.ok(adminPageHtml.includes('Auth &amp; Login Slideshow Manager'));

    // 3. POST /admin/slideshow/add
    const addRes = await fetch(`${baseUrl}/admin/slideshow/add`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${adminToken}`
      },
      body: JSON.stringify({
        category: 'fertilizer',
        title: 'Micro-Nutrient Foliar Spray',
        subtitle: 'Zinc and Boron enriched foliar fertilizer for legumes.',
        imageUrl: 'https://images.unsplash.com/photo-1615811361523-6bd03d7748e7',
        order: 6,
        isActive: true
      })
    });
    assert.strictEqual(addRes.status, 201);
    const addData = await addRes.json();
    assert.ok(addData.slide?.id);
    const slideId = addData.slide.id;

    // Verify rotation now has 6 slides
    const afterAdd = await (await fetch(`${baseUrl}/api/v1/auth/slideshow`)).json();
    assert.strictEqual(afterAdd.slides.length, 6);

    // 4. POST /admin/slideshow/:id/edit
    const editRes = await fetch(`${baseUrl}/admin/slideshow/${slideId}/edit`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${adminToken}`
      },
      body: JSON.stringify({
        title: 'Organic Liquid Bio-Fertilizer',
        subtitle: 'Enriched soil amendment inputs.'
      })
    });
    assert.strictEqual(editRes.status, 200);
    const editData = await editRes.json();
    assert.strictEqual(editData.slide.title, 'Organic Liquid Bio-Fertilizer');

    // 5. POST /admin/slideshow/:id/toggle (Deactivate)
    const toggleRes = await fetch(`${baseUrl}/admin/slideshow/${slideId}/toggle`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${adminToken}` }
    });
    assert.strictEqual(toggleRes.status, 200);
    const afterToggle = await (await fetch(`${baseUrl}/api/v1/auth/slideshow`)).json();
    assert.strictEqual(afterToggle.slides.length, 5); // inactive slide is hidden from auth slideshow

    // 6. POST /admin/slideshow/:id/delete
    const delRes = await fetch(`${baseUrl}/admin/slideshow/${slideId}/delete`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${adminToken}` }
    });
    assert.strictEqual(delRes.status, 200);

    // 7. POST /admin/slideshow/reset
    const resetRes = await fetch(`${baseUrl}/admin/slideshow/reset`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${adminToken}` }
    });
    assert.strictEqual(resetRes.status, 200);
    const resetData = await resetRes.json();
    assert.strictEqual(resetData.slides.length, 5);
  });
});
