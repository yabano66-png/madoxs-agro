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
      <div style="display: flex; align-items: center; gap: 0.75rem;">
        ${renderIcon('leaf', { size: 30 })}
        <span style="font-size: 1.35rem; font-weight: 800; letter-spacing: -0.02em;">MADOX <span>AGRICULTURE</span></span>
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

      <div style="font-size: 0.8125rem; color: #64748b; border-top: 1px solid rgba(255,255,255,0.1); padding-top: 1.5rem;">
        &copy; 2026 Madox Consulting Ltd. All Rights Reserved. Cryptographic SHA-256 audit ledger active.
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
            errBox.querySelector('div:last-child').innerText = data.error || 'Authentication failed';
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

export function renderRegisterPage(): string {
  const content = `
    <div style="margin-bottom: 1.5rem;">
      <h2 style="font-size: 1.6rem; font-weight: 800; color: var(--mx-text-heading); margin-bottom: 0.35rem;">Register Account</h2>
      <p style="color: var(--mx-text-muted); font-size: 0.875rem;">Join the shared agricultural transaction & intelligence network.</p>
    </div>

    <form id="regForm" onsubmit="handleRegister(event)">
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem;">
        ${renderInput({ id: 'firstName', label: 'First Name', required: true })}
        ${renderInput({ id: 'lastName', label: 'Last Name', required: true })}
      </div>

      ${renderInput({ id: 'email', label: 'Email Address', type: 'email', placeholder: 'name@domain.com', required: true })}
      ${renderInput({ id: 'phoneNumber', label: 'Phone Number', placeholder: '+234...', required: true })}

      ${renderSelect({
        id: 'initialRole',
        label: 'Primary Agricultural Role',
        required: true,
        options: [
          { value: 'FARMER', label: 'Smallholder / Commercial Farmer' },
          { value: 'AGGREGATOR', label: 'Aggregator / Buying Agent' },
          { value: 'BUYER', label: 'Institutional Off-Taker / Processor' },
          { value: 'WAREHOUSEMAN', label: 'Warehouse & Silo Operator' },
          { value: 'TRANSPORTER', label: 'Logistics / Fleet Transporter' },
          { value: 'COOPERATIVE', label: 'Farmer Cooperative Society' },
          { value: 'FINANCIER', label: 'Bank / Agricultural Financier' }
        ]
      })}

      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem;">
        ${renderInput({ id: 'state', label: 'State / Province', placeholder: 'Kaduna', required: true })}
        ${renderInput({ id: 'city', label: 'LGA / City', placeholder: 'Zaria', required: true })}
      </div>

      <input type="hidden" id="country" value="Nigeria">

      ${renderPasswordInput({ id: 'password', label: 'Password (min. 8 characters)', required: true })}

      <div id="regErr" style="display: none; margin-bottom: 1rem;">
        ${renderAlert({ tone: 'danger', message: '' })}
      </div>

      ${renderButton({
        label: 'Create Account & Send OTP',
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

        const payload = {
          firstName: document.getElementById('firstName').value,
          lastName: document.getElementById('lastName').value,
          email: document.getElementById('email').value,
          phoneNumber: document.getElementById('phoneNumber').value,
          initialRole: document.getElementById('initialRole').value,
          state: document.getElementById('state').value,
          city: document.getElementById('city').value,
          country: 'Nigeria',
          password: document.getElementById('password').value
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
  return renderAuthShell('Register Account', content);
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
      <h2 style="font-size: 1.6rem; font-weight: 800; color: var(--mx-text-heading); margin-bottom: 0.35rem;">Reset Password</h2>
      <p style="color: var(--mx-text-muted); font-size: 0.875rem;">Enter your email or phone to receive a secure reset token.</p>
    </div>

    <form id="forgotForm" onsubmit="handleForgot(event)">
      ${renderInput({
        id: 'identifier',
        label: 'Email or Phone Number',
        placeholder: 'e.g. user@domain.com or +234...',
        required: true
      })}

      <div id="forgotMsg" style="display: none; margin-bottom: 1rem;"></div>

      ${renderButton({
        label: 'Send Reset Link',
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
      async function handleForgot(e) {
        e.preventDefault();
        const msg = document.getElementById('forgotMsg');
        msg.style.display = 'none';

        const identifier = document.getElementById('identifier').value;
        try {
          const res = await fetch('/api/v1/auth/forgot-password', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ identifier })
          });
          const data = await res.json();
          if (data.success) {
            msg.innerHTML = '<div class="mx-alert mx-alert-success">Reset token generated: <strong>' + data.resetToken + '</strong> (Valid 30 mins)</div>';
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
    </script>
  `;
  return renderAuthShell('Reset Password', content);
}
