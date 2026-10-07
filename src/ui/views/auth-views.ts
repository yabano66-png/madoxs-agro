/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Module 4 — Enterprise Authentication UI Views
 * (c) Madox Consulting Ltd. All Rights Reserved.
 *
 * Implements high-trust, responsive split-screen authentication:
 * - Brand & value-chain trust showcase on left
 * - Accessible, high-contrast security form on right
 */

import { renderIcon } from '../icons.ts';
import { getMadoxThemeCss } from '../theme-css.ts';
import { renderInput, renderPasswordInput, renderSelect, renderOtpInputs } from '../components/forms.ts';
import { renderButton } from '../components/buttons.ts';
import { renderAlert } from '../components/feedback.ts';

function renderAuthShell(title: string, formCardHtml: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="theme-color" content="#143d2b">
  <title>${title} | Madox Agricultural Infrastructure</title>
  <style>
    ${getMadoxThemeCss()}

    .mx-auth-layout {
      display: grid;
      grid-template-columns: 1fr 1fr;
      min-height: 100vh;
      width: 100%;
    }

    .mx-auth-hero {
      background: linear-gradient(135deg, #0d281c 0%, #143d2b 60%, #1e5239 100%);
      color: #ffffff;
      padding: 4rem 3.5rem;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      position: relative;
      overflow: hidden;
    }

    .mx-auth-hero::before {
      content: '';
      position: absolute;
      top: -30%;
      right: -20%;
      width: 500px;
      height: 500px;
      background: radial-gradient(circle, rgba(56, 161, 105, 0.15) 0%, transparent 70%);
      border-radius: 50%;
      pointer-events: none;
    }

    .mx-auth-container {
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 2.5rem 1.5rem;
      background-color: var(--mx-bg-app);
    }

    .mx-auth-card {
      max-width: 460px;
      width: 100%;
      background: var(--mx-surface);
      border: 1px solid var(--mx-border);
      border-radius: var(--mx-radius-xl);
      padding: 2.25rem;
      box-shadow: var(--mx-shadow-md);
    }

    @media (max-width: 900px) {
      .mx-auth-layout {
        grid-template-columns: 1fr;
      }
      .mx-auth-hero {
        display: none;
      }
    }
  </style>
</head>
<body>
  <div class="mx-auth-layout">
    <!-- Brand / Trust Column -->
    <div class="mx-auth-hero">
      <div style="display: flex; align-items: center; gap: 0.85rem;">
        <img src="/assets/logo.png" alt="Madox Logo" style="height: 44px; width: auto; object-fit: contain; border-radius: 6px; background: #ffffff; padding: 3px; box-shadow: 0 2px 6px rgba(0,0,0,0.2);">
        <div>
          <span style="font-size: 1.35rem; font-weight: 800; letter-spacing: -0.02em; display: block; color: #ffffff;">MADOX <span>AGRICULTURE</span></span>
          <span style="font-size: 0.75rem; color: #a7f3d0; letter-spacing: 0.05em; text-transform: uppercase;">Madox Consulting Ltd</span>
        </div>
      </div>

      <div>
        <div style="display: inline-block; padding: 0.25rem 0.75rem; background: rgba(255,255,255,0.1); border-radius: var(--mx-radius-full); font-size: 0.8125rem; font-weight: 700; margin-bottom: 1.5rem; border: 1px solid rgba(255,255,255,0.2);">
          ENTERPRISE AGRICULTURAL INFRASTRUCTURE
        </div>
        <h2 style="font-size: 2.25rem; color: #ffffff; line-height: 1.25; margin-bottom: 1.25rem;">
          One Unified Agricultural Transaction & Intelligence Platform.
        </h2>
        <p style="color: #9ae6b4; font-size: 1.05rem; line-height: 1.6; max-width: 480px;">
          Seamlessly connecting farmers, weighbridge aggregators, warehouses, logistics operators, and institutional off-takers with verified audit integrity.
        </p>

        <div style="margin-top: 2.5rem; display: flex; flex-direction: column; gap: 1rem;">
          <div style="display: flex; align-items: center; gap: 0.75rem; font-size: 0.9rem; color: #e2e8f0;">
            ${renderIcon('check-circle', { size: 18 })} Inviolable raw weighbridge scale and moisture capture
          </div>
          <div style="display: flex; align-items: center; gap: 0.75rem; font-size: 0.9rem; color: #e2e8f0;">
            ${renderIcon('check-circle', { size: 18 })} Multi-party clearing with zero rounding delta
          </div>
          <div style="display: flex; align-items: center; gap: 0.75rem; font-size: 0.9rem; color: #e2e8f0;">
            ${renderIcon('check-circle', { size: 18 })} 360-degree Financing-Readiness Index (FRI) underwriting
          </div>
        </div>
      </div>

      <div style="font-size: 0.8125rem; color: #94a3b8; border-top: 1px solid rgba(255,255,255,0.1); padding-top: 1.25rem;">
        <div>&copy; 2026 Madox Consulting Ltd. All Rights Reserved. Cryptographic audit ledger active.</div>
        <div style="margin-top: 0.35rem; color: #cbd5e1;">
          Support: <a href="mailto:Madoxconsult@gmail.com" style="color: #86efac; text-decoration: none; font-weight: 600;">Madoxconsult@gmail.com</a> &bull; <a href="tel:09167041994" style="color: #86efac; text-decoration: none; font-weight: 600;">+234 916 704 1994 (09167041994)</a>
        </div>
      </div>
    </div>

    <!-- Interactive Form Container -->
    <div class="mx-auth-container">
      <div class="mx-auth-card">
        ${formCardHtml}
      </div>
    </div>
  </div>

  <script>
    function togglePasswordVisibility(id) {
      const el = document.getElementById(id);
      if (el) el.type = el.type === 'password' ? 'text' : 'password';
    }
  </script>
</body>
</html>`;
}

export function renderLoginPage(): string {
  const content = `
    <div style="margin-bottom: 1.5rem;">
      <h2 style="font-size: 1.6rem; font-weight: 800; color: var(--mx-text-heading); margin-bottom: 0.35rem;">Sign In</h2>
      <p style="color: var(--mx-text-muted); font-size: 0.875rem;">Access your agricultural transactions and role dashboard.</p>
    </div>

    <form id="loginForm" onsubmit="handleLogin(event)">
      ${renderInput({
        id: 'email',
        label: 'Email Address',
        type: 'email',
        placeholder: 'you@domain.com',
        required: true
      })}

      ${renderPasswordInput({
        id: 'password',
        label: 'Password',
        required: true
      })}

      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.5rem;">
        <label class="mx-checkbox-label" style="display: flex; align-items: center; gap: 0.5rem; font-size: 0.85rem; cursor: pointer;">
          <input type="checkbox" id="rememberMe" class="mx-checkbox">
          <span>Remember me for 7 days</span>
        </label>
        <a href="/forgot-password" style="font-size: 0.8125rem; font-weight: 600;">Forgot password?</a>
      </div>

      <div id="loginErr" style="display: none; margin-bottom: 1rem;">
        ${renderAlert({ tone: 'danger', message: '' })}
      </div>

      ${renderButton({
        label: 'Sign In',
        type: 'submit',
        variant: 'primary',
        fullWidth: true,
        size: 'lg'
      })}
    </form>

    <div style="text-align: center; margin-top: 1.75rem; font-size: 0.875rem; color: var(--mx-text-muted); border-top: 1px solid var(--mx-border); padding-top: 1.25rem;">
      Don't have an account? <a href="/register" style="font-weight: 700;">Create Account</a>
    </div>

    <script>
      async function handleLogin(e) {
        e.preventDefault();
        const errBox = document.getElementById('loginErr');
        errBox.style.display = 'none';

        const email = document.getElementById('email').value;
        const password = document.getElementById('password').value;
        const rememberMe = document.getElementById('rememberMe').checked;

        const urlParams = new URLSearchParams(window.location.search);
        let returnUrl = urlParams.get('returnUrl') || '';
        if (!returnUrl.startsWith('/') || returnUrl.startsWith('//') || returnUrl.startsWith('/\\\\') || returnUrl.includes(':')) {
          returnUrl = '/dashboard';
        }

        try {
          const res = await fetch('/api/v1/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password, rememberMe })
          });
          const data = await res.json();
          if (data.success) {
            localStorage.setItem('matip_token', data.session.token);
            window.location.href = data.redirectUrl || returnUrl;
          } else {
            if (data.error && data.error.includes('not been verified')) {
              errBox.querySelector('div:last-child').innerHTML = data.error + ' <div style="margin-top:0.5rem;"><a href="/verify-otp" class="mx-btn mx-btn-sm mx-btn-outline">Go to Verification &rarr;</a></div>';
            } else {
              errBox.querySelector('div:last-child').innerText = data.error || 'Authentication failed';
            }
            errBox.style.display = 'block';
          }
        } catch (ex) {
          errBox.querySelector('div:last-child').innerText = ex.message;
          errBox.style.display = 'block';
        }
      }
    </script>
  `;
  return renderAuthShell('Sign In', content);
}

export function renderUnauthorizedPage(options?: { userRole?: string; requiredRoles?: string[]; returnUrl?: string }): string {
  const userRole = options?.userRole || 'GUEST';
  const reqRoles = options?.requiredRoles && options.requiredRoles.length > 0 ? options.requiredRoles.join(', ') : 'Privileged Role';
  const content = `
    <div style="text-align: center; padding: 2.5rem 1rem;">
      <div style="display: inline-flex; align-items: center; justify-content: center; width: 68px; height: 68px; border-radius: 50%; background: rgba(229, 62, 62, 0.1); color: var(--mx-danger, #e53e3e); margin-bottom: 1.5rem; border: 2px solid rgba(229, 62, 62, 0.2);">
        ${renderIcon('alert-triangle', { size: 36 })}
      </div>
      <h2 style="font-size: 1.85rem; font-weight: 800; color: var(--mx-text-heading); margin-bottom: 0.5rem;">403 — Access Denied</h2>
      <p style="color: var(--mx-text-muted); font-size: 0.95rem; max-width: 440px; margin: 0 auto 1.5rem; line-height: 1.5;">
        You are authenticated, but your current account roles do not permit access to this section of the Madox platform.
      </p>

      <div style="background: var(--mx-surface-muted); border: 1px solid var(--mx-border); border-radius: var(--mx-radius-md); padding: 1.25rem; margin-bottom: 2rem; text-align: left; font-size: 0.875rem;">
        <div style="margin-bottom: 0.75rem; display: flex; justify-content: space-between; align-items: center;">
          <span style="color: var(--mx-text-muted);">Current Active Role:</span>
          <span class="mx-badge mx-badge-neutral">${userRole}</span>
        </div>
        <div style="display: flex; justify-content: space-between; align-items: center;">
          <span style="color: var(--mx-text-muted);">Required Permission:</span>
          <span class="mx-badge mx-badge-danger">${reqRoles}</span>
        </div>
      </div>

      <div style="display: flex; gap: 0.75rem; justify-content: center;">
        <a href="/dashboard" class="mx-btn mx-btn-primary mx-btn-md">Return to Authorized Dashboard</a>
        <button onclick="handleLogout()" class="mx-btn mx-btn-secondary mx-btn-md">Sign Out</button>
      </div>
    </div>

    <script>
      async function handleLogout() {
        try {
          await fetch('/api/v1/auth/logout', { method: 'POST' });
        } catch {}
        localStorage.removeItem('matip_token');
        window.location.href = '/login';
      }
    </script>
  `;
  return renderAuthShell('403 Forbidden — Access Denied', content);
}

export function renderRegisterPage(): string {
  const content = `
    <div style="margin-bottom: 1.5rem;">
      <h2 style="font-size: 1.6rem; font-weight: 800; color: var(--mx-text-heading); margin-bottom: 0.35rem;">Create Madox Account</h2>
      <p style="color: var(--mx-text-muted); font-size: 0.875rem;">Register Account &bull; Join the shared agricultural transaction & intelligence network.</p>
    </div>

    <form id="regForm" onsubmit="handleRegister(event)">
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem;">
        ${renderInput({ id: 'firstName', label: 'First Name', required: true })}
        ${renderInput({ id: 'lastName', label: 'Last Name', required: true })}
      </div>

      ${renderInput({ id: 'email', label: 'Email Address', type: 'email', placeholder: 'name@domain.com', required: true })}
      ${renderInput({ id: 'phoneNumber', label: 'Phone Number (with country code)', placeholder: '+234...', required: true })}

      ${renderSelect({
        id: 'initialRole',
        label: 'Primary Agricultural Role',
        required: true,
        options: [
          { value: 'FARMER', label: 'Smallholder / Commercial Farmer' },
          { value: 'AGGREGATOR', label: 'Aggregator / Buying Agent' },
          { value: 'BUYER', label: 'Commercial Off-Taker / Processor' },
          { value: 'SUPPLIER', label: 'Agro-Dealer / Input Supplier' },
          { value: 'WAREHOUSEMAN', label: 'Warehouse & Silo Operator' },
          { value: 'TRANSPORTER', label: 'Logistics / Fleet Transporter' },
          { value: 'COOPERATIVE', label: 'Farmer Cooperative Representative' }
        ]
      })}

      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem;">
        ${renderSelect({
          id: 'country',
          label: 'Country',
          required: true,
          options: [
            { value: 'Nigeria', label: 'Nigeria' },
            { value: 'Kenya', label: 'Kenya' },
            { value: 'Ghana', label: 'Ghana' },
            { value: 'Uganda', label: 'Uganda' },
            { value: 'International', label: 'Other / International' }
          ]
        })}
        ${renderInput({ id: 'state', label: 'State / Province', placeholder: 'Kaduna', required: true })}
      </div>

      ${renderInput({ id: 'city', label: 'LGA / City / District', placeholder: 'Zaria', required: true })}

      ${renderPasswordInput({ id: 'password', label: 'Password (min. 8 characters, upper/lower/number)', required: true })}
      ${renderPasswordInput({ id: 'confirmPassword', label: 'Confirm Password', required: true })}

      <div style="margin: 1.25rem 0 1.5rem 0;">
        <label class="mx-checkbox-label" for="termsAccepted">
          <input type="checkbox" id="termsAccepted" name="termsAccepted" class="mx-checkbox" required>
          <span style="font-size: 0.8125rem; color: var(--mx-text-muted);">
            I accept the <a href="/terms" target="_blank" style="font-weight: 600;">Terms of Service</a> and <a href="/privacy" target="_blank" style="font-weight: 600;">Privacy Policy</a>. My acceptance will be cryptographically logged.
          </span>
        </label>
      </div>

      <div id="regErr" style="display: none; margin-bottom: 1rem;">
        ${renderAlert({ tone: 'danger', message: '' })}
      </div>

      ${renderButton({
        label: 'Create Account & Send Verification Code',
        type: 'submit',
        variant: 'primary',
        fullWidth: true,
        size: 'lg'
      })}
    </form>

    <div style="text-align: center; margin-top: 1.5rem; font-size: 0.875rem; color: var(--mx-text-muted); border-top: 1px solid var(--mx-border); padding-top: 1.25rem;">
      Already have an account? <a href="/login" style="font-weight: 700;">Sign In</a>
    </div>

    <script>
      async function handleRegister(e) {
        e.preventDefault();
        const errBox = document.getElementById('regErr');
        errBox.style.display = 'none';

        const pwd = document.getElementById('password').value;
        const confirmPwd = document.getElementById('confirmPassword').value;
        const termsAccepted = document.getElementById('termsAccepted').checked;

        if (pwd !== confirmPwd) {
          errBox.querySelector('div:last-child').innerText = 'Passwords do not match.';
          errBox.style.display = 'block';
          return;
        }

        if (!termsAccepted) {
          errBox.querySelector('div:last-child').innerText = 'You must accept the Madox Terms of Service and Privacy Policy.';
          errBox.style.display = 'block';
          return;
        }

        const payload = {
          firstName: document.getElementById('firstName').value,
          lastName: document.getElementById('lastName').value,
          email: document.getElementById('email').value,
          phoneNumber: document.getElementById('phoneNumber').value,
          initialRole: document.getElementById('initialRole').value,
          country: document.getElementById('country').value,
          state: document.getElementById('state').value,
          city: document.getElementById('city').value,
          password: pwd,
          confirmPassword: confirmPwd,
          termsAccepted: true,
          termsVersion: '2026.1'
        };

        try {
          const res = await fetch('/api/v1/auth/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
          });
          const data = await res.json();
          if (data.success) {
            sessionStorage.setItem('pending_uid', data.user.userId);
            sessionStorage.setItem('pending_dst', data.user.phoneNumber);
            window.location.href = '/verify-otp?userId=' + data.user.userId;
          } else {
            errBox.querySelector('div:last-child').innerText = data.error || 'Registration failed';
            errBox.style.display = 'block';
          }
        } catch (ex) {
          errBox.querySelector('div:last-child').innerText = ex.message;
          errBox.style.display = 'block';
        }
      }
    </script>
  `;
  return renderAuthShell('Create Madox Account', content);
}

export function renderOtpPage(): string {
  const content = `
    <div style="text-align: center; margin-bottom: 1.5rem;">
      <div style="color: var(--mx-brand-primary); margin-bottom: 0.5rem;">
        ${renderIcon('shield-check', { size: 40 })}
      </div>
      <h2 style="font-size: 1.5rem; font-weight: 800; color: var(--mx-text-heading); margin-bottom: 0.35rem;">Verify Your Account</h2>
      <p style="color: var(--mx-text-muted); font-size: 0.875rem;">
        Enter the 6-digit cryptographic verification code dispatched to your phone.
      </p>
    </div>

    <form id="otpForm" onsubmit="handleVerifyOtp(event)">
      ${renderOtpInputs('otp')}

      <div id="otpErr" style="display: none; margin-bottom: 1rem;">
        ${renderAlert({ tone: 'danger', message: '' })}
      </div>

      ${renderButton({
        label: 'Verify Code',
        type: 'submit',
        variant: 'primary',
        fullWidth: true,
        size: 'lg'
      })}
    </form>

    <div style="text-align: center; margin-top: 1.5rem; font-size: 0.875rem;">
      <button type="button" class="mx-btn mx-btn-link" onclick="handleResendOtp()">
        Resend Verification Code
      </button>
    </div>

    <script>
      function getOtpValue() {
        let code = '';
        for (let i = 0; i < 6; i++) {
          const el = document.getElementById('otp_' + i);
          code += el ? el.value : '';
        }
        return code;
      }

      function handleOtpInput(current, prefix, idx) {
        if (current.value.length >= 1 && idx < 5) {
          const next = document.getElementById(prefix + '_' + (idx + 1));
          if (next) next.focus();
        }
      }

      function handleOtpBackspace(event, current, prefix, idx) {
        if (event.key === 'Backspace' && current.value === '' && idx > 0) {
          const prev = document.getElementById(prefix + '_' + (idx - 1));
          if (prev) prev.focus();
        }
      }

      async function handleVerifyOtp(e) {
        e.preventDefault();
        const errBox = document.getElementById('otpErr');
        errBox.style.display = 'none';

        const urlParams = new URLSearchParams(window.location.search);
        const userId = urlParams.get('userId') || sessionStorage.getItem('pending_uid');
        const code = getOtpValue();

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
            errBox.querySelector('div:last-child').innerText = data.error || 'Verification failed';
            errBox.style.display = 'block';
          }
        } catch (ex) {
          errBox.querySelector('div:last-child').innerText = ex.message;
          errBox.style.display = 'block';
        }
      }

      async function handleResendOtp() {
        const urlParams = new URLSearchParams(window.location.search);
        const userId = urlParams.get('userId') || sessionStorage.getItem('pending_uid');
        const res = await fetch('/api/v1/auth/resend-otp', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ userId })
        });
        const data = await res.json();
        if (data.success) {
          alert('New verification code dispatched.');
        } else {
          alert('Error: ' + data.error);
        }
      }
    </script>
  `;
  return renderAuthShell('Verify OTP', content);
}

export function renderForgotPasswordPage(): string {
  const content = `
    <div style="margin-bottom: 1.5rem;">
      <h2 style="font-size: 1.6rem; font-weight: 800; color: var(--mx-text-heading); margin-bottom: 0.35rem;">Forgot Password</h2>
      <p style="color: var(--mx-text-muted); font-size: 0.875rem;">
        Enter your registered email address or phone number to receive secure Reset Password recovery instructions.
      </p>
    </div>

    <form id="forgotForm" onsubmit="handleForgot(event)">
      ${renderInput({
        id: 'identifier',
        label: 'Email Address or Phone Number',
        placeholder: 'e.g. user@domain.com or +234...',
        required: true
      })}

      <div id="forgotMsg" style="display: none; margin-bottom: 1rem;"></div>

      ${renderButton({
        id: 'forgotSubmitBtn',
        label: 'Send Recovery Instructions',
        type: 'submit',
        variant: 'primary',
        fullWidth: true,
        size: 'lg'
      })}
    </form>

    <div style="text-align: center; margin-top: 1.75rem; font-size: 0.875rem;">
      <a href="/login" style="font-weight: 600;">&larr; Return to Sign In</a>
    </div>

    <script>
      async function handleForgot(e) {
        e.preventDefault();
        const msg = document.getElementById('forgotMsg');
        const btn = document.getElementById('forgotSubmitBtn');
        msg.style.display = 'none';

        const identifier = document.getElementById('identifier').value.trim();
        if (!identifier) return;

        btn.disabled = true;
        btn.innerText = 'Processing Request...';

        try {
          const res = await fetch('/api/v1/auth/forgot-password', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ identifier })
          });
          const data = await res.json();
          if (data.success) {
            msg.innerHTML = '<div class="mx-alert mx-alert-success" role="alert">' +
              '<strong>Recovery Request Processed:</strong> ' +
              (data.message || 'If an account matches the information provided, recovery instructions will be sent.') +
              '<div style="margin-top: 0.5rem; font-size: 0.8rem; color: var(--mx-text-muted);">' +
              'Please check your email inbox or SMS notifications for your secure password reset link.' +
              '</div></div>';
            msg.style.display = 'block';
            document.getElementById('identifier').value = '';
          } else {
            msg.innerHTML = '<div class="mx-alert mx-alert-danger" role="alert">' + (data.error || 'Failed to process request.') + '</div>';
            msg.style.display = 'block';
          }
        } catch (ex) {
          msg.innerHTML = '<div class="mx-alert mx-alert-danger" role="alert">' + ex.message + '</div>';
          msg.style.display = 'block';
        } finally {
          btn.disabled = false;
          btn.innerText = 'Send Recovery Instructions';
        }
      }
    </script>
  `;
  return renderAuthShell('Forgot Password', content);
}

export function renderResetPasswordPage(options?: { token?: string }): string {
  const initialToken = options?.token || '';
  const tokenField = initialToken
    ? `<input type="hidden" id="token" value="${initialToken}">`
    : renderInput({
        id: 'token',
        label: 'Password Reset Token',
        placeholder: 'rst_...',
        required: true,
        helpText: 'Paste the reset token received via email or SMS notification.'
      });

  const content = `
    <div style="margin-bottom: 1.5rem;">
      <h2 style="font-size: 1.6rem; font-weight: 800; color: var(--mx-text-heading); margin-bottom: 0.35rem;">Set New Password</h2>
      <p style="color: var(--mx-text-muted); font-size: 0.875rem;">
        Choose a strong, unique password to protect your Madox transactions and account security.
      </p>
    </div>

    <form id="resetPasswordForm" onsubmit="handleResetPassword(event)">
      ${tokenField}

      ${renderPasswordInput({
        id: 'newPassword',
        label: 'New Password',
        required: true,
        helpText: 'Must contain at least 8 characters, one uppercase letter, one lowercase letter, and one number or special character.'
      })}

      ${renderPasswordInput({
        id: 'confirmPassword',
        label: 'Confirm New Password',
        required: true
      })}

      <div id="resetMsg" style="display: none; margin-bottom: 1rem;"></div>

      ${renderButton({
        id: 'resetSubmitBtn',
        label: 'Update Password & Sign In',
        type: 'submit',
        variant: 'primary',
        fullWidth: true,
        size: 'lg'
      })}
    </form>

    <div style="text-align: center; margin-top: 1.75rem; font-size: 0.875rem;">
      <a href="/login" style="font-weight: 600;">Return to Sign In</a>
    </div>

    <script>
      async function handleResetPassword(e) {
        e.preventDefault();
        const msg = document.getElementById('resetMsg');
        const btn = document.getElementById('resetSubmitBtn');
        msg.style.display = 'none';

        const token = document.getElementById('token').value.trim();
        const newPassword = document.getElementById('newPassword').value;
        const confirmPassword = document.getElementById('confirmPassword').value;

        if (newPassword !== confirmPassword) {
          msg.innerHTML = '<div class="mx-alert mx-alert-danger" role="alert">New password and confirmation do not match.</div>';
          msg.style.display = 'block';
          return;
        }

        btn.disabled = true;
        btn.innerText = 'Updating Password...';

        try {
          const res = await fetch('/api/v1/auth/reset-password', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ token, newPassword, confirmPassword })
          });
          const data = await res.json();
          if (data.success) {
            msg.innerHTML = '<div class="mx-alert mx-alert-success" role="alert">' +
              '<strong>Password Reset Successful!</strong> ' +
              (data.message || 'Your password has been changed. All previous sessions have been signed out.') +
              '<div style="margin-top: 0.5rem;"><a href="/login" class="mx-btn mx-btn-sm mx-btn-primary">Sign In Now &rarr;</a></div>' +
              '</div>';
            msg.style.display = 'block';
            document.getElementById('resetPasswordForm').reset();
            setTimeout(() => { window.location.href = '/login'; }, 2000);
          } else {
            msg.innerHTML = '<div class="mx-alert mx-alert-danger" role="alert">' + (data.error || 'Password reset failed.') + '</div>';
            msg.style.display = 'block';
          }
        } catch (ex) {
          msg.innerHTML = '<div class="mx-alert mx-alert-danger" role="alert">' + ex.message + '</div>';
          msg.style.display = 'block';
        } finally {
          btn.disabled = false;
          btn.innerText = 'Update Password & Sign In';
        }
      }
    </script>
  `;
  return renderAuthShell('Set New Password', content);
}

// ==========================================
// 6.7 PROGRESSIVE ONBOARDING WIZARD PAGE
// ==========================================
export function renderOnboardingPage(): string {
  const content = `
    <div class="onboarding-wizard mx-onboarding-wizard" style="margin-bottom: 2rem;">
      <div style="display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.5rem;">
        <span class="mx-badge mx-badge-success">STEP 3 OF 4</span>
        <span style="font-size: 0.8125rem; color: var(--mx-text-muted);">ACCOUNT VERIFIED</span>
      </div>
      <h2 style="font-size: 1.8rem; font-weight: 800; color: var(--mx-text-heading); margin-bottom: 0.5rem;">Complete Your Profile</h2>
      <p style="color: var(--mx-text-muted); font-size: 0.9375rem;">
        Configure your participant role, primary commodities, and organization context before entering your role dashboard.
      </p>
    </div>

    <!-- Step 1: Participant Identity Profile -->
    <div class="mx-card" style="margin-bottom: 1.5rem;">
      <h3 style="font-size: 1.15rem; font-weight: 700; margin-bottom: 1rem; display: flex; align-items: center; gap: 0.5rem;">
        ${renderIcon('leaf', { size: 20 })} 1. Agricultural Activity & Commodities
      </h3>

      <form id="profileOnboardingForm" onsubmit="handleProfileSubmit(event)">
        ${renderSelect({
          id: 'onboardParticipantType',
          label: 'Participant Classification',
          required: true,
          options: [
            { value: 'FARMER', label: 'Commercial / Smallholder Farmer' },
            { value: 'AGGREGATOR', label: 'Produce Aggregator & Buying Hub' },
            { value: 'BUYER', label: 'Industrial Processor / Off-Taker' },
            { value: 'SELLER', label: 'Agro-Dealer / Input Distributor' },
            { value: 'WAREHOUSE_OPERATOR', label: 'Licensed Warehouse / Silo Bin Operator' },
            { value: 'LOGISTICS_PROVIDER', label: 'Haulage / Transport Fleet' },
            { value: 'COOPERATIVE_MEMBER', label: 'Cooperative Society Member' }
          ]
        })}

        <div class="mx-form-group">
          <label class="mx-label"><span>Select Primary Commodities</span></label>
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.5rem; padding: 0.5rem; background: var(--mx-surface-muted); border-radius: var(--mx-radius-md);">
            <label class="mx-checkbox-label"><input type="checkbox" name="commodities" value="MAIZE" class="mx-checkbox" checked> <span>White / Yellow Maize</span></label>
            <label class="mx-checkbox-label"><input type="checkbox" name="commodities" value="SOYBEANS" class="mx-checkbox" checked> <span>Soybeans</span></label>
            <label class="mx-checkbox-label"><input type="checkbox" name="commodities" value="PADDY_RICE" class="mx-checkbox"> <span>Paddy Rice</span></label>
            <label class="mx-checkbox-label"><input type="checkbox" name="commodities" value="SORGHUM" class="mx-checkbox"> <span>Sorghum</span></label>
            <label class="mx-checkbox-label"><input type="checkbox" name="commodities" value="SESAME" class="mx-checkbox"> <span>Sesame Seeds</span></label>
            <label class="mx-checkbox-label"><input type="checkbox" name="commodities" value="COWPEA" class="mx-checkbox"> <span>Cowpea / Beans</span></label>
          </div>
        </div>

        ${renderInput({
          id: 'operatingLga',
          label: 'Primary Farming District / Operational LGA',
          placeholder: 'e.g. Zaria, Kaduna / Giwa / Dambatta',
          required: true
        })}

        <div id="profileOnboardMsg" style="display: none; margin-bottom: 1rem;"></div>

        ${renderButton({
          label: 'Save Profile & Continue',
          type: 'submit',
          variant: 'primary',
          size: 'md'
        })}
      </form>
    </div>

    <!-- Step 2: Organization Context (Optional / Progressive) -->
    <div class="mx-card" style="margin-bottom: 1.5rem;">
      <h3 style="font-size: 1.15rem; font-weight: 700; margin-bottom: 0.5rem; display: flex; align-items: center; gap: 0.5rem;">
        ${renderIcon('building', { size: 20 })} 2. Organization Association
      </h3>
      <p style="color: var(--mx-text-muted); font-size: 0.85rem; margin-bottom: 1.25rem;">
        Are you operating as part of a registered cooperative or agribusiness company?
      </p>

      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; margin-bottom: 1.25rem;">
        <button type="button" class="mx-btn mx-btn-outline" onclick="toggleOrgSection('create')" style="padding: 1rem; text-align: left; display: flex; flex-direction: column; align-items: flex-start; gap: 0.35rem;">
          <strong style="color: var(--mx-text-heading);">Register New Organization</strong>
          <span style="font-size: 0.8rem; color: var(--mx-text-muted);">Cooperative, Agribusiness or Off-Taker</span>
        </button>
        <button type="button" class="mx-btn mx-btn-outline" onclick="toggleOrgSection('invite')" style="padding: 1rem; text-align: left; display: flex; flex-direction: column; align-items: flex-start; gap: 0.35rem;">
          <strong style="color: var(--mx-text-heading);">Join With Invitation Token</strong>
          <span style="font-size: 0.8rem; color: var(--mx-text-muted);">Link account to an existing organization</span>
        </button>
      </div>

      <!-- Create Org Sub-form -->
      <div id="createOrgSection" style="display: none; padding: 1rem; background: var(--mx-surface-muted); border-radius: var(--mx-radius-md); margin-bottom: 1rem;">
        <h4 style="margin-bottom: 0.75rem;">New Organization Details</h4>
        <form id="createOrgForm" onsubmit="handleOrgCreate(event)">
          ${renderInput({ id: 'orgName', label: 'Legal Organization Name', placeholder: 'e.g. Zaria Central Cooperative Ltd', required: true })}
          ${renderSelect({
            id: 'orgType',
            label: 'Organization Entity Type',
            options: [
              { value: 'COOPERATIVE', label: 'Agricultural Cooperative Society' },
              { value: 'AGRIBUSINESS', label: 'Agribusiness Commercial Enterprise' },
              { value: 'OFF_TAKER', label: 'Industrial Off-Taker / Grain Mill' },
              { value: 'NGO', label: 'Development Programme / NGO' }
            ]
          })}
          ${renderInput({ id: 'orgRegNo', label: 'Registration / CAC Number', placeholder: 'RC / CAC / COO-...' })}
          ${renderButton({ label: 'Register Organization & Set as Executive', type: 'submit', variant: 'primary', size: 'sm' })}
        </form>
      </div>

      <!-- Accept Invite Sub-form -->
      <div id="acceptInviteSection" style="display: none; padding: 1rem; background: var(--mx-surface-muted); border-radius: var(--mx-radius-md); margin-bottom: 1rem;">
        <h4 style="margin-bottom: 0.75rem;">Enter Invitation Token</h4>
        <form id="acceptInviteForm" onsubmit="handleInviteAccept(event)">
          ${renderInput({ id: 'inviteToken', label: 'Invitation Token', placeholder: 'inv_...', required: true })}
          ${renderButton({ label: 'Join Organization', type: 'submit', variant: 'primary', size: 'sm' })}
        </form>
      </div>

      <div id="orgOnboardMsg" style="display: none; margin-bottom: 1rem;"></div>
    </div>

    <!-- Final Launch Bar -->
    <div style="display: flex; justify-content: space-between; align-items: center; padding-top: 1rem;">
      <a href="/dashboard" class="mx-btn mx-btn-ghost" style="color: var(--mx-text-muted);">
        Skip and continue as Independent Participant &rarr;
      </a>
      ${renderButton({
        label: 'Launch Role Dashboard',
        href: '/dashboard',
        variant: 'accent',
        size: 'lg',
        icon: 'arrow-right',
        iconPosition: 'right'
      })}
    </div>

    <script>
      function toggleOrgSection(type) {
        document.getElementById('createOrgSection').style.display = type === 'create' ? 'block' : 'none';
        document.getElementById('acceptInviteSection').style.display = type === 'invite' ? 'block' : 'none';
      }

      async function handleProfileSubmit(e) {
        e.preventDefault();
        const msg = document.getElementById('profileOnboardMsg');
        msg.style.display = 'none';

        const participantType = document.getElementById('onboardParticipantType').value;
        const operatingLgaOrDistrict = document.getElementById('operatingLga').value;
        const commodityBoxes = document.querySelectorAll('input[name="commodities"]:checked');
        const primaryCommodities = Array.from(commodityBoxes).map(b => b.value);

        try {
          const token = localStorage.getItem('matip_token');
          const res = await fetch('/api/v1/onboarding/profile', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': token ? ('Bearer ' + token) : ''
            },
            body: JSON.stringify({ participantType, operatingLgaOrDistrict, primaryCommodities })
          });
          const data = await res.json();
          if (data.success) {
            msg.innerHTML = '<div class="mx-alert mx-alert-success">Participant profile successfully saved!</div>';
            msg.style.display = 'block';
          } else {
            msg.innerHTML = '<div class="mx-alert mx-alert-danger">' + data.error + '</div>';
            msg.style.display = 'block';
          }
        } catch (ex) {
          msg.innerHTML = '<div class="mx-alert mx-alert-danger">' + ex.message + '</div>';
          msg.style.display = 'block';
        }
      }

      async function handleOrgCreate(e) {
        e.preventDefault();
        const msg = document.getElementById('orgOnboardMsg');
        msg.style.display = 'none';

        const legalName = document.getElementById('orgName').value;
        const orgType = document.getElementById('orgType').value;
        const registrationNumber = document.getElementById('orgRegNo').value;

        try {
          const token = localStorage.getItem('matip_token');
          const res = await fetch('/api/v1/onboarding/organization', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': token ? ('Bearer ' + token) : ''
            },
            body: JSON.stringify({ legalName, orgType, registrationNumber, country: 'Nigeria', stateProvince: 'Kaduna' })
          });
          const data = await res.json();
          if (data.success) {
            msg.innerHTML = '<div class="mx-alert mx-alert-success">Organization created! You are designated as Executive Member.</div>';
            msg.style.display = 'block';
            document.getElementById('createOrgSection').style.display = 'none';
          } else {
            msg.innerHTML = '<div class="mx-alert mx-alert-danger">' + data.error + '</div>';
            msg.style.display = 'block';
          }
        } catch (ex) {
          msg.innerHTML = '<div class="mx-alert mx-alert-danger">' + ex.message + '</div>';
          msg.style.display = 'block';
        }
      }

      async function handleInviteAccept(e) {
        e.preventDefault();
        const msg = document.getElementById('orgOnboardMsg');
        msg.style.display = 'none';

        const invitationToken = document.getElementById('inviteToken').value;

        try {
          const token = localStorage.getItem('matip_token');
          const res = await fetch('/api/v1/onboarding/accept-invite', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': token ? ('Bearer ' + token) : ''
            },
            body: JSON.stringify({ invitationToken })
          });
          const data = await res.json();
          if (data.success) {
            msg.innerHTML = '<div class="mx-alert mx-alert-success">Successfully joined organization!</div>';
            msg.style.display = 'block';
            document.getElementById('acceptInviteSection').style.display = 'none';
          } else {
            msg.innerHTML = '<div class="mx-alert mx-alert-danger">' + data.error + '</div>';
            msg.style.display = 'block';
          }
        } catch (ex) {
          msg.innerHTML = '<div class="mx-alert mx-alert-danger">' + ex.message + '</div>';
          msg.style.display = 'block';
        }
      }
    </script>
  `;
  return renderAuthShell('Complete Onboarding', content);
}
