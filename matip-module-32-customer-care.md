# MATIP Module 32 — Customer Care & Ticketing Architecture Report

**Project:** Madox Agricultural Transaction & Intelligence Platform (MAIP / MATIP)  
**Company:** Madox Consulting Ltd  
**Workspace:** `c:\Users\user\.gemini\antigravity\scratch\matip`  
**Previous Module:** Module 31 — Financing, Grants & Capital Access  
**Current Module:** Module 32 — Customer Care & Ticketing  
**Status:** COMPLETE & VERIFIED (37/37 Module 32 Tests Passing, 594/594 Platform-Wide Tests Passing)  
**Directive:** Inspect → Implement → Test → Verify → Document → Stop cleanly

---

## 1. Executive Summary & Baseline Verification

Module 32 establishes the **Centralized Customer Care & Ticketing Architecture** for the Madox Agricultural Transaction & Intelligence Platform (MAIP / MATIP). It provides an enterprise, provider-independent, end-to-end support desk and dispute resolution system connecting agricultural participants (smallholder farmers, aggregators, corporate buyers, agro-input suppliers, processors, logistics transporters, and warehouse operators) directly with authorized customer care officers, operational specialists, and platform administrators.

### Baseline Audit of Modules 1–31
Prior to code execution, existing implementations across Modules 1–31 were inspected:
- **Module 27 & 28 (Payments & Sudo Africa):** Confirmed active payment intent models, idempotent verification, multi-rail adapters, and webhooks. Support tickets link directly to authoritative `PaymentIntent` and `PaymentTransaction` records without mutating ledgers.
- **Module 29 & 30 (Fees, Settlement & Finance Panel):** Confirmed fee calculation engines, reconciliation variance ledgers, and financial role workspaces. Tickets addressing fee disputes integrate with finance support desks.
- **Module 31 (Financing, Grants & Capital Access):** Confirmed financing readiness scoring (FRI), grant applications, and facility portfolios. Support queries concerning facility applications route directly to `FINANCE_SUPPORT`.
- **Identity & RBAC:** Permissions `tickets.*` (`create`, `read`, `reply`, `reopen`, `assign`, `escalate`, `resolve`, `close`, `internal_note`, `admin`) were provisioned across all system roles without duplicating auth sessions.
- **Auditing & Notification Center:** Reused central `NotificationRecord` creation and cryptographic SHA-256 audit journal entries for all ticket events.

---

## 2. Architectural Boundaries & Invariants

```
+----------------------------------------------------------------------------------------------------+
|                                    CENTRAL BOUNDARY SEPARATION                                     |
+------------------------------------+---------------------------------------------------------------+
| Domain Concept                     | Invariant / Architectural Constraint                          |
+------------------------------------+---------------------------------------------------------------+
| Customer Care Ticket               | A communication and issue-tracking thread between a           |
|                                    | participant and authorized support staff.                     |
+------------------------------------+---------------------------------------------------------------+
| Internal Staff Note (Confidential) | A private note (isInternalNote: true) recorded exclusively    |
|                                    | by and for support staff/admins. NEVER leaked to requester.   |
+------------------------------------+---------------------------------------------------------------+
| Financial Action / Dispute         | A ticket may document an order or payment dispute, but does   |
|                                    | NOT automatically trigger payment refunds, wallet debits, or  |
|                                    | order cancellations without authorized domain workflows.      |
+------------------------------------+---------------------------------------------------------------+
| Entity Relationship                | Cross-references existing authoritative domain entities       |
|                                    | (ORDER, PAYMENT, SHIPMENT, LOT, INSPECTION, LOAN, INVOICE)    |
|                                    | by reference without duplicating entity records.              |
+------------------------------------+---------------------------------------------------------------+
| Audit Trail                        | All status transitions, escalations, assignments, and notes   |
|                                    | are immutably appended to ticket audit & status history.      |
+------------------------------------+---------------------------------------------------------------+
```

---

## 3. Data Architecture & Database Schema

The schema appends 4 normalized relational tables to [`src/database/schema.sql`](file:///c:/Users/user/.gemini/antigravity/scratch/matip/src/database/schema.sql) adhering to the PostgreSQL 131+ table baseline:

```sql
-- MODULE 32: CUSTOMER CARE & TICKETING TABLES

CREATE TABLE IF NOT EXISTS support_tickets (
    ticket_id VARCHAR(64) PRIMARY KEY,
    ticket_number VARCHAR(32) UNIQUE NOT NULL,
    raised_by_party_id VARCHAR(64) NOT NULL REFERENCES parties(party_id),
    raised_by_user_id VARCHAR(64) NOT NULL REFERENCES users(user_id),
    raised_by_name VARCHAR(128) NOT NULL,
    requester_role VARCHAR(64) NOT NULL,
    category VARCHAR(64) NOT NULL,
    priority VARCHAR(32) NOT NULL DEFAULT 'NORMAL',
    ticket_status VARCHAR(32) NOT NULL DEFAULT 'OPEN',
    assigned_team VARCHAR(64) NOT NULL DEFAULT 'GENERAL_SUPPORT',
    assigned_agent_id VARCHAR(64) REFERENCES users(user_id),
    assigned_agent_name VARCHAR(128),
    subject VARCHAR(256) NOT NULL,
    description TEXT NOT NULL,
    related_entity_type VARCHAR(64),
    related_entity_id VARCHAR(64),
    related_entity_reference VARCHAR(128),
    sla_target_hours INTEGER NOT NULL DEFAULT 48,
    sla_due_at TIMESTAMP WITH TIME ZONE NOT NULL,
    first_response_at TIMESTAMP WITH TIME ZONE,
    resolved_at TIMESTAMP WITH TIME ZONE,
    closed_at TIMESTAMP WITH TIME ZONE,
    resolution_summary TEXT,
    reopen_count INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS ticket_messages (
    message_id VARCHAR(64) PRIMARY KEY,
    ticket_id VARCHAR(64) NOT NULL REFERENCES support_tickets(ticket_id) ON DELETE CASCADE,
    sender_user_id VARCHAR(64) NOT NULL REFERENCES users(user_id),
    sender_party_id VARCHAR(64) NOT NULL REFERENCES parties(party_id),
    sender_name VARCHAR(128) NOT NULL,
    sender_role VARCHAR(64) NOT NULL,
    is_staff BOOLEAN NOT NULL DEFAULT FALSE,
    is_internal_note BOOLEAN NOT NULL DEFAULT FALSE,
    content TEXT NOT NULL,
    attachments JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS ticket_status_history (
    transition_id VARCHAR(64) PRIMARY KEY,
    ticket_id VARCHAR(64) NOT NULL REFERENCES support_tickets(ticket_id) ON DELETE CASCADE,
    previous_status VARCHAR(32) NOT NULL,
    new_status VARCHAR(32) NOT NULL,
    changed_by_user_id VARCHAR(64) NOT NULL,
    changed_by_name VARCHAR(128) NOT NULL,
    reason TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS ticket_escalations (
    escalation_id VARCHAR(64) PRIMARY KEY,
    ticket_id VARCHAR(64) NOT NULL REFERENCES support_tickets(ticket_id) ON DELETE CASCADE,
    from_team VARCHAR(64) NOT NULL,
    to_team VARCHAR(64) NOT NULL,
    reason TEXT NOT NULL,
    escalated_by_user_id VARCHAR(64) NOT NULL,
    escalated_by_name VARCHAR(128) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
```

---

## 4. Role-Based Access Control & Note Privacy

### Permissions Matrix
- `tickets.create`, `tickets.read`, `tickets.reply`: Granted to all authenticated agricultural participants (`FARMER`, `AGGREGATOR`, `BUYER`, `SUPPLIER`, `PROCESSOR`, `TRANSPORTER`, `COOPERATIVE`, `NGO_MANAGER`, `WAREHOUSEMAN`, `FIELD_OFFICER`, `FINANCIER`).
- `tickets.assign`, `tickets.escalate`, `tickets.resolve`, `tickets.internal_note`: Restricted to `CUSTOMER_CARE` and `MADOX_ADMIN`.
- `tickets.admin`: Restricted to `MADOX_ADMIN`.

### Strict Note Privacy Guardrails
1. When retrieving a ticket for a non-staff user (requester), `getTicketById(ticketId, authContext)` explicitly filters the message array:
   ```ts
   const canSeeInternal = isStaff || isAdmin;
   ticket.messages = ticket.messages.filter(m => canSeeInternal || !m.isInternalNote);
   ```
2. Any attempt by a non-staff user to post `isInternalNote: true` is strictly rejected with HTTP 403 / `ForbiddenError`: *"Only authorized customer care staff or administrators may create internal notes."*
3. Notifications emitted for internal notes are delivered exclusively to staff recipients, never to the ticket requester.

---

## 5. Workflow State Machine, SLAs & Routing Policies

### SLA Target Policy
- **URGENT:** 4 Hours (Imminent transit loss, truck breakdown, perishable spoilage)
- **HIGH:** 12 Hours (Disbursement delay, grading quality dispute, blocked warehouse intake)
- **NORMAL:** 48 Hours (Standard operational inquiry, order fulfillment status)
- **LOW:** 72 Hours (General informational questions, documentation inquiries)

### Operational Team Routing Table
- `PAYMENTS`, `WALLET_INQUIRY`, `FEE_COMMISSION_DISPUTE`, `FINANCING_INQUIRY` $\rightarrow$ `FINANCE_SUPPORT`
- `DELIVERY_LOGISTICS`, `PROOF_OF_DELIVERY` $\rightarrow$ `LOGISTICS_SUPPORT`
- `QUALITY_DISPUTE`, `WAREHOUSE_RECEIPT` $\rightarrow$ `QUALITY_OPERATIONS`
- `MARKETPLACE_ORDER`, `CONTRACT_DISPUTE` $\rightarrow$ `ORDER_FULFILLMENT`
- `PLATFORM_ACCESS`, `INTEGRATION_API` $\rightarrow$ `TECHNICAL_SUPPORT`
- `COMPLIANCE_KYC`, `FRAUD_REPORT` $\rightarrow$ `COMPLIANCE_LEGAL`
- Default fallback $\rightarrow$ `GENERAL_SUPPORT`

### Ticket Lifecycle Transitions
```
                [Create Ticket]
                       │
                       ▼
                    [ OPEN ] ──────────────────────┐
                       │                           │
                 (Assign Agent)              (Escalate)
                       ▼                           ▼
                 [ ASSIGNED ]                [ ESCALATED ]
                       │                           │
                 (Staff Reply)               (Investigate)
                       ▼                           ▼
                 [ IN_PROGRESS ] <─────────────────┘
                   │         ▲
         (Need Info)         │ (User Reply)
                   ▼         │
        [ WAITING_FOR_REQUESTER ]
                   │
            (Staff Resolves)
                   ▼
               [ RESOLVED ]
                │        │
      (User/Staff Close) │ (Reopen with Reason)
                ▼        ▼
             [ CLOSED ] [ REOPENED ]
```

---

## 6. Multi-Party UI Presentation Layer

The user interface is fully implemented within the MATIP design system across [`src/ui/views/customer-care-views.ts`](file:///c:/Users/user/.gemini/antigravity/scratch/matip/src/ui/views/customer-care-views.ts):

1. **Customer Support Portal (`/support`):**
   - KPI metrics cards for Total Tickets, Open/Active, Awaiting Reply, and Resolved.
   - Filter tabs: *All Tickets*, *Open / Active*, *Awaiting Your Reply*, *Resolved & Closed*.
   - Responsive data table with ticket numbers, categories, priority badges, SLA status, and direct view links.
2. **Submit New Ticket Form (`/support/new`):**
   - Clean participant intake form supporting all 14 operational categories.
   - Priority selectors with clear contextual examples.
   - Related entity linking (Order, Payment, Shipment, Lot, Warehouse Receipt, Financing Facility).
   - Document upload attachment metadata interface.
3. **Ticket Detail Workspace (`/support/tickets/:id`):**
   - High-contrast timeline conversation thread.
   - Staff private internal note banner with 🔒 badge and gold accent styling.
   - Authoritative related entity summary card (inspects live Order/Payment status without data replication).
   - Staff action drawer (Change Status, Assign Agent, Cross-Team Escalate, Resolve Ticket).
   - Participant reply drawer with customer reopen capability for resolved/closed tickets.
4. **Care Triage Queue (`/support/queue`):**
   - Specialized workspace for customer care officers.
   - Filter queues: *My Assigned*, *Unassigned Queue*, *Escalated*, *Urgent & High*, *All Tickets*.
5. **Customer Care Analytics Dashboard (`/support/analytics`):**
   - SLA compliance metrics, average first-response velocity (minutes), average resolution time (hours), and reopen rate percentage.
   - Volume breakdown by operational category table.
   - Agent workload and resolution throughput table.
6. **Support Configuration (`/support/admin/config`):**
   - System routing policies, configured SLA thresholds, and active support teams.

---

## 7. REST API Endpoints Contract

All endpoints adhere to MATIP REST conventions under `/api/v1/support/*`:

| Method | Endpoint | Description | Access Control |
|---|---|---|---|
| `GET` | `/api/v1/support/tickets` | List tickets with tenant-scoping | Authenticated |
| `POST` | `/api/v1/support/tickets` | Create a new support ticket | `tickets.create` |
| `GET` | `/api/v1/support/tickets/:id` | Get ticket details and conversation thread | Requester or Staff |
| `POST` | `/api/v1/support/tickets/:id/messages` | Post message or internal note | Requester or Staff |
| `POST` | `/api/v1/support/tickets/:id/assign` | Assign ticket to an agent | Staff / Admin |
| `POST` | `/api/v1/support/tickets/:id/status` | Update ticket status with transition reason | Staff / Admin |
| `POST` | `/api/v1/support/tickets/:id/escalate` | Cross-team escalation | Staff / Admin |
| `POST` | `/api/v1/support/tickets/:id/resolve` | Resolve ticket with mandatory summary | Staff / Admin |
| `POST` | `/api/v1/support/tickets/:id/close` | Conclude ticket lifecycle | Requester or Staff |
| `POST` | `/api/v1/support/tickets/:id/reopen` | Reopen resolved ticket with reason | Requester or Staff |
| `GET` | `/api/v1/support/metrics` | Retrieve care KPIs & analytics | Staff / Admin |
| `GET` | `/api/v1/support/related/:type/:id` | Authoritative related entity summary | Staff / Requester |

---

## 8. Verification & Test Suite Execution

### Module 32 Specific Test Suite (`tests/customer-care.test.ts`)
Run command:
```bash
agy-node.cmd --experimental-strip-types --test tests/customer-care.test.ts
```

Output:
```text
▶ MATIP Module 32 — Customer Care & Ticketing
  ▶ A. Ticket Creation & Routing Policies
    ✔ 1. should create a support ticket with valid attributes, auto-generated number and default routing (1.537ms)
    ✔ 2. should reject ticket creation with missing subject or description (0.5084ms)
    ✔ 3. should auto-route categories to the correct specialized operational teams (0.1771ms)
    ✔ 4. should calculate correct SLA thresholds based on priority (0.1602ms)
  ✔ A. Ticket Creation & Routing Policies (3.1713ms)
  ▶ B. Access Control & Strict Privacy Leak Protection
    ✔ 5. should allow ticket owner to retrieve their own ticket (0.3672ms)
    ✔ 6. should reject unauthorized access to ticket by a third party (0.1857ms)
    ✔ 7. should allow Customer Care staff and Admins to view any ticket (0.1927ms)
    ✔ 8. should NEVER leak internal staff notes to the customer/requester (0.6333ms)
    ✔ 9. should disallow non-staff users from creating internal notes (0.1969ms)
  ✔ B. Access Control & Strict Privacy Leak Protection (2.28ms)
  ▶ C. Workflow Transitions, Assignment & Escalation
    ✔ 10. should assign ticket to agent and transition from OPEN to ASSIGNED (0.9501ms)
    ✔ 11. should escalate ticket with mandatory reason and update status and priority (1.1525ms)
    ✔ 12. should automatically move ticket from WAITING_FOR_REQUESTER to IN_PROGRESS when customer replies (0.8766ms)
  ✔ C. Workflow Transitions, Assignment & Escalation (3.5755ms)
  ▶ D. Resolution, Closure, and Reopening Cycles
    ✔ 13. should resolve ticket with resolution notes and record resolved timestamp (0.5972ms)
    ✔ 14. should allow requester or staff to close a resolved ticket (0.3416ms)
    ✔ 15. should prevent message addition to a closed ticket (0.1497ms)
    ✔ 16. should reopen a closed ticket with mandatory reason and increment reopenCount (0.3831ms)
    ✔ 17. should prevent reopening an already open ticket (0.1953ms)
  ✔ D. Resolution, Closure, and Reopening Cycles (2.1953ms)
  ▶ E. Operational Entity Linking & Summary Inspection
    ✔ 18. should retrieve authoritative summary for linked ORDER (0.2423ms)
    ✔ 19. should retrieve authoritative summary for linked PAYMENT (0.0895ms)
    ✔ 20. should return exists: false for non-existent related entity (0.0666ms)
  ✔ E. Operational Entity Linking & Summary Inspection (0.5093ms)
  ▶ F. Dashboard & Care Analytics Metrics
    ✔ 21. should compute accurate dashboard metrics and category breakdowns (0.5011ms)
  ✔ F. Dashboard & Care Analytics Metrics (0.5778ms)
  ▶ G. REST API Endpoints
    ✔ 22. POST /api/v1/support/tickets — should create ticket via REST API (54.2212ms)
    ✔ 23. GET /api/v1/support/tickets — should list tickets with tenant isolation (9.7047ms)
    ✔ 24. GET /api/v1/support/tickets/:id — should return ticket details and messages (2.912ms)
    ✔ 25. POST /api/v1/support/tickets/:id/messages — should post reply via API (3.4381ms)
    ✔ 26. POST /api/v1/support/tickets/:id/assign — should assign agent via API (10.8513ms)
    ✔ 27. POST /api/v1/support/tickets/:id/escalate — should escalate ticket via API (6.0013ms)
    ✔ 28. POST /api/v1/support/tickets/:id/resolve — should resolve ticket via API (4.923ms)
    ✔ 29. POST /api/v1/support/tickets/:id/reopen — should reopen ticket via API (8.4261ms)
    ✔ 30. GET /api/v1/support/metrics — should return aggregated metrics (2.8889ms)
    ✔ 31. GET /api/v1/support/related/:type/:id — should return related entity summary (2.4379ms)
  ✔ G. REST API Endpoints (106.7122ms)
  ▶ H. HTML Web UI Workspaces
    ✔ 32. GET /support — should render Customer Portal View with HTTP 200 (28.1563ms)
    ✔ 33. GET /support/new — should render New Ticket Form with HTTP 200 (5.1679ms)
    ✔ 34. GET /support/tickets/:id — should render Ticket Detail View with HTTP 200 (4.0431ms)
    ✔ 35. GET /support/queue — should render Care Triage Queue for staff with HTTP 200 (4.2639ms)
    ✔ 36. GET /support/analytics — should render Customer Care Analytics with HTTP 200 (9.1821ms)
    ✔ 37. GET /support/admin/config — should render Support Configuration with HTTP 200 (13.4055ms)
  ✔ H. HTML Web UI Workspaces (64.785ms)
✔ MATIP Module 32 — Customer Care & Ticketing (217.06ms)
ℹ tests 37
ℹ suites 9
ℹ pass 37
ℹ fail 0
```

### Full Platform Regression Test Suite (Modules 1–32)
Run command:
```bash
agy-node.cmd --experimental-strip-types --test tests/*.test.ts
```

Result:
```text
ℹ tests 594
ℹ suites 62
ℹ pass 594
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 8281.9888
```

Zero regressions introduced. All 594 platform tests pass cleanly.

---

## 9. Strict Stop Declaration

In strict compliance with the Primary Directive:
- **Module 32 implementation is complete and verified.**
- **Code, schema, routes, components, and tests have been documented.**
- **No work has commenced on Module 33.** Execution is halted cleanly here.
