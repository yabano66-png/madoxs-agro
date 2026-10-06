/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Public, Authentication, Profile & Dashboard HTML UI Templates
 * (c) Madox Consulting Ltd. All Rights Reserved.
 *
 * Implements Sections 6, 7, and 8 of the MATIP Master Specification.
 */

import type { UserProfileView, RoleDashboardData } from '../types/auth-profile-dashboard.ts';

function baseLayout(title: string, content: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title} | Madox Agricultural Platform</title>
  <style>
    :root {
      --primary: #1b4332;
      --primary-light: #2d6a4f;
      --accent: #52b788;
      --gold: #d4a373;
      --bg: #f8f9fa;
      --card-bg: #ffffff;
      --text: #212529;
      --text-muted: #6c757d;
      --border: #dee2e6;
      --success: #2e7d32;
      --warning: #ed6c02;
      --danger: #d32f2f;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; }
    body { background-color: var(--bg); color: var(--text); line-height: 1.6; }
    header { background: var(--primary); color: white; padding: 1rem 2rem; display: flex; justify-content: space-between; align-items: center; box-shadow: 0 2px 8px rgba(0,0,0,0.1); }
    .logo { font-size: 1.4rem; font-weight: 700; letter-spacing: -0.5px; display: flex; align-items: center; gap: 0.5rem; }
    .logo span { color: var(--accent); }
    nav { display: flex; gap: 1.2rem; align-items: center; }
    nav a { color: white; text-decoration: none; font-size: 0.95rem; font-weight: 500; transition: color 0.2s; }
    nav a:hover { color: var(--accent); }
    .btn { display: inline-block; padding: 0.6rem 1.2rem; border-radius: 6px; font-weight: 600; text-decoration: none; cursor: pointer; border: none; font-size: 0.95rem; transition: background 0.2s; }
    .btn-primary { background: var(--accent); color: var(--primary); }
    .btn-primary:hover { background: #74c69d; }
    .btn-outline { background: transparent; border: 1px solid white; color: white; }
    .btn-outline:hover { background: rgba(255,255,255,0.1); }
    .container { max-width: 1200px; margin: 2rem auto; padding: 0 1.5rem; }
    .card { background: var(--card-bg); border-radius: 8px; border: 1px solid var(--border); padding: 1.5rem; box-shadow: 0 2px 6px rgba(0,0,0,0.03); margin-bottom: 1.5rem; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 1.5rem; }
    .form-group { margin-bottom: 1.2rem; }
    .form-group label { display: block; margin-bottom: 0.4rem; font-weight: 600; font-size: 0.9rem; }
    .form-group input, .form-group select { width: 100%; padding: 0.65rem 0.8rem; border: 1px solid var(--border); border-radius: 6px; font-size: 0.95rem; }
    .badge { display: inline-block; padding: 0.25rem 0.6rem; border-radius: 20px; font-size: 0.8rem; font-weight: 700; }
    .badge-success { background: #e8f5e9; color: var(--success); }
    .badge-warning { background: #fff3e0; color: var(--warning); }
    .badge-danger { background: #ffebee; color: var(--danger); }
    .badge-info { background: #e3f2fd; color: #0288d1; }
    footer { text-align: center; padding: 2rem; color: var(--text-muted); font-size: 0.85rem; border-top: 1px solid var(--border); margin-top: 4rem; }
  </style>
</head>
<body>
  <header>
    <div class="logo">MADOX <span>AGRICULTURE</span></div>
    <nav>
      <a href="/">Home</a>
      <a href="/#capabilities">Capabilities</a>
      <a href="/#marketplace">Marketplace</a>
      <a href="/login">Login</a>
      <a href="/register" class="btn btn-primary">Register</a>
    </nav>
  </header>
  ${content}
  <footer>
    &copy; 2026 Madox Consulting Ltd. All Rights Reserved. Madox Agricultural Transaction & Intelligence Platform (MATIP).
  </footer>
</body>
</html>`;
}

// ==========================================
// 6.1 LANDING / PUBLIC HOME PAGE
// ==========================================
export function renderHomePage(): string {
  const content = `
  <section style="background: linear-gradient(135deg, var(--primary) 0%, #081c15 100%); color: white; padding: 4.5rem 1.5rem; text-align: center;">
    <div style="max-width: 850px; margin: 0 auto;">
      <h1 style="font-size: 2.8rem; font-weight: 800; line-height: 1.2; margin-bottom: 1.2rem;">
        Technology-Enabled Agricultural Transaction & Intelligence Infrastructure
      </h1>
      <p style="font-size: 1.15rem; color: #d8f3dc; margin-bottom: 2rem;">
        Bridging the agricultural value chain. From farm GPS mapping and digital weighbridge capture to multi-party escrow clearing and bankable Financing-Readiness scores.
      </p>
      <div style="display: flex; gap: 1rem; justify-content: center; flex-wrap: wrap;">
        <a href="/register" class="btn btn-primary" style="padding: 0.8rem 1.8rem; font-size: 1.05rem;">Register Account</a>
        <a href="/login" class="btn btn-outline" style="padding: 0.8rem 1.8rem; font-size: 1.05rem;">Sign In</a>
      </div>
    </div>
  </section>

  <div class="container" id="capabilities">
    <div style="text-align: center; margin-bottom: 2.5rem;">
      <h2 style="font-size: 2rem; color: var(--primary);">Unified Value-Chain Capabilities</h2>
      <p style="color: var(--text-muted);">One single infrastructure connecting all agricultural market participants.</p>
    </div>

    <div class="grid">
      <div class="card">
        <h3 style="color: var(--primary-light); margin-bottom: 0.5rem;">🌱 Farm & Production</h3>
        <p style="color: var(--text-muted); font-size: 0.95rem;">Geospatial polygon GPS mapping, agronomic input tracking, weather advisories, and verifiable harvest yields.</p>
      </div>
      <div class="card">
        <h3 style="color: var(--primary-light); margin-bottom: 0.5rem;">⚖️ Procurement & Weighbridge</h3>
        <p style="color: var(--text-muted); font-size: 0.95rem;">Automated gross/tare scale integration, moisture penalty recalculations, and transparent digital tickets.</p>
      </div>
      <div class="card">
        <h3 style="color: var(--primary-light); margin-bottom: 0.5rem;">🏭 Warehouses & Silos</h3>
        <p style="color: var(--text-muted); font-size: 0.95rem;">Electronic Warehouse Receipts (eWR), quality grading, batch moisture tracking, and bin management.</p>
      </div>
      <div class="card">
        <h3 style="color: var(--primary-light); margin-bottom: 0.5rem;">🚚 Logistics & Tracking</h3>
        <p style="color: var(--text-muted); font-size: 0.95rem;">Consignment dispatch, electronic waybills, vehicle telemetry, and electronic Proof of Delivery (ePOD).</p>
      </div>
      <div class="card">
        <h3 style="color: var(--primary-light); margin-bottom: 0.5rem;">💳 Atomic Multi-Party Clearing</h3>
        <p style="color: var(--text-muted); font-size: 0.95rem;">Simultaneous mobile money and bank disbursement to farmer, aggregator, transporter, and input loans with zero discrepancy.</p>
      </div>
      <div class="card">
        <h3 style="color: var(--primary-light); margin-bottom: 0.5rem;">📊 Financing-Readiness (FRI)</h3>
        <p style="color: var(--text-muted); font-size: 0.95rem;">360-degree underwriting dossiers scoring production reliability, quality compliance, and debt capacity.</p>
      </div>
    </div>
  </div>
  `;
  return baseLayout('Madox Agricultural Infrastructure', content);
}

// ==========================================
// 6.2 REGISTRATION PAGE
// ==========================================
export function renderRegisterPage(): string {
  const content = `
  <div class="container" style="max-width: 650px;">
    <div class="card">
      <h2 style="color: var(--primary); margin-bottom: 0.5rem;">Create Your Madox Account</h2>
      <p style="color: var(--text-muted); font-size: 0.9rem; margin-bottom: 1.5rem;">
        Register to join the agricultural transaction and intelligence network.
      </p>

      <form id="regForm" onsubmit="handleRegister(event)">
        <div class="grid" style="grid-template-columns: 1fr 1fr; gap: 1rem;">
          <div class="form-group">
            <label>First Name *</label>
            <input type="text" id="firstName" required placeholder="e.g. Ibrahim">
          </div>
          <div class="form-group">
            <label>Middle Name</label>
            <input type="text" id="middleName" placeholder="e.g. Danladi">
          </div>
        </div>

        <div class="form-group">
          <label>Last Name *</label>
          <input type="text" id="lastName" required placeholder="e.g. Bello">
        </div>

        <div class="grid" style="grid-template-columns: 1fr 1fr; gap: 1rem;">
          <div class="form-group">
            <label>Phone Number *</label>
            <input type="tel" id="phoneNumber" required placeholder="e.g. +2348012345678">
          </div>
          <div class="form-group">
            <label>Email Address *</label>
            <input type="email" id="email" required placeholder="e.g. ibrahim@example.com">
          </div>
        </div>

        <div class="form-group">
          <label>Password (min 8 characters) *</label>
          <input type="password" id="password" minlength="8" required placeholder="••••••••">
        </div>

        <div class="grid" style="grid-template-columns: 1fr 1fr 1fr; gap: 0.8rem;">
          <div class="form-group">
            <label>Country *</label>
            <input type="text" id="country" required value="Nigeria">
          </div>
          <div class="form-group">
            <label>State *</label>
            <input type="text" id="state" required placeholder="e.g. Kaduna">
          </div>
          <div class="form-group">
            <label>City / LGA *</label>
            <input type="text" id="city" required placeholder="e.g. Zaria">
          </div>
        </div>

        <div class="form-group">
          <label>Primary Role</label>
          <select id="initialRole">
            <option value="FARMER">Farmer / Producer</option>
            <option value="AGGREGATOR">Aggregator / Commodity Trader</option>
            <option value="BUYER">Buyer / Commercial Off-Taker</option>
            <option value="SUPPLIER">Input Supplier / Agro-Dealer</option>
            <option value="WAREHOUSEMAN">Warehouse Operator</option>
            <option value="TRANSPORTER">Logistics Provider</option>
          </select>
        </div>

        <div id="errMsg" style="color: var(--danger); font-size: 0.9rem; margin-bottom: 1rem; display: none;"></div>

        <button type="submit" class="btn btn-primary" style="width: 100%; padding: 0.8rem; font-size: 1rem;">
          Register & Continue to Verification
        </button>
      </form>
    </div>
  </div>

  <script>
    async function handleRegister(e) {
      e.preventDefault();
      const btn = e.target.querySelector('button');
      const err = document.getElementById('errMsg');
      err.style.display = 'none';
      btn.disabled = true;
      btn.innerText = 'Creating Account...';

      const payload = {
        firstName: document.getElementById('firstName').value,
        middleName: document.getElementById('middleName').value,
        lastName: document.getElementById('lastName').value,
        phoneNumber: document.getElementById('phoneNumber').value,
        email: document.getElementById('email').value,
        password: document.getElementById('password').value,
        country: document.getElementById('country').value,
        state: document.getElementById('state').value,
        city: document.getElementById('city').value,
        initialRole: document.getElementById('initialRole').value
      };

      try {
        const res = await fetch('/api/v1/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        const data = await res.json();
        if (data.success) {
          window.location.href = '/verify-otp?userId=' + data.user.userId;
        } else {
          err.innerText = data.error || 'Registration failed';
          err.style.display = 'block';
          btn.disabled = false;
          btn.innerText = 'Register & Continue to Verification';
        }
      } catch (ex) {
        err.innerText = ex.message;
        err.style.display = 'block';
        btn.disabled = false;
        btn.innerText = 'Register & Continue to Verification';
      }
    }
  </script>
  `;
  return baseLayout('Register', content);
}

// ==========================================
// 6.3 OTP VERIFICATION PAGE
// ==========================================
export function renderOtpPage(): string {
  const content = `
  <div class="container" style="max-width: 500px;">
    <div class="card" style="text-align: center;">
      <h2 style="color: var(--primary); margin-bottom: 0.5rem;">Enter Verification Code</h2>
      <p style="color: var(--text-muted); font-size: 0.95rem; margin-bottom: 1.5rem;">
        We have dispatched a 6-digit one-time password (OTP) to your phone number.
      </p>

      <form id="otpForm" onsubmit="handleVerifyOtp(event)">
        <div class="form-group" style="max-width: 250px; margin: 0 auto 1.5rem auto;">
          <input type="text" id="otpCode" maxlength="6" required style="font-size: 1.8rem; text-align: center; letter-spacing: 6px; font-weight: bold;">
        </div>

        <div id="otpErr" style="color: var(--danger); font-size: 0.9rem; margin-bottom: 1rem; display: none;"></div>

        <button type="submit" class="btn btn-primary" style="width: 100%; padding: 0.8rem; font-size: 1rem; margin-bottom: 1rem;">
          Verify Account
        </button>
      </form>

      <div style="font-size: 0.9rem; color: var(--text-muted);">
        Didn't receive code? <a href="#" onclick="handleResendOtp(event)" style="color: var(--accent); font-weight: 600;">Resend OTP</a>
      </div>
    </div>
  </div>

  <script>
    const urlParams = new URLSearchParams(window.location.search);
    const userId = urlParams.get('userId');

    async function handleVerifyOtp(e) {
      e.preventDefault();
      const code = document.getElementById('otpCode').value;
      const err = document.getElementById('otpErr');
      err.style.display = 'none';

      try {
        const res = await fetch('/api/v1/auth/verify-otp', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ userId, code })
        });
        const data = await res.json();
        if (data.success) {
          localStorage.setItem('matip_token', data.session.token);
          window.location.href = '/dashboard';
        } else {
          err.innerText = data.error;
          err.style.display = 'block';
        }
      } catch (ex) {
        err.innerText = ex.message;
        err.style.display = 'block';
      }
    }

    async function handleResendOtp(e) {
      e.preventDefault();
      const err = document.getElementById('otpErr');
      try {
        const res = await fetch('/api/v1/auth/resend-otp', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ userId })
        });
        const data = await res.json();
        if (data.success) {
          alert('A new OTP has been dispatched.');
        } else {
          err.innerText = data.error;
          err.style.display = 'block';
        }
      } catch (ex) {
        err.innerText = ex.message;
        err.style.display = 'block';
      }
    }
  </script>
  `;
  return baseLayout('Verify Account', content);
}

// ==========================================
// 6.4 LOGIN PAGE
// ==========================================
export function renderLoginPage(): string {
  const content = `
  <div class="container" style="max-width: 480px;">
    <div class="card">
      <h2 style="color: var(--primary); margin-bottom: 0.5rem;">Sign In to Madox</h2>
      <p style="color: var(--text-muted); font-size: 0.9rem; margin-bottom: 1.5rem;">
        Access your role dashboard and agricultural transactions.
      </p>

      <form id="loginForm" onsubmit="handleLogin(event)">
        <div class="form-group">
          <label>Email Address</label>
          <input type="email" id="email" required placeholder="you@domain.com">
        </div>

        <div class="form-group">
          <label>Password</label>
          <input type="password" id="password" required placeholder="••••••••">
        </div>

        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.2rem;">
          <a href="/forgot-password" style="font-size: 0.85rem; color: var(--primary-light); text-decoration: none;">Forgot password?</a>
        </div>

        <div id="loginErr" style="color: var(--danger); font-size: 0.9rem; margin-bottom: 1rem; display: none;"></div>

        <button type="submit" class="btn btn-primary" style="width: 100%; padding: 0.8rem; font-size: 1rem;">
          Sign In
        </button>
      </form>

      <div style="text-align: center; margin-top: 1.5rem; font-size: 0.9rem; color: var(--text-muted);">
        Don't have an account? <a href="/register" style="color: var(--accent); font-weight: 600;">Register</a>
      </div>
    </div>
  </div>

  <script>
    async function handleLogin(e) {
      e.preventDefault();
      const err = document.getElementById('loginErr');
      err.style.display = 'none';

      const email = document.getElementById('email').value;
      const password = document.getElementById('password').value;

      try {
        const res = await fetch('/api/v1/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password })
        });
        const data = await res.json();
        if (data.success) {
          localStorage.setItem('matip_token', data.session.token);
          window.location.href = '/dashboard';
        } else {
          err.innerText = data.error;
          err.style.display = 'block';
        }
      } catch (ex) {
        err.innerText = ex.message;
        err.style.display = 'block';
      }
    }
  </script>
  `;
  return baseLayout('Sign In', content);
}

// ==========================================
// 6.5 FORGOT PASSWORD PAGE
// ==========================================
export function renderForgotPasswordPage(): string {
  const content = `
  <div class="container" style="max-width: 480px;">
    <div class="card">
      <h2 style="color: var(--primary); margin-bottom: 0.5rem;">Reset Your Password</h2>
      <p style="color: var(--text-muted); font-size: 0.9rem; margin-bottom: 1.5rem;">
        Enter your registered email address or phone number to receive a secure reset token.
      </p>

      <form id="forgotForm" onsubmit="handleForgot(event)">
        <div class="form-group">
          <label>Email or Phone Number</label>
          <input type="text" id="identifier" required placeholder="e.g. user@domain.com or +234...">
        </div>

        <div id="forgotMsg" style="font-size: 0.9rem; margin-bottom: 1rem; display: none;"></div>

        <button type="submit" class="btn btn-primary" style="width: 100%; padding: 0.8rem; font-size: 1rem;">
          Send Password Reset Token
        </button>
      </form>
    </div>
  </div>

  <script>
    async function handleForgot(e) {
      e.preventDefault();
      const msg = document.getElementById('forgotMsg');
      const identifier = document.getElementById('identifier').value;

      try {
        const res = await fetch('/api/v1/auth/forgot-password', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ identifier })
        });
        const data = await res.json();
        if (data.success) {
          msg.style.color = 'var(--success)';
          msg.innerText = 'Reset token issued: ' + data.resetToken + '. (Expires in 30 mins)';
          msg.style.display = 'block';
        } else {
          msg.style.color = 'var(--danger)';
          msg.innerText = data.error;
          msg.style.display = 'block';
        }
      } catch (ex) {
        msg.style.color = 'var(--danger)';
        msg.innerText = ex.message;
        msg.style.display = 'block';
      }
    }
  </script>
  `;
  return baseLayout('Forgot Password', content);
}

// ==========================================
// 7. USER PROFILE PAGE
// ==========================================
export function renderProfilePage(profile: UserProfileView): string {
  const content = `
  <div class="container">
    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.5rem;">
      <div>
        <h1 style="color: var(--primary); font-size: 2rem;">User Profile</h1>
        <p style="color: var(--text-muted);">Manage your agricultural identity and personal credentials.</p>
      </div>
      <div>
        <span class="badge ${profile.accountStatus === 'ACTIVE' ? 'badge-success' : 'badge-warning'}">
          ${profile.accountStatus}
        </span>
      </div>
    </div>

    <div class="grid" style="grid-template-columns: 1fr 2fr; gap: 1.5rem;">
      <!-- Left Column: Agricultural Identity -->
      <div>
        <div class="card">
          <h3 style="color: var(--primary); margin-bottom: 1rem;">🌾 Agricultural Passport</h3>
          <div style="margin-bottom: 0.8rem;">
            <div style="font-size: 0.85rem; color: var(--text-muted);">Global Party Identifier</div>
            <div style="font-family: monospace; font-size: 0.9rem; font-weight: bold;">${profile.partyId}</div>
          </div>
          <div style="margin-bottom: 0.8rem;">
            <div style="font-size: 0.85rem; color: var(--text-muted);">KYC Verification Tier</div>
            <span class="badge badge-info">${profile.agriculturalIdentity.kycTier}</span>
          </div>
          <div style="margin-bottom: 0.8rem;">
            <div style="font-size: 0.85rem; color: var(--text-muted);">Registered Farmland</div>
            <div style="font-weight: 600;">${profile.agriculturalIdentity.totalHectares} ha (${profile.agriculturalIdentity.registeredFarmsCount} plots)</div>
          </div>
          <div style="margin-bottom: 0.8rem;">
            <div style="font-size: 0.85rem; color: var(--text-muted);">Active Commodities</div>
            <div style="font-size: 0.9rem;">${profile.agriculturalIdentity.activeCommodities.join(', ')}</div>
          </div>
          <div>
            <div style="font-size: 0.85rem; color: var(--text-muted);">Assigned Roles</div>
            <div style="margin-top: 0.3rem;">
              ${profile.roles.map(r => `<span class="badge badge-success" style="margin-right: 0.3rem;">${r}</span>`).join('')}
            </div>
          </div>
        </div>

        <div class="card">
          <h3 style="color: var(--primary); margin-bottom: 1rem;">🛡️ Security Actions</h3>
          <button class="btn btn-outline" style="width: 100%; border-color: var(--primary); color: var(--primary); margin-bottom: 0.8rem;" onclick="promptChangePassword()">
            Change Password
          </button>
          <button class="btn btn-outline" style="width: 100%; border-color: var(--danger); color: var(--danger);" onclick="handleLogout()">
            Sign Out
          </button>
        </div>
      </div>

      <!-- Right Column: Personal & Contact Details -->
      <div>
        <div class="card">
          <h3 style="color: var(--primary); margin-bottom: 1rem;">Personal & Contact Details</h3>
          <div class="grid" style="grid-template-columns: 1fr 1fr; gap: 1rem; margin-bottom: 1rem;">
            <div>
              <div style="font-size: 0.85rem; color: var(--text-muted);">Full Legal Name</div>
              <div style="font-weight: 600;">${profile.personalInfo.fullName}</div>
            </div>
            <div>
              <div style="font-size: 0.85rem; color: var(--text-muted);">Email Address</div>
              <div style="font-weight: 600;">${profile.personalInfo.email}</div>
            </div>
            <div>
              <div style="font-size: 0.85rem; color: var(--text-muted);">Phone Number</div>
              <div style="font-weight: 600;">${profile.personalInfo.phoneNumber}</div>
            </div>
            <div>
              <div style="font-size: 0.85rem; color: var(--text-muted);">Location</div>
              <div style="font-weight: 600;">${profile.personalInfo.city}, ${profile.personalInfo.state}, ${profile.personalInfo.country}</div>
            </div>
          </div>
        </div>

        <div class="card">
          <h3 style="color: var(--primary); margin-bottom: 1rem;">Lifetime Transaction Activity</h3>
          <div class="grid" style="grid-template-columns: 1fr 1fr 1fr; gap: 1rem;">
            <div>
              <div style="font-size: 0.85rem; color: var(--text-muted);">Weigh Tickets</div>
              <div style="font-size: 1.3rem; font-weight: bold; color: var(--primary);">${profile.activitySummary.lifetimeTicketsCount}</div>
            </div>
            <div>
              <div style="font-size: 0.85rem; color: var(--text-muted);">Total Volume</div>
              <div style="font-size: 1.3rem; font-weight: bold; color: var(--primary);">${profile.activitySummary.lifetimeTransactionVolumeKg.toLocaleString()} kg</div>
            </div>
            <div>
              <div style="font-size: 0.85rem; color: var(--text-muted);">Total Turnover</div>
              <div style="font-size: 1.3rem; font-weight: bold; color: var(--success);">${profile.activitySummary.currency} ${profile.activitySummary.lifetimeTurnoverValue.toLocaleString()}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>

  <script>
    function handleLogout() {
      localStorage.removeItem('matip_token');
      window.location.href = '/login';
    }

    async function promptChangePassword() {
      const cur = prompt('Enter current password:');
      if (!cur) return;
      const nw = prompt('Enter new password (min 8 chars):');
      if (!nw) return;

      const res = await fetch('/api/v1/profile/change-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer ' + localStorage.getItem('matip_token')
        },
        body: JSON.stringify({ currentPassword: cur, newPassword: nw })
      });
      const data = await res.json();
      if (data.success) {
        alert('Password changed successfully!');
      } else {
        alert('Error: ' + data.error);
      }
    }
  </script>
  `;
  return baseLayout('User Profile', content);
}

// ==========================================
// 8. ROLE-BASED DASHBOARD PAGE
// ==========================================
export function renderDashboardPage(data: RoleDashboardData): string {
  const content = `
  <div class="container">
    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 2rem;">
      <div>
        <h1 style="color: var(--primary); font-size: 2rem;">${data.greeting}</h1>
        <p style="color: var(--text-muted);">
          Active Role: <span class="badge badge-success">${data.persona}</span> | Party ID: <code>${data.partyId}</code>
        </p>
      </div>
      <div>
        <a href="/profile" class="btn btn-outline" style="border-color: var(--primary); color: var(--primary);">View Profile</a>
      </div>
    </div>

    <!-- KPI Metric Cards -->
    <div class="grid" style="margin-bottom: 2rem;">
      ${data.metrics.map(m => `
        <div class="card" style="border-left: 4px solid var(--${m.status || 'info'});">
          <div style="font-size: 0.9rem; color: var(--text-muted); margin-bottom: 0.3rem;">${m.title}</div>
          <div style="font-size: 1.8rem; font-weight: 800; color: var(--primary); margin-bottom: 0.2rem;">${m.value}</div>
          <div style="font-size: 0.85rem; color: var(--text-muted);">${m.subtitle || ''}</div>
        </div>
      `).join('')}
    </div>

    <div class="grid" style="grid-template-columns: 2fr 1fr; gap: 1.5rem;">
      <!-- Main Column: Action Items & Operations -->
      <div>
        <div class="card">
          <h3 style="color: var(--primary); margin-bottom: 1rem;">⚡ Priority Operational Actions</h3>
          <div style="display: flex; flex-direction: column; gap: 1rem;">
            ${data.actionItems.map(a => `
              <div style="display: flex; justify-content: space-between; align-items: center; padding: 0.8rem; border: 1px solid var(--border); border-radius: 6px;">
                <div>
                  <div style="font-weight: 700; color: var(--primary);">${a.label}</div>
                  <div style="font-size: 0.85rem; color: var(--text-muted);">${a.description}</div>
                </div>
                <a href="${a.targetUrl}" class="btn btn-primary" style="font-size: 0.85rem; padding: 0.4rem 0.9rem;">Launch</a>
              </div>
            `).join('')}
          </div>
        </div>

        <div class="card">
          <h3 style="color: var(--primary); margin-bottom: 1rem;">📜 Recent Activity Stream</h3>
          ${data.recentActivity.length > 0 ? `
            <div style="display: flex; flex-direction: column; gap: 0.8rem;">
              ${data.recentActivity.map(act => `
                <div style="font-size: 0.9rem; padding: 0.6rem; background: var(--bg); border-radius: 4px;">
                  <span class="badge badge-info" style="margin-right: 0.5rem;">${act.status}</span>
                  ${act.description}
                  <div style="font-size: 0.75rem; color: var(--text-muted); margin-top: 0.2rem;">${act.timestamp}</div>
                </div>
              `).join('')}
            </div>
          ` : '<p style="color: var(--text-muted); font-size: 0.9rem;">No recent transactions recorded for this role.</p>'}
        </div>
      </div>

      <!-- Right Column: System Alerts & Risk Insights -->
      <div>
        <div class="card">
          <h3 style="color: var(--primary); margin-bottom: 1rem;">🔍 Intelligence Risk Alerts</h3>
          ${data.alerts.length > 0 ? `
            <div style="display: flex; flex-direction: column; gap: 0.8rem;">
              ${data.alerts.map(al => `
                <div style="padding: 0.8rem; border-radius: 6px; background: ${al.severity === 'danger' ? '#ffebee' : '#e3f2fd'}; border: 1px solid ${al.severity === 'danger' ? '#ffcdd2' : '#bbdefb'};">
                  <div style="font-weight: 700; font-size: 0.85rem; color: ${al.severity === 'danger' ? 'var(--danger)' : '#0288d1'};">${al.type}</div>
                  <div style="font-size: 0.85rem; margin-top: 0.2rem;">${al.message}</div>
                </div>
              `).join('')}
            </div>
          ` : '<p style="color: var(--text-muted); font-size: 0.9rem;">Zero active risk flags detected.</p>'}
        </div>
      </div>
    </div>
  </div>
  `;
  return baseLayout(`${data.persona} Dashboard`, content);
}
