-- ============================================================================
-- Madox Agricultural Transaction & Intelligence Platform (MATIP)
-- PostgreSQL 16 + PostGIS Production Schema DDL
-- (c) Madox Consulting Ltd. All Rights Reserved.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "postgis";

-- 1. Parties Master
CREATE TYPE party_type_enum AS ENUM ('INDIVIDUAL', 'ORGANIZATION', 'GOVERNMENT_BODY', 'COOPERATIVE');
CREATE TYPE kyc_tier_enum AS ENUM ('TIER_0_UNVERIFIED', 'TIER_1_BASIC_PHONE', 'TIER_2_GOVT_ID', 'TIER_3_BIOMETRIC_LEGAL');

CREATE TABLE parties (
    party_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    party_type party_type_enum NOT NULL,
    legal_name VARCHAR(255) NOT NULL,
    trade_name VARCHAR(255),
    national_id_or_reg_number VARCHAR(100) UNIQUE,
    phone_number VARCHAR(30) NOT NULL UNIQUE,
    email VARCHAR(255),
    kyc_tier kyc_tier_enum NOT NULL DEFAULT 'TIER_0_UNVERIFIED',
    settlement_account_details JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Party Roles
CREATE TYPE role_code_enum AS ENUM (
    'FARMER', 'AGGREGATOR', 'BUYER', 'SUPPLIER', 'WAREHOUSEMAN',
    'PROCESSOR', 'TRANSPORTER', 'COOPERATIVE', 'NGO_MANAGER', 'FINANCIER', 'MADOX_ADMIN'
);

CREATE TABLE party_roles (
    party_id UUID NOT NULL REFERENCES parties(party_id) ON DELETE CASCADE,
    role_code role_code_enum NOT NULL,
    assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    PRIMARY KEY (party_id, role_code)
);

-- 3. Farms & Spatial Boundaries
CREATE TABLE farms (
    farm_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    owner_party_id UUID NOT NULL REFERENCES parties(party_id) ON DELETE RESTRICT,
    farm_name VARCHAR(255) NOT NULL,
    state_province VARCHAR(100) NOT NULL,
    lga_district VARCHAR(100) NOT NULL,
    village VARCHAR(100),
    boundary_geom GEOMETRY(Polygon, 4326) NOT NULL,
    calculated_area_ha NUMERIC(10, 4) GENERATED ALWAYS AS (
        ST_Area(boundary_geom::geography) / 10000.0
    ) STORED,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_farms_spatial ON farms USING GIST (boundary_geom);

-- 4. Commodity Master
CREATE TABLE commodity_master (
    commodity_code VARCHAR(50) PRIMARY KEY,
    common_name VARCHAR(100) NOT NULL,
    botanical_name VARCHAR(150),
    standard_moisture_pct NUMERIC(5, 2) NOT NULL,
    max_acceptable_moisture_pct NUMERIC(5, 2) NOT NULL,
    max_acceptable_foreign_matter_pct NUMERIC(5, 2) NOT NULL,
    pricing_unit VARCHAR(20) NOT NULL DEFAULT 'METRIC_TON'
);

INSERT INTO commodity_master (commodity_code, common_name, standard_moisture_pct, max_acceptable_moisture_pct, max_acceptable_foreign_matter_pct)
VALUES 
  ('MAIZE', 'White / Yellow Maize', 12.5, 15.0, 2.0),
  ('SOYBEANS', 'Grain Soybeans', 11.0, 13.5, 2.0),
  ('PADDY_RICE', 'Paddy Rice', 14.0, 16.0, 3.0),
  ('SORGHUM', 'Red / White Sorghum', 12.0, 14.5, 2.5)
ON CONFLICT (commodity_code) DO NOTHING;

-- 5. Crop Cycles & Production
CREATE TYPE crop_cycle_status_enum AS ENUM ('PLANNED', 'PLANTED', 'VEGETATIVE', 'MATURING', 'HARVESTING', 'COMPLETED', 'CROP_FAILURE');

CREATE TABLE crop_cycles (
    crop_cycle_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    farm_id UUID NOT NULL REFERENCES farms(farm_id),
    season VARCHAR(50) NOT NULL,
    crop_code VARCHAR(50) NOT NULL REFERENCES commodity_master(commodity_code),
    variety_name VARCHAR(100),
    sowing_date DATE NOT NULL,
    expected_harvest_date DATE,
    target_yield_mt NUMERIC(10, 2),
    status crop_cycle_status_enum NOT NULL DEFAULT 'PLANNED',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Harvest Events
CREATE TABLE harvest_events (
    harvest_event_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    crop_cycle_id UUID NOT NULL REFERENCES crop_cycles(crop_cycle_id),
    harvest_date DATE NOT NULL,
    gross_bags INTEGER NOT NULL,
    tare_bag_weight_kg NUMERIC(6, 2) NOT NULL,
    field_moisture_pct NUMERIC(5, 2) NOT NULL,
    recorded_net_weight_kg NUMERIC(12, 2) NOT NULL,
    recorded_by_party_id UUID NOT NULL REFERENCES parties(party_id),
    geo_point GEOMETRY(Point, 4326),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Commodity Lots
CREATE TABLE commodity_lots (
    lot_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    lot_code VARCHAR(64) UNIQUE NOT NULL,
    crop_cycle_id UUID NOT NULL REFERENCES crop_cycles(crop_cycle_id),
    origin_farm_id UUID NOT NULL REFERENCES farms(farm_id),
    commodity_code VARCHAR(50) NOT NULL REFERENCES commodity_master(commodity_code),
    variety VARCHAR(100),
    harvest_date DATE NOT NULL,
    initial_weight_kg NUMERIC(12, 2) NOT NULL,
    current_available_weight_kg NUMERIC(12, 2) NOT NULL,
    quality_grade VARCHAR(20) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. Procurement Tickets (Level 0 Raw + Level 1 Calculated)
CREATE TYPE ticket_status_enum AS ENUM (
    'DRAFT', 'WEIGHED', 'GRADED', 'PRICED', 'COMMITTED',
    'ESCROW_RESERVED', 'DISBURSED', 'INTAKE_STORED', 'REJECTED', 'DISPUTED'
);

CREATE TABLE procurement_tickets (
    ticket_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    ticket_serial VARCHAR(64) UNIQUE NOT NULL,
    farmer_party_id UUID NOT NULL REFERENCES parties(party_id),
    aggregator_party_id UUID NOT NULL REFERENCES parties(party_id),
    commodity_code VARCHAR(50) NOT NULL REFERENCES commodity_master(commodity_code),
    
    -- Level 0 Raw Inviolable Captured Data
    raw_scale_gross_kg NUMERIC(12, 2) NOT NULL,
    raw_scale_tare_kg NUMERIC(12, 2) NOT NULL,
    raw_moisture_pct NUMERIC(5, 2) NOT NULL,
    raw_foreign_matter_pct NUMERIC(5, 2) NOT NULL,
    raw_base_unit_price NUMERIC(14, 2) NOT NULL,
    currency VARCHAR(3) NOT NULL DEFAULT 'NGN',
    capture_gps_point GEOMETRY(Point, 4326),
    captured_by_user_id UUID NOT NULL REFERENCES parties(party_id),
    capture_device_id VARCHAR(100) NOT NULL,
    captured_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    
    -- Level 1 Derived Calculations (Computed by ACE)
    calc_net_weight_kg NUMERIC(12, 2) NOT NULL,
    calc_adjusted_std_weight_kg NUMERIC(12, 2) NOT NULL,
    calc_quality_discount_factor NUMERIC(6, 4) NOT NULL,
    calc_effective_unit_price NUMERIC(14, 2) NOT NULL,
    calc_total_payable_value NUMERIC(14, 2) NOT NULL,
    
    ticket_status ticket_status_enum NOT NULL DEFAULT 'DRAFT',
    digital_signature_hash VARCHAR(64) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Immutable security policy on procurement tickets
CREATE RULE no_update_procurement_tickets AS ON UPDATE TO procurement_tickets DO INSTEAD NOTHING;
CREATE RULE no_delete_procurement_tickets AS ON DELETE TO procurement_tickets DO INSTEAD NOTHING;

-- 9. Financial Transactions & Atomic Multi-Party Splits
CREATE TYPE financial_status_enum AS ENUM ('PENDING_FUNDS', 'ESCROW_LOCKED', 'EXECUTED_CLEARED', 'FAILED_REVERTED');

CREATE TABLE financial_transactions (
    transaction_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    reference_number VARCHAR(100) UNIQUE NOT NULL,
    procurement_ticket_id UUID REFERENCES procurement_tickets(ticket_id),
    total_amount NUMERIC(16, 2) NOT NULL,
    currency VARCHAR(3) NOT NULL DEFAULT 'NGN',
    status financial_status_enum NOT NULL DEFAULT 'PENDING_FUNDS',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    settled_at TIMESTAMPTZ
);

CREATE TABLE settlement_splits (
    split_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    transaction_id UUID NOT NULL REFERENCES financial_transactions(transaction_id) ON DELETE CASCADE,
    recipient_party_id UUID NOT NULL REFERENCES parties(party_id),
    split_category VARCHAR(50) NOT NULL,
    amount NUMERIC(16, 2) NOT NULL,
    payout_channel VARCHAR(50) NOT NULL,
    channel_payment_ref VARCHAR(100),
    payout_status VARCHAR(30) NOT NULL DEFAULT 'PENDING'
);
