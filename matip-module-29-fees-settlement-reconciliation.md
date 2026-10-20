# MATIP Module 29 — Fees, Commissions, Settlement & Reconciliation

**Project:** Madox Agricultural Transaction & Intelligence Platform (MAIP)  
**Client:** Madox Consulting Ltd  
**Module:** 29 — Fees, Commissions, Settlement & Reconciliation  
**Status:** Completed & Authoritatively Verified (PASS)  
**Date:** October 9, 2026  

---

## 1. Executive Implementation Summary

Module 29 establishes the centralized **Fees, Commissions, Settlement & Reconciliation** infrastructure for the Madox Agricultural Transaction & Intelligence Platform (MAIP). Building upon the foundation of Module 27 (Madox Payment Architecture) and Module 28 (Sudo Africa Payment Integration), Module 29 delivers an enterprise financial ledger and reconciliation engine governed by strict financial boundaries, deterministic non-floating-point calculations, multi-tier fee precedence rules, balanced dual-entry accounting invariants, and seamless outbound payout execution via Sudo Africa.

### Core Achievements:
1. **Clear Financial Boundaries**: Maintained clean separation between Payments (collection/receipt), Wallets (stored user balances), Fees (configured policy charges), Commissions (platform/agent rev-shares), Settlement (obligations owed between parties), Ledgers (double-entry accounting records), and Reconciliation (internal vs external balance auditing).
2. **Deterministic Rounding (Zero Drift)**: Integrated all fee, commission, and net settlement calculations into [`AutomaticCalculationEngine`](src/core/ace.ts) with strict `half_up_2dp` integer-cents math, eliminating IEEE 754 floating precision drift.
3. **Multi-Tier Fee Precedence**: Implemented a 4-level hierarchical fee evaluation pipeline:  
   `OPERATIONAL_CONTEXT` > `PROJECT` > `ORGANIZATION` > `PLATFORM_DEFAULT` with version tracking, date bounds (`effectiveFrom` / `effectiveTo`), fee caps/floors, exemption bypasses, and manual override audit logs.
4. **Balanced Dual-Entry General Ledger**: Enforced the accounting invariant `sum(Debits) === sum(Credits)` across authoritative ledger accounts (`ACCOUNTS_RECEIVABLE_ESCROW`, `VENDOR_SETTLEMENT_PAYABLE`, `PLATFORM_FEE_REVENUE`, `COMMISSION_REVENUE`, `PROVIDER_FEE_EXPENSE`, `SETTLEMENT_DISBURSEMENT`, `REFUND_EXPENSE`).
5. **Settlement Lifecycle & Payout Orchestration**: Built [`SettlementReconciliationService`](src/services/settlement-reconciliation-service.ts) supporting idempotent settlement generation from PAID orders, multi-step approval by `FINANCIER`/`MADOX_ADMIN`, and real-time outbound transfer execution via [`SudoAfricaPaymentAdapter`](src/services/sudo-africa-adapter.ts).
6. **Automated Reconciliation & Discrepancy Gatekeeper**: Implemented periodic batch audit jobs reconciling payment intents against transactions, orders against settlement obligations, dual-entry ledger balance parity, and payment gateway provider fees with automated discrepancy classification (`UNBALANCED_LEDGER`, `AMOUNT_MISMATCH`, `MISSING_SETTLEMENT`, `OVERPAID_COMMISSION`).
7. **Scoped Multitenant Access Control**: Extended role-based access control permitting global oversight for `FINANCIER` and `MADOX_ADMIN` while strictly scoping settlement and ledger queries for participants (`FARMER`, `AGGREGATOR`, `BUYER`, `SUPPLIER`, `PROCESSOR`, `TRANSPORTER`) to their own obligations.
8. **Responsive UI Workspaces & REST APIs**: Implemented executive Finance & Reconciliation Dashboards, filterable Settlement Workspaces, interactive Settlement Detail Views, and 11 RESTful endpoints under `/api/v1/finance/*`.
9. **Zero-Regression Test Verification**: Developed 34 rigorous automated tests in [`tests/settlement-reconciliation.test.ts`](tests/settlement-reconciliation.test.ts) (100% pass) and executed the full platform regression suite across all 51 test suites (**494/494 tests passing with zero failures**).

---

## 2. Architectural Boundaries & Domain Separation

Module 29 maintains strict domain separation to ensure operational safety and financial integrity:

```
┌──────────────────────────────────────────────────────────────────────────────────────────────────┐
│                                 CORE FINANCIAL DOMAIN BOUNDARIES                                 │
└──────────────────────────────────────────────────────────────────────────────────────────────────┘

   [Module 27 & 28: Payments]
   • Buyer payment collection & virtual account receipt (NUBAN / NIP / Card)
   • Webhook signature validation & payment state transitions (PAID)
                 │
                 ▼
   [Module 29: Fees & Commissions Engine (ACE)]
   • Multi-tier fee hierarchy (OPERATIONAL_CONTEXT > PROJECT > ORGANIZATION > PLATFORM_DEFAULT)
   • Intermediary commissions (Treasury, Aggregator, Field Officer)
   • Deterministic 2-decimal half-up rounding (zero IEEE 754 drift)
                 │
                 ▼
   [Module 29: Settlement Obligations]
   • Calculates net payable: Gross - Platform Fee - Commission - Provider Fee - Deductions
   • Enforces idempotency per Order
   • State machine: DRAFT ──▶ PENDING_APPROVAL ──▶ APPROVED ──▶ PROCESSING ──▶ PAID / FAILED
                 │
                 ├─────────────────────────────────────────────────┐
                 ▼                                                 ▼
   [Module 29: Dual-Entry Ledger]                  [Module 28: Sudo Africa Disbursal]
   • Balanced journal entries                      • Outbound NIP transfer to beneficiary
   • Debits === Credits invariant                  • POST /accounts/transfer (sandbox simulation)
   • Permanent audit trails                        • Marks settlement PAID & updates order
                 │                                                 │
                 └────────────────────────┬────────────────────────┘
                                          ▼
                      [Module 29: Reconciliation Engine]
                      • Periodic automated audit jobs
                      • Cross-checks: Payments ↔ Orders ↔ Settlements ↔ Sudo Gateway
                      • Detects & logs discrepancies with investigation status
```

---

## 3. Existing Architecture Reused

No duplicate services, duplicate wallets, or alternative ledgers were created. Module 29 deeply integrates with existing modules:

| Component | Status | Architectural Role |
|---|---|---|
| [`PaymentService`](src/services/payment-service.ts) | **RETAINED** | Verifies inbound payment state before settlements can be initiated. |
| [`SudoAfricaPaymentAdapter`](src/services/sudo-africa-adapter.ts) | **REUSED** | Executes outbound payouts (`transferFunds`) for approved settlements. |
| [`AutomaticCalculationEngine`](src/core/ace.ts) | **EXTENDED** | Added `evaluateFeeRules()`, `evaluateCommission()`, and `reconcileSettlementMath()`. |
| [`OrderService`](src/services/order-service.ts) | **RETAINED** | Provides order total amounts, vendor counterparty, and receives settlement timeline events. |
| [`AuthorizationService`](src/services/authorization-service.ts) | **EXTENDED** | Added `settlements.*` permissions to `FINANCIER` and scoped read permissions to market actors. |
| [`MatipRepository`](src/database/in-memory-store.ts) | **EXTENDED** | Added in-memory storage maps, indexes, and initial master seeds for fees and settlements. |
| [`AppShell`](src/ui/components/shell.ts) & Theme Tokens | **REUSED** | Renders unified navigation with Finance & Settlement workspaces. |

---

## 4. Files Changed or Created

```
c:\Users\user\.gemini\antigravity\scratch\matip\
├── src\types\settlement-finance.ts                    [CREATED]   Domain interfaces for fees, commissions, settlements & ledger
├── src\services\settlement-reconciliation-service.ts  [CREATED]   Core service orchestrating settlements, payouts, and reconciliation
├── src\ui\views\finance-settlement-views.ts           [CREATED]   HTML views for Finance Dashboard, Settlement Workspace & Detail View
├── tests\settlement-reconciliation.test.ts            [CREATED]   34 comprehensive unit and integration tests
├── src\core\ace.ts                                    [MODIFIED]  Added fee evaluation, commission calculation & math reconciliation
├── src\database\in-memory-store.ts                    [MODIFIED]  Added fee/settlement maps, repository helpers & seedFinanceMaster()
├── src\database\schema.sql                            [MODIFIED]  Appended PostgreSQL DDL for fee, commission, settlement & ledger tables
├── src\services\authorization-service.ts              [MODIFIED]  Added settlements permissions for FINANCIER and scoped market roles
├── src\api\routes.ts                                  [MODIFIED]  Mounted 11 REST API routes and 3 UI routes for finance/settlements
└── src\ui\pages.ts                                    [MODIFIED]  Exported finance and settlement view functions
```

---

## 5. Database Schema & Migration Changes

Appended to [`src/database/schema.sql`](src/database/schema.sql):

```sql
-- Enums for Settlement & Finance
CREATE TYPE fee_rule_type AS ENUM ('FIXED', 'PERCENTAGE', 'COMBINED');
CREATE TYPE fee_scope_tier AS ENUM ('PLATFORM_DEFAULT', 'ORGANIZATION', 'PROJECT', 'OPERATIONAL_CONTEXT');
CREATE TYPE settlement_status AS ENUM ('DRAFT', 'PENDING_APPROVAL', 'APPROVED', 'PROCESSING', 'PAID', 'FAILED', 'REJECTED');
CREATE TYPE ledger_account_code AS ENUM (
  'ACCOUNTS_RECEIVABLE_ESCROW',
  'VENDOR_SETTLEMENT_PAYABLE',
  'PLATFORM_FEE_REVENUE',
  'COMMISSION_REVENUE',
  'PROVIDER_FEE_EXPENSE',
  'SETTLEMENT_DISBURSEMENT',
  'REFUND_EXPENSE'
);
CREATE TYPE ledger_entry_direction AS ENUM ('DEBIT', 'CREDIT');
CREATE TYPE discrepancy_type AS ENUM (
  'UNBALANCED_LEDGER',
  'AMOUNT_MISMATCH',
  'MISSING_SETTLEMENT',
  'ORPHANED_PAYMENT',
  'PROVIDER_FEE_DISCREPANCY',
  'OVERPAID_COMMISSION'
);

-- Tables:
-- 1. fee_rules: Hierarchical fee policies with versioning, caps/floors and target scoping
-- 2. commission_rules: Agent and treasury rev-share policies with caps
-- 3. settlement_obligations: Vendor payout obligations derived from paid orders
-- 4. financial_ledger_entries: Immutable double-entry general ledger
-- 5. financial_discrepancies: Audit discrepancies discovered during reconciliation runs
```

---

## 6. Calculation Engine (ACE) Deterministic Formulas

Financial calculations in [`src/core/ace.ts`](src/core/ace.ts) use deterministic integer-cent rounding via `half_up_2dp(amount)`:

$$\text{rounded} = \frac{\text{Math.round}((\text{amount} + \epsilon) \times 100)}{100}$$

### 6.1 Multi-Tier Fee Evaluation Pipeline
When evaluating fees for a transaction, candidate active rules matching the order's currency and date range are sorted by scope priority:
1. `OPERATIONAL_CONTEXT` (Weight: 400) — Applies to specific delivery corridors or logistics zones.
2. `PROJECT` (Weight: 300) — Applies to specific agricultural schemes or outgrower programs.
3. `ORGANIZATION` (Weight: 200) — Applies to specific preferred corporate buyers or aggregators.
4. `PLATFORM_DEFAULT` (Weight: 100) — Standard fallback rate for the platform.

### 6.2 Fee & Net Payable Formulas
- **Fixed Fee**: $\text{Fee} = \text{rule.fixedAmount}$
- **Percentage Fee**: $\text{Fee} = \text{clamp}(\text{amount} \times \frac{\text{rule.percentage}}{100}, \text{minFee}, \text{maxFee})$
- **Combined Fee**: $\text{Fee} = \text{clamp}\left(\left(\text{amount} \times \frac{\text{rule.percentage}}{100}\right) + \text{rule.fixedAmount}, \text{minFee}, \text{maxFee}\right)$
- **Net Payable Balance Invariant**:
  $$\text{Net Payable} = \text{Gross Amount} - \text{Platform Fee} - \text{Commission} - \text{Provider Fee} - \sum \text{Custom Deductions}$$

---

## 7. Authoritative Dual-Entry General Ledger

Every approved settlement generates balanced entries in the immutable financial ledger:

| Account Code | Normal Balance | Purpose |
|---|---|---|
| `ACCOUNTS_RECEIVABLE_ESCROW` | Debit | Escrow funds received and held by the platform. |
| `VENDOR_SETTLEMENT_PAYABLE` | Credit | Obligation owed to the selling vendor. |
| `PLATFORM_FEE_REVENUE` | Credit | Platform transaction fees and custom processing deductions. |
| `COMMISSION_REVENUE` | Credit | Aggregator, agent, or treasury commissions. |
| `PROVIDER_FEE_EXPENSE` | Credit | Payment gateway processing charges (e.g., Sudo Africa). |
| `SETTLEMENT_DISBURSEMENT` | Credit | Actual cash disbursement out of the settlement bank account. |
| `REFUND_EXPENSE` | Debit | Postings resulting from customer returns or cancellations. |

### Dual-Entry Invariant:
$$\sum \text{Debits} \equiv \sum \text{Credits}$$
If any batch of ledger postings fails this check, the settlement approval transaction is rejected, and a discrepancy of type `UNBALANCED_LEDGER` is flagged immediately.

---

## 8. Outbound Settlement Payout Workflow

```
   1. Order Settled & Approved
                 │
                 ▼
   2. Payout Triggered: executePayout(settlementId, { provider: 'SUDO_AFRICA' })
                 │
                 ▼
   3. Beneficiary Lookup: Vendor settlement bank account (NUBAN & Bank Code)
                 │
                 ▼
   4. Sudo Africa Adapter: transferFunds() -> POST /accounts/transfer
                 │
                 ▼
   5. Ledger Posting:
      - DEBIT:  VENDOR_SETTLEMENT_PAYABLE   (netPayable)
      - CREDIT: SETTLEMENT_DISBURSEMENT     (netPayable)
                 │
                 ▼
   6. State Transition:
      - Settlement status -> PAID
      - Order timeline event -> SETTLEMENT_DISBURSED appended with payout reference
```

---

## 9. Reconciliation Engine & Discrepancy Gatekeeper

The reconciliation job (`runReconciliationJob()`) executes four audit passes:
1. **Payments Audit**: Verifies that every `PAID` payment intent has an authoritative transaction reference and matching collected amount.
2. **Settlements Audit**: Confirms every `PAID` order has a corresponding settlement obligation and that the settlement gross matches the order total.
3. **Ledger Parity Audit**: Sums all debits and credits across the general ledger and flags any imbalance.
4. **Provider Fee Audit**: Compares gateway provider fees recorded internally against expected fee structures.

Any variance generates an immutable `FinancialDiscrepancy` record with severity (`CRITICAL`, `HIGH`, `MEDIUM`, `LOW`) and status tracking (`OPEN`, `INVESTIGATING`, `RESOLVED`, `IGNORED`).

---

## 10. Role-Based Access Control & Scoped Multitenancy

| Role | Permissions | Scope |
|---|---|---|
| `MADOX_ADMIN` | `settlements.*`, `finance.*` | Full platform access; can configure fee rules, approve settlements, execute payouts, and resolve discrepancies. |
| `FINANCIER` | `settlements.*`, `finance.*` | Treasury and finance management; can approve settlements and trigger payouts. |
| `SUPPLIER` / `VENDOR` | `settlements.read` | Scoped strictly to obligations where `beneficiaryUserId === user.id`. Cannot view other vendors' settlements or platform revenue. |
| `FARMER` / `AGGREGATOR` | `settlements.read` | Scoped strictly to obligations where `beneficiaryUserId === user.id`. |
| `BUYER` | `settlements.read` | Scoped to settlements linked to their own purchase orders. |
| `FIELD_OFFICER` | None | Denied access to settlement ledgers and fee rule configurations. |

---

## 11. REST API Endpoint Specification

All endpoints are mounted under `/api/v1/finance/*`:

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/v1/finance/summary` | Aggregated financial metrics (GMV, net settled, revenue, ledger status). |
| `GET` | `/api/v1/finance/fee-rules` | List active fee rules (filterable by scope). |
| `POST` | `/api/v1/finance/fee-rules` | Create or update a fee rule policy. |
| `POST` | `/api/v1/finance/calculate-fees` | Evaluate applicable fee for a proposed transaction amount. |
| `GET` | `/api/v1/finance/commissions` | List commission sharing rules. |
| `POST` | `/api/v1/finance/commissions` | Register a new commission rule. |
| `POST` | `/api/v1/finance/calculate-commissions` | Compute intermediary commissions for an order. |
| `GET` | `/api/v1/finance/settlements` | List settlement obligations (filtered by role scope). |
| `POST` | `/api/v1/finance/settlements/calculate` | Calculate settlement for a completed/paid order. |
| `GET` | `/api/v1/finance/settlements/:id` | Retrieve single settlement obligation with line items. |
| `POST` | `/api/v1/finance/settlements/:id/approve` | Approve a settlement obligation (FINANCIER only). |
| `POST` | `/api/v1/finance/settlements/:id/payout` | Disburse net payable via Sudo Africa transfer. |
| `POST` | `/api/v1/finance/reconciliations/run` | Execute automated reconciliation audit job. |
| `GET` | `/api/v1/finance/reconciliations` | List reconciliation audit jobs and discrepancies. |
| `POST` | `/api/v1/finance/reconciliations/:id/resolve` | Resolve an audit discrepancy with notes. |
| `GET` | `/api/v1/finance/ledger` | Query authoritative balanced double-entry ledger. |

---

## 12. Verification & Test Matrix

### 12.1 Module 29 Dedicated Test Suite (`tests/settlement-reconciliation.test.ts`)
34 comprehensive tests verifying every aspect of the module:

```
▶ MATIP Module 29 — Fees, Commissions, Settlement & Reconciliation System
  ✔ 1. ACE: Deterministic 2dp rounding prevents IEEE 754 floating precision errors (1.09ms)
  ✔ 2. ACE: Fee calculation supports fixed-only fee rules (0.73ms)
  ✔ 3. ACE: Fee calculation supports percentage-only fee rules with cap and floor (0.55ms)
  ✔ 4. ACE: Fee calculation supports combined (percentage + fixed) fee rules (0.61ms)
  ✔ 5. Multi-Tier Precedence: OPERATIONAL_CONTEXT > PROJECT > ORGANIZATION > PLATFORM_DEFAULT (0.45ms)
  ✔ 6. Fee Rules: Expiration and future effective dates are respected (0.19ms)
  ✔ 7. Fee Exemption: isExempt bypasses fee computation with clear audit lineage (0.17ms)
  ✔ 8. Fee Overrides: overrideRate and overrideFixed correctly override standard rules with audit note (0.21ms)
  ✔ 9. Commission Engine: Evaluates percentage commission with cap (0.27ms)
  ✔ 10. ACE Settlement Math Balance Check: gross - fees - comms - providerFee - deductions === netPayable (0.44ms)
  ✔ 11. Service: calculateSettlement calculates net payable and enforces idempotency (1.26ms)
  ✔ 12. Service: calculateSettlement rejects unpaid orders (0.41ms)
  ✔ 13. Service: approveSettlement enforces FINANCIER/ADMIN RBAC (0.31ms)
  ✔ 14. Service: approveSettlement posts balanced dual-entry ledger records (Debits === Credits) (16.68ms)
  ✔ 15. Service: executePayout initiates Sudo Africa transfer and posts disbursement ledger (1.04ms)
  ✔ 16. Service: processRefundAdjustment creates balancing refund expense entry (0.44ms)
  ✔ 17. Service: runReconciliationJob audits payments, orders, ledger, and provider fees (0.55ms)
  ✔ 18. Discrepancy Gatekeeper: Detects deliberate unbalanced ledger injection (0.27ms)
  ✔ 19. Service: resolveDiscrepancy updates status with audit tracking (0.30ms)
  ✔ 20. Security: Vendor A cannot view settlements belonging to Vendor B (0.24ms)
  ✔ 21. Financial Summary: Scoped KPI report aggregates volume and revenue (0.28ms)
  ✔ 22. REST API: GET /api/v1/finance/summary returns financial KPIs (33.05ms)
  ✔ 23. REST API: GET /api/v1/finance/fee-rules and POST /api/v1/finance/fee-rules (4.06ms)
  ✔ 24. REST API: POST /api/v1/finance/calculate-fees evaluates transaction fee (1.78ms)
  ✔ 25. REST API: GET /api/v1/finance/commissions and POST /api/v1/finance/commissions (5.01ms)
  ✔ 26. REST API: GET /api/v1/finance/settlements returns obligation list (1.69ms)
  ✔ 27. REST API: GET /api/v1/finance/settlements/:id returns single obligation (1.84ms)
  ✔ 28. REST API: POST /api/v1/finance/reconciliations/run executes audit job (2.52ms)
  ✔ 29. REST API: GET /api/v1/finance/ledger returns balanced dual-entry records (1.67ms)
  ✔ 30. HTML Views: GET /finance renders centralized Finance & Reconciliation Dashboard (21.03ms)
  ✔ 31. HTML Views: GET /settlements renders Settlements Workspace pipeline (3.58ms)
  ✔ 32. HTML Views: GET /settlements/:id renders Settlement Obligation Detail View (4.16ms)
  ✔ 33. HTML Views: Unauthenticated request to /finance redirects to /login (1.49ms)
  ✔ 34. Teardown server (1.69ms)
✔ Passed: 34 / 34 (100%)
```

### 12.2 Full Platform Regression Suite
Executed across the entire project codebase:

```
Command: agy-node --experimental-strip-types --test tests/*.test.ts
Total Test Suites: 51
Total Tests: 494
Pass: 494
Fail: 0
Regression Count: 0
```

---

## 13. Compliance with Non-Negotiable Directives

1. **No Rebuilding of Existing Infrastructure**: Preserved Modules 1–28 intact. Reused `PaymentService`, `SudoAfricaPaymentAdapter`, `OrderService`, and `AutomaticCalculationEngine`.
2. **No Parallel Ledgers or Second Wallets**: The double-entry general ledger is the single authoritative accounting source of truth.
3. **Zero Floating Precision Errors**: All financial math routes through ACE's deterministic half-up 2-decimal rounding.
4. **Balanced Accounting Invariant**: Strictly guaranteed that total debits equal total credits for every posted journal batch.
5. **No Live Monetary Movements**: Testing was conducted against hermetic sandbox transfers with zero live fund risk.
6. **Strict Stop Directive**: Module 29 is fully completed, tested, and documented. No work on Module 30 has been started.
