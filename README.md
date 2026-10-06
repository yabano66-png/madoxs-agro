# Madox Agricultural Transaction & Intelligence Platform (MATIP)
### Core Engine Implementation

**Company:** Madox Consulting Ltd  
**Version:** 1.0.0  
**Specification:** [Master Specification Document](../../brain/33a5408f-6cf4-486a-9f7d-218491e42a7f/matip-master-specification.md)

---

## 1. Overview & Operating Philosophy

Madox is not simply a farmer-management application, marketplace, payment gateway, or collection of CRUD screens. **Madox is a technology-enabled agricultural transaction and intelligence infrastructure.**

### The Core Processing Chain
$$\text{Raw Data (Level 0)} \longrightarrow \text{Validation} \longrightarrow \text{Automatic Calculation Engine (Level 1)} \longrightarrow \text{Intelligence Engine (Level 2/3)} \longrightarrow \text{Action}$$

- **Zero Raw Mutation Policy:** Original facts (scale weights, moisture, coordinates, timestamps) are immutable and cryptographically hash-chained using SHA-256 blocks.
- **Zero Manual Calculated Entries:** All derived metrics (net weights, moisture-adjusted standard weights, quality discount factors, payable values, yields, margins, FRI scores) are deterministically computed by the **Automatic Calculation Engine (ACE)**.
- **Zero Duplicate Business Entities:** One unified data core powers all 12 user panels (Farmers, Aggregators, Buyers, Warehouses, Logistics, Cooperatives, Processors, NGOs, Government, Field Agents, Madox Admin, and Financiers).

---

## 2. Directory Layout

```
matip/
├── package.json                   # Project scripts and package configuration
├── tsconfig.json                  # TypeScript compiler settings
├── README.md                      # Platform documentation
├── src/
│   ├── index.ts                   # Verification and demo execution harness
│   ├── types/
│   │   ├── entities.ts            # Domain entities (Party, Farm, Lot, Ticket, Transaction, Splits)
│   │   └── intelligence.ts        # Epistemic levels, Lineage, FRI profile, Explainability contract
│   ├── core/
│   │   ├── ace.ts                 # Automatic Calculation Engine (Level 1 Deterministic Derivations)
│   │   ├── clearing-engine.ts     # Multi-Party Atomic Clearing & Split Settlement (zero delta)
│   │   ├── state-machine.ts       # Operational Finite State Machines (Procurement, Crop Cycle)
│   │   └── intelligence.ts        # Traceable Intelligence Engine & Epistemic Lineage Graph
│   ├── database/
│   │   ├── schema.sql             # PostgreSQL 16 + PostGIS production DDL
│   │   └── in-memory-store.ts     # Immutable repository with SHA-256 cryptographic audit chaining
│   ├── services/
│   │   ├── procurement-service.ts # End-to-end procurement orchestrator
│   │   └── financing-service.ts   # Financing-Readiness Index (FRI) and credit dossier generator
│   └── api/
│       └── routes.ts              # Native REST API server
└── tests/
    ├── ace.test.ts                # Calculation engine mathematical unit tests
    ├── clearing.test.ts           # Dual-entry settlement split balancing tests
    ├── state-machine.test.ts      # Operational lifecycle state machine tests
    ├── end-to-end.test.ts         # Full lifecycle integration tests
    └── api.test.ts                # REST API HTTP endpoint tests
```

---

## 3. Running the Platform

### Running the Demonstration Harness
```powershell
node --experimental-strip-types src/index.ts
```
Or using the Antigravity runtime directly:
```powershell
& "C:\Users\user\AppData\Roaming\Antigravity\bin\agy-node.cmd" --experimental-strip-types src\index.ts
```

### Running the Test Suite
```powershell
& "C:\Users\user\AppData\Roaming\Antigravity\bin\agy-node.cmd" --experimental-strip-types --test tests/ace.test.ts tests/clearing.test.ts tests/state-machine.test.ts tests/end-to-end.test.ts tests/api.test.ts
```

---

## 4. Key Calculation Formulas (ACE)

### 1. Moisture-Adjusted Standard Weight
When delivered grain contains excess moisture above baseline $M_{std}$ (e.g. 12.5% for maize, 11% for soybeans):
$$W_{adj} = W_{net} \times \frac{100 - M_{actual}}{100 - M_{std}}$$

### 2. Quality Discount Factor ($QDF$)
Penalizes foreign matter exceeding maximum allowable tolerances ($FM_{max}$):
$$QDF = 1.0 - (\max(0, FM_{act} - FM_{max}) \times k_{penalty})$$
$$P_{effective} = P_{base} \times QDF$$
$$\text{Total Payable Value} = W_{adj} \times P_{effective}$$

### 3. Multi-Party Settlement Split Balancing
The atomic clearing engine distributes funds such that:
$$\sum (\text{Farmer Payout} + \text{Aggregator Commission} + \text{Loan Recovery} + \text{Platform Fee}) \equiv \text{Total Payable Value} \quad (\Delta = 0.00)$$

### 4. Financing-Readiness Index (FRI)
Evaluated across 5 weighted pillars:
$$FRI = 0.25 P_R + 0.25 T_R + 0.15 Q_C + 0.20 D_C + 0.15 K_V$$
- **PR:** Production Reliability (Yield variance vs. agro-baseline)
- **TR:** Transaction Regularity (Consecutive active seasons)
- **QC:** Quality Compliance (Average grade inspection ratings)
- **DC:** Debt & Recovery Capacity (Loan repayment coverage ratio)
- **KV:** KYC & Collateral Verification (Tier 1-3 verification)

---

## 5. API Reference

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/v1/health` | System status, version, and audit journal block count. |
| `POST` | `/api/v1/procurement/tickets` | Intake Level 0 weighbridge data, execute ACE, return ticket. |
| `POST` | `/api/v1/settlement/execute` | Execute multi-party split clearing with zero discrepancy. |
| `GET` | `/api/v1/financing/readiness/:partyId` | Generate 360° Financing-Readiness Profile & credit ceiling. |
| `GET` | `/api/v1/intelligence/insights/:partyId` | Retrieve explainable risk alerts, trends, and lineage. |

---

*(c) 2026 Madox Consulting Ltd. All Rights Reserved.*
