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

-- ============================================================
-- MODULE 22: WAREHOUSE MANAGEMENT & AUTHORITATIVE INVENTORY
-- ============================================================

CREATE TYPE warehouse_storage_type_enum AS ENUM ('SILO_COMPLEX', 'FLAT_WAREHOUSE', 'COLD_CHAIN');
CREATE TYPE warehouse_operating_status_enum AS ENUM ('ACTIVE', 'SUSPENDED', 'CLOSED');

CREATE TABLE warehouses (
    warehouse_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    warehouse_code VARCHAR(64) UNIQUE NOT NULL,
    warehouse_name VARCHAR(255) NOT NULL,
    operator_party_id UUID NOT NULL REFERENCES parties(party_id),
    owner_party_id UUID REFERENCES parties(party_id),
    organization_id UUID,
    project_id UUID,
    manager_user_id UUID,
    storage_type warehouse_storage_type_enum NOT NULL DEFAULT 'FLAT_WAREHOUSE',
    total_capacity_mt NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    supported_commodity_codes TEXT[],
    state_province VARCHAR(100) NOT NULL,
    lga_district VARCHAR(100) NOT NULL,
    address TEXT,
    geo_point GEOMETRY(Point, 4326),
    is_licensed_bonded BOOLEAN NOT NULL DEFAULT FALSE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    operating_status warehouse_operating_status_enum NOT NULL DEFAULT 'ACTIVE',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE storage_bins (
    bin_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    warehouse_id UUID NOT NULL REFERENCES warehouses(warehouse_id) ON DELETE CASCADE,
    zone_id VARCHAR(64) NOT NULL,
    bin_code VARCHAR(64) NOT NULL,
    bin_capacity_mt NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    current_commodity_code VARCHAR(50) REFERENCES commodity_master(commodity_code),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    CONSTRAINT uq_bin_code UNIQUE (warehouse_id, bin_code)
);

CREATE TYPE inventory_movement_type_enum AS ENUM (
    'INTAKE', 'DISPATCH', 'TRANSFER_OUT', 'TRANSFER_IN', 'RETURN',
    'QUALITY_REJECTION', 'LOSS_DAMAGE', 'ADJUSTMENT', 'SHRINKAGE_ADJUSTMENT',
    'INTERNAL_TRANSFER', 'RESERVATION', 'RESERVATION_RELEASE', 'ALLOCATION',
    'HOLD', 'HOLD_RELEASE', 'QUARANTINE', 'QUARANTINE_RELEASE'
);

CREATE TYPE inventory_reference_type_enum AS ENUM (
    'PROCUREMENT_TICKET', 'PROCUREMENT_AWARD', 'WAREHOUSE_RECEIVING', 'ORDER',
    'RESERVATION', 'HOLD', 'STOCK_TRANSFER', 'DISPATCH', 'STOCK_ADJUSTMENT', 'CYCLE_COUNT'
);

CREATE TABLE inventory_ledger (
    entry_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    warehouse_id UUID NOT NULL REFERENCES warehouses(warehouse_id),
    bin_id UUID REFERENCES storage_bins(bin_id),
    from_bin_id UUID REFERENCES storage_bins(bin_id),
    lot_id UUID NOT NULL REFERENCES commodity_lots(lot_id),
    commodity_code VARCHAR(50) REFERENCES commodity_master(commodity_code),
    movement_type inventory_movement_type_enum NOT NULL,
    quantity_delta_kg NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
    reserved_delta_kg NUMERIC(14, 2) DEFAULT 0.00,
    allocated_delta_kg NUMERIC(14, 2) DEFAULT 0.00,
    held_delta_kg NUMERIC(14, 2) DEFAULT 0.00,
    quarantined_delta_kg NUMERIC(14, 2) DEFAULT 0.00,
    moved_quantity_kg NUMERIC(14, 2),
    running_balance_kg NUMERIC(14, 2) NOT NULL CHECK (running_balance_kg >= 0),
    owner_party_id UUID REFERENCES parties(party_id),
    reference_type inventory_reference_type_enum,
    reference_id VARCHAR(100),
    reference_ticket_id VARCHAR(100),
    reference_waybill_id VARCHAR(100),
    reference_order_id VARCHAR(100),
    reason TEXT,
    user_id UUID,
    recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Immutable ledger protection
CREATE RULE no_update_inventory_ledger AS ON UPDATE TO inventory_ledger DO INSTEAD NOTHING;
CREATE RULE no_delete_inventory_ledger AS ON DELETE TO inventory_ledger DO INSTEAD NOTHING;

CREATE TYPE receiving_source_type_enum AS ENUM (
    'PROCUREMENT', 'FARMER_INTAKE', 'SUPPLIER', 'AGGREGATOR', 'INTER_WAREHOUSE_TRANSFER', 'RETURN'
);

CREATE TYPE receiving_quality_status_enum AS ENUM (
    'PENDING_INSPECTION', 'ACCEPTED', 'CONDITIONALLY_ACCEPTED', 'REJECTED', 'QUARANTINED'
);

CREATE TABLE warehouse_receivings (
    receiving_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    warehouse_id UUID NOT NULL REFERENCES warehouses(warehouse_id),
    bin_id UUID REFERENCES storage_bins(bin_id),
    lot_id UUID NOT NULL REFERENCES commodity_lots(lot_id),
    commodity_code VARCHAR(50) NOT NULL REFERENCES commodity_master(commodity_code),
    source_type receiving_source_type_enum NOT NULL,
    source_reference_id VARCHAR(100) NOT NULL,
    owner_party_id UUID NOT NULL REFERENCES parties(party_id),
    expected_quantity_kg NUMERIC(14, 2) NOT NULL,
    received_quantity_kg NUMERIC(14, 2) NOT NULL,
    accepted_quantity_kg NUMERIC(14, 2) NOT NULL,
    rejected_quantity_kg NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
    quality_status receiving_quality_status_enum NOT NULL DEFAULT 'PENDING_INSPECTION',
    inspection_record_id VARCHAR(100),
    over_receipt_authorized_by UUID,
    over_receipt_reason TEXT,
    over_receipt_excess_kg NUMERIC(14, 2),
    document_ids TEXT[] DEFAULT '{}',
    idempotency_key VARCHAR(128) UNIQUE NOT NULL,
    receiver_user_id UUID NOT NULL,
    received_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TYPE reservation_kind_enum AS ENUM ('RESERVATION', 'ALLOCATION');
CREATE TYPE reservation_status_enum AS ENUM ('ACTIVE', 'RELEASED', 'CONSUMED');

CREATE TABLE inventory_reservations (
    reservation_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    warehouse_id UUID NOT NULL REFERENCES warehouses(warehouse_id),
    lot_id UUID NOT NULL REFERENCES commodity_lots(lot_id),
    commodity_code VARCHAR(50) REFERENCES commodity_master(commodity_code),
    quantity_kg NUMERIC(14, 2) NOT NULL,
    kind reservation_kind_enum NOT NULL DEFAULT 'RESERVATION',
    reference_type VARCHAR(50) NOT NULL,
    reference_id VARCHAR(100) NOT NULL,
    destination_party_id UUID REFERENCES parties(party_id),
    status reservation_status_enum NOT NULL DEFAULT 'ACTIVE',
    created_by_user_id UUID NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TYPE inventory_hold_type_enum AS ENUM ('HOLD', 'QUARANTINE');
CREATE TYPE inventory_hold_status_enum AS ENUM ('ACTIVE', 'RELEASED', 'REJECTED');

CREATE TABLE inventory_holds (
    hold_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    warehouse_id UUID NOT NULL REFERENCES warehouses(warehouse_id),
    lot_id UUID NOT NULL REFERENCES commodity_lots(lot_id),
    quantity_kg NUMERIC(14, 2) NOT NULL,
    hold_type inventory_hold_type_enum NOT NULL DEFAULT 'HOLD',
    reason TEXT NOT NULL,
    source_receiving_id UUID REFERENCES warehouse_receivings(receiving_id),
    status inventory_hold_status_enum NOT NULL DEFAULT 'ACTIVE',
    placed_by_user_id UUID NOT NULL,
    decided_by_user_id UUID,
    decision_reason TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    decided_at TIMESTAMPTZ
);

CREATE TYPE stock_transfer_type_enum AS ENUM ('INTERNAL', 'INTER_WAREHOUSE');
CREATE TYPE stock_transfer_status_enum AS ENUM ('IN_TRANSIT', 'RECEIVED', 'COMPLETED');

CREATE TABLE stock_transfers (
    transfer_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    transfer_type stock_transfer_type_enum NOT NULL DEFAULT 'INTER_WAREHOUSE',
    source_warehouse_id UUID NOT NULL REFERENCES warehouses(warehouse_id),
    destination_warehouse_id UUID NOT NULL REFERENCES warehouses(warehouse_id),
    from_bin_id UUID REFERENCES storage_bins(bin_id),
    to_bin_id UUID REFERENCES storage_bins(bin_id),
    lot_id UUID NOT NULL REFERENCES commodity_lots(lot_id),
    commodity_code VARCHAR(50) REFERENCES commodity_master(commodity_code),
    owner_party_id UUID REFERENCES parties(party_id),
    quantity_kg NUMERIC(14, 2) NOT NULL,
    received_quantity_kg NUMERIC(14, 2),
    transit_variance_kg NUMERIC(14, 2),
    status stock_transfer_status_enum NOT NULL DEFAULT 'IN_TRANSIT',
    reason TEXT,
    initiated_by_user_id UUID NOT NULL,
    received_by_user_id UUID,
    initiated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    completed_at TIMESTAMPTZ
);

CREATE TYPE dispatch_status_enum AS ENUM ('PENDING', 'PICKING', 'PACKED', 'DISPATCHED', 'CANCELLED');

CREATE TABLE warehouse_dispatches (
    dispatch_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    warehouse_id UUID NOT NULL REFERENCES warehouses(warehouse_id),
    order_id VARCHAR(100) NOT NULL,
    destination_party_id UUID NOT NULL REFERENCES parties(party_id),
    status dispatch_status_enum NOT NULL DEFAULT 'PENDING',
    waybill_id VARCHAR(100),
    created_by_user_id UUID NOT NULL,
    dispatched_by_user_id UUID,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    dispatched_at TIMESTAMPTZ
);

CREATE TABLE warehouse_dispatch_items (
    item_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    dispatch_id UUID NOT NULL REFERENCES warehouse_dispatches(dispatch_id) ON DELETE CASCADE,
    reservation_id VARCHAR(100) NOT NULL,
    lot_id UUID NOT NULL REFERENCES commodity_lots(lot_id),
    quantity_kg NUMERIC(14, 2) NOT NULL,
    picked_from_bin_id UUID REFERENCES storage_bins(bin_id),
    package_count INT,
    packaging_type VARCHAR(64)
);

CREATE TYPE stock_adjustment_category_enum AS ENUM (
    'DAMAGE', 'SPOILAGE', 'THEFT', 'MEASUREMENT_VARIANCE',
    'NATURAL_LOSS', 'OPERATIONAL_LOSS', 'CYCLE_COUNT_VARIANCE', 'CORRECTION'
);

CREATE TYPE stock_adjustment_status_enum AS ENUM ('PENDING_APPROVAL', 'APPROVED', 'REJECTED');

CREATE TABLE stock_adjustments (
    adjustment_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    warehouse_id UUID NOT NULL REFERENCES warehouses(warehouse_id),
    lot_id UUID NOT NULL REFERENCES commodity_lots(lot_id),
    commodity_code VARCHAR(50) REFERENCES commodity_master(commodity_code),
    quantity_delta_kg NUMERIC(14, 2) NOT NULL,
    category stock_adjustment_category_enum NOT NULL,
    reason TEXT NOT NULL,
    evidence_document_ids TEXT[] DEFAULT '{}',
    status stock_adjustment_status_enum NOT NULL DEFAULT 'PENDING_APPROVAL',
    cycle_count_id VARCHAR(100),
    workflow_instance_id VARCHAR(100),
    requested_by_user_id UUID NOT NULL,
    decided_by_user_id UUID,
    decision_reason TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    decided_at TIMESTAMPTZ
);

CREATE TABLE cycle_counts (
    cycle_count_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    warehouse_id UUID NOT NULL REFERENCES warehouses(warehouse_id),
    lot_id UUID NOT NULL REFERENCES commodity_lots(lot_id),
    expected_quantity_kg NUMERIC(14, 2) NOT NULL,
    counted_quantity_kg NUMERIC(14, 2) NOT NULL,
    variance_kg NUMERIC(14, 2) NOT NULL,
    variance_pct NUMERIC(6, 2) NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'MATCHED',
    adjustment_id UUID REFERENCES stock_adjustments(adjustment_id),
    counted_by_user_id UUID NOT NULL,
    counted_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- MODULE 23: PHYSICAL INVENTORY & OPERATIONAL STOCK TRUTH
-- ============================================================

CREATE TYPE commodity_unit_enum AS ENUM ('KG', 'METRIC_TON', 'BAG_50KG', 'BAG_100KG');

-- Physical inventory positions materialized view / table (derived from ledger)
CREATE TABLE IF NOT EXISTS physical_inventory_snapshots (
    snapshot_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    warehouse_id UUID NOT NULL REFERENCES warehouses(warehouse_id),
    lot_id UUID NOT NULL REFERENCES commodity_lots(lot_id),
    commodity_code VARCHAR(50) REFERENCES commodity_master(commodity_code),
    owner_party_id UUID REFERENCES parties(party_id),
    storage_bin_id UUID REFERENCES storage_bins(bin_id),
    on_hand_kg NUMERIC(14, 2) NOT NULL DEFAULT 0.00 CHECK (on_hand_kg >= 0),
    reserved_kg NUMERIC(14, 2) NOT NULL DEFAULT 0.00 CHECK (reserved_kg >= 0),
    allocated_kg NUMERIC(14, 2) NOT NULL DEFAULT 0.00 CHECK (allocated_kg >= 0),
    held_kg NUMERIC(14, 2) NOT NULL DEFAULT 0.00 CHECK (held_kg >= 0),
    quarantined_kg NUMERIC(14, 2) NOT NULL DEFAULT 0.00 CHECK (quarantined_kg >= 0),
    damaged_kg NUMERIC(14, 2) NOT NULL DEFAULT 0.00 CHECK (damaged_kg >= 0),
    available_kg NUMERIC(14, 2) NOT NULL DEFAULT 0.00 CHECK (available_kg >= 0),
    first_intake_at TIMESTAMPTZ,
    last_movement_at TIMESTAMPTZ,
    as_of_timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_wh_lot_owner UNIQUE (warehouse_id, lot_id, owner_party_id)
);

CREATE INDEX idx_phys_inv_wh ON physical_inventory_snapshots(warehouse_id);
CREATE INDEX idx_phys_inv_lot ON physical_inventory_snapshots(lot_id);
CREATE INDEX idx_phys_inv_commodity ON physical_inventory_snapshots(commodity_code);
CREATE INDEX idx_phys_inv_available ON physical_inventory_snapshots(commodity_code, available_kg);

-- ============================================================
-- MODULE 24: QUALITY CONTROL & GRADING SYSTEM
-- ============================================================

CREATE TYPE quality_data_type_enum AS ENUM ('NUMERIC', 'PERCENTAGE', 'CATEGORICAL', 'BOOLEAN');
CREATE TYPE inspection_stage_enum AS ENUM ('HARVEST', 'RECEIVING', 'STORAGE', 'DISPATCH', 'PRE_TRADE', 'DISPUTE');
CREATE TYPE inspection_status_enum AS ENUM (
    'REQUESTED', 'SCHEDULED', 'SAMPLED', 'IN_PROGRESS', 'COMPLETED',
    'UNDER_REVIEW', 'APPROVED', 'REJECTED', 'CONDITIONAL', 'QUARANTINED', 'RELEASED', 'DISPOSED'
);

CREATE TABLE IF NOT EXISTS quality_standards (
    standard_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    standard_code VARCHAR(64) UNIQUE NOT NULL,
    standard_name VARCHAR(255) NOT NULL,
    commodity_code VARCHAR(50) NOT NULL REFERENCES commodity_master(commodity_code),
    organization_id UUID,
    project_id UUID,
    version INT NOT NULL DEFAULT 1,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    attributes JSONB NOT NULL DEFAULT '[]'::jsonb,
    grade_rules JSONB NOT NULL DEFAULT '[]'::jsonb,
    default_sampling_method VARCHAR(100),
    min_sample_weight_grams NUMERIC(10, 2),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_standard_commodity_version UNIQUE (commodity_code, version, organization_id)
);

CREATE INDEX idx_qs_commodity ON quality_standards(commodity_code);
CREATE INDEX idx_qs_org ON quality_standards(organization_id);

CREATE TABLE IF NOT EXISTS quality_inspections (
    inspection_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    inspection_number VARCHAR(64) UNIQUE NOT NULL,
    standard_id UUID NOT NULL REFERENCES quality_standards(standard_id),
    standard_version INT NOT NULL DEFAULT 1,
    commodity_code VARCHAR(50) NOT NULL REFERENCES commodity_master(commodity_code),
    lot_id UUID NOT NULL REFERENCES commodity_lots(lot_id),
    warehouse_id UUID REFERENCES warehouses(warehouse_id),
    bin_id UUID REFERENCES storage_bins(bin_id),
    receiving_id UUID,
    procurement_requirement_id UUID,
    order_id UUID,
    supplier_party_id UUID REFERENCES parties(party_id),
    owner_party_id UUID NOT NULL REFERENCES parties(party_id),
    organization_id UUID,
    project_id UUID,
    stage inspection_stage_enum NOT NULL DEFAULT 'RECEIVING',
    status inspection_status_enum NOT NULL DEFAULT 'REQUESTED',
    assigned_inspector_user_id UUID,
    evaluation JSONB,
    final_grade VARCHAR(20),
    reviewed_by_user_id UUID,
    reviewed_at TIMESTAMPTZ,
    review_notes TEXT,
    evidence_document_ids TEXT[] DEFAULT '{}',
    notes TEXT,
    requested_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    completed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_qi_lot ON quality_inspections(lot_id);
CREATE INDEX idx_qi_wh ON quality_inspections(warehouse_id);
CREATE INDEX idx_qi_commodity ON quality_inspections(commodity_code);
CREATE INDEX idx_qi_status ON quality_inspections(status);
CREATE INDEX idx_qi_org ON quality_inspections(organization_id);

CREATE TABLE IF NOT EXISTS inspection_samples (
    sample_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    inspection_id UUID NOT NULL REFERENCES quality_inspections(inspection_id) ON DELETE CASCADE,
    sample_number VARCHAR(64) NOT NULL,
    sample_weight_kg NUMERIC(8, 3) NOT NULL,
    sampling_method VARCHAR(100) NOT NULL,
    sample_source VARCHAR(50) NOT NULL,
    sample_location VARCHAR(100),
    sampled_by_user_id UUID NOT NULL,
    sampled_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    notes TEXT
);

CREATE INDEX idx_is_inspection ON inspection_samples(inspection_id);

CREATE TABLE IF NOT EXISTS quality_measurements (
    measurement_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    inspection_id UUID NOT NULL REFERENCES quality_inspections(inspection_id) ON DELETE CASCADE,
    sample_id UUID REFERENCES inspection_samples(sample_id) ON DELETE SET NULL,
    attribute_code VARCHAR(64) NOT NULL,
    numeric_value NUMERIC(12, 4),
    string_value VARCHAR(255),
    boolean_value BOOLEAN,
    unit VARCHAR(32) NOT NULL,
    inspector_user_id UUID NOT NULL,
    observed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    is_compliant BOOLEAN NOT NULL DEFAULT TRUE,
    variance_from_target NUMERIC(10, 4)
);

CREATE INDEX idx_qm_inspection ON quality_measurements(inspection_id);
CREATE INDEX idx_qm_attr ON quality_measurements(attribute_code);

CREATE TABLE IF NOT EXISTS quality_overrides (
    override_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    inspection_id UUID NOT NULL REFERENCES quality_inspections(inspection_id) ON DELETE CASCADE,
    original_grade VARCHAR(20) NOT NULL,
    new_grade VARCHAR(20) NOT NULL,
    original_decision VARCHAR(30) NOT NULL,
    new_decision VARCHAR(30) NOT NULL,
    reason TEXT NOT NULL,
    overridden_by_user_id UUID NOT NULL,
    overridden_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_qo_inspection ON quality_overrides(inspection_id);

-- ============================================================
-- MODULE 25: LOGISTICS & TRANSPORTATION
-- ============================================================

CREATE TABLE IF NOT EXISTS logistics_requests (
    request_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    request_number VARCHAR(64) UNIQUE NOT NULL,
    request_type VARCHAR(50) NOT NULL,
    source_warehouse_id UUID,
    source_location_name VARCHAR(255) NOT NULL,
    destination_warehouse_id UUID,
    destination_party_id UUID,
    destination_location_name VARCHAR(255) NOT NULL,
    origin_party_id UUID,
    commodity_code VARCHAR(32) NOT NULL,
    lot_id UUID,
    target_quantity_kg NUMERIC(12, 3) NOT NULL,
    urgency VARCHAR(30) NOT NULL DEFAULT 'STANDARD',
    status VARCHAR(30) NOT NULL DEFAULT 'PENDING',
    shipment_id UUID,
    order_id UUID,
    contract_id UUID,
    transfer_id UUID,
    requested_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    fulfilled_date TIMESTAMPTZ,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_lr_status ON logistics_requests(status);
CREATE INDEX idx_lr_type ON logistics_requests(request_type);
CREATE INDEX idx_lr_lot ON logistics_requests(lot_id);

CREATE TABLE IF NOT EXISTS shipments (
    shipment_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    shipment_number VARCHAR(64) UNIQUE NOT NULL,
    logistics_request_id UUID REFERENCES logistics_requests(request_id) ON DELETE SET NULL,
    shipment_type VARCHAR(50) NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'DRAFT',
    origin_warehouse_id UUID,
    origin_location_name VARCHAR(255) NOT NULL,
    destination_warehouse_id UUID,
    destination_party_id UUID,
    destination_location_name VARCHAR(255) NOT NULL,
    transporter_id UUID NOT NULL,
    vehicle_id UUID NOT NULL,
    driver_id UUID NOT NULL,
    waybill_id UUID NOT NULL,
    waybill_number VARCHAR(64) NOT NULL,
    total_gross_weight_kg NUMERIC(12, 3) NOT NULL DEFAULT 0,
    total_tare_weight_kg NUMERIC(12, 3) NOT NULL DEFAULT 0,
    total_net_weight_kg NUMERIC(12, 3) NOT NULL DEFAULT 0,
    security_seal_numbers TEXT[] DEFAULT '{}',
    estimated_departure_time TIMESTAMPTZ NOT NULL,
    actual_departure_time TIMESTAMPTZ,
    estimated_arrival_time TIMESTAMPTZ NOT NULL,
    actual_arrival_time TIMESTAMPTZ,
    freight_cost_ngn NUMERIC(12, 2) NOT NULL DEFAULT 0,
    freight_payment_status VARCHAR(30) NOT NULL DEFAULT 'PENDING',
    pod_id UUID,
    shrinkage_tolerance_pct NUMERIC(5, 2) NOT NULL DEFAULT 1.0,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_shipment_status ON shipments(status);
CREATE INDEX idx_shipment_transporter ON shipments(transporter_id);
CREATE INDEX idx_shipment_waybill ON shipments(waybill_id);

CREATE TABLE IF NOT EXISTS shipment_items (
    item_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    shipment_id UUID NOT NULL REFERENCES shipments(shipment_id) ON DELETE CASCADE,
    lot_id UUID NOT NULL,
    commodity_code VARCHAR(32) NOT NULL,
    commodity_name VARCHAR(128),
    grade VARCHAR(20),
    bag_count INT,
    gross_weight_kg NUMERIC(12, 3) NOT NULL,
    tare_weight_kg NUMERIC(12, 3) NOT NULL,
    net_weight_kg NUMERIC(12, 3) NOT NULL,
    allocated_storage_bin_id UUID
);

CREATE INDEX idx_si_shipment ON shipment_items(shipment_id);
CREATE INDEX idx_si_lot ON shipment_items(lot_id);

CREATE TABLE IF NOT EXISTS tracking_events (
    event_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    shipment_id UUID NOT NULL REFERENCES shipments(shipment_id) ON DELETE CASCADE,
    event_type VARCHAR(50) NOT NULL,
    timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    location_name VARCHAR(255) NOT NULL,
    latitude NUMERIC(9, 6),
    longitude NUMERIC(9, 6),
    description TEXT NOT NULL,
    recorded_by_user_id UUID NOT NULL,
    delay_minutes INT DEFAULT 0,
    metadata JSONB DEFAULT '{}'
);

CREATE INDEX idx_te_shipment ON tracking_events(shipment_id);
CREATE INDEX idx_te_type ON tracking_events(event_type);

CREATE TABLE IF NOT EXISTS delivery_exceptions (
    exception_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    shipment_id UUID NOT NULL REFERENCES shipments(shipment_id) ON DELETE CASCADE,
    exception_type VARCHAR(50) NOT NULL,
    severity VARCHAR(20) NOT NULL DEFAULT 'MODERATE',
    description TEXT NOT NULL,
    dispatched_weight_kg NUMERIC(12, 3),
    received_weight_kg NUMERIC(12, 3),
    discrepancy_kg NUMERIC(12, 3),
    status VARCHAR(30) NOT NULL DEFAULT 'OPEN',
    resolution_notes TEXT,
    reported_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    resolved_at TIMESTAMPTZ,
    reported_by_user_id UUID NOT NULL
);

CREATE INDEX idx_de_shipment ON delivery_exceptions(shipment_id);
CREATE INDEX idx_de_status ON delivery_exceptions(status);

CREATE TABLE IF NOT EXISTS logistics_routes (
    route_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    route_code VARCHAR(64) UNIQUE NOT NULL,
    route_name VARCHAR(255) NOT NULL,
    origin_name VARCHAR(255) NOT NULL,
    destination_name VARCHAR(255) NOT NULL,
    distance_km NUMERIC(8, 2) NOT NULL,
    estimated_hours NUMERIC(6, 2) NOT NULL,
    corridor_name VARCHAR(128) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE INDEX idx_lr_code ON logistics_routes(route_code);-- ============================================================
-- MODULE 26: ORDERS, DELIVERY & PROOF OF DELIVERY
-- ============================================================

CREATE TABLE IF NOT EXISTS orders (
    order_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_number VARCHAR(64) UNIQUE NOT NULL,
    parent_order_id UUID REFERENCES orders(order_id) ON DELETE SET NULL,
    order_type VARCHAR(32) NOT NULL DEFAULT 'MARKETPLACE',
    source VARCHAR(32) NOT NULL DEFAULT 'MARKETPLACE',
    contract_id VARCHAR(64),
    procurement_requirement_id VARCHAR(64),
    buyer_party_id UUID NOT NULL REFERENCES parties(party_id),
    seller_party_id VARCHAR(64) NOT NULL,
    organization_id UUID,
    project_id UUID,
    currency VARCHAR(8) NOT NULL DEFAULT 'NGN',
    subtotal NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
    delivery_fee NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
    platform_fee NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
    tax_amount NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
    discount_amount NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
    total_order_value NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
    payment_status VARCHAR(32) NOT NULL DEFAULT 'PENDING',
    fulfillment_status VARCHAR(32) NOT NULL DEFAULT 'UNFULFILLED',
    status VARCHAR(32) NOT NULL DEFAULT 'DRAFT',
    delivery_recipient_name VARCHAR(255),
    delivery_recipient_phone VARCHAR(64),
    delivery_recipient_email VARCHAR(255),
    delivery_address TEXT,
    delivery_city VARCHAR(128),
    delivery_state_province VARCHAR(128),
    delivery_country VARCHAR(64) DEFAULT 'NGA',
    delivery_instructions TEXT,
    expected_delivery_date TIMESTAMPTZ,
    settlement_eligible BOOLEAN NOT NULL DEFAULT FALSE,
    settlement_status VARCHAR(32) DEFAULT 'NOT_READY',
    dispute_status VARCHAR(32) DEFAULT 'NONE',
    dispute_reason TEXT,
    notes TEXT,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    completed_at TIMESTAMPTZ,
    cancelled_at TIMESTAMPTZ
);

CREATE INDEX idx_orders_number ON orders(order_number);
CREATE INDEX idx_orders_buyer ON orders(buyer_party_id);
CREATE INDEX idx_orders_seller ON orders(seller_party_id);
CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_orders_payment_status ON orders(payment_status);
CREATE INDEX idx_orders_fulfillment_status ON orders(fulfillment_status);
CREATE INDEX idx_orders_parent ON orders(parent_order_id);

CREATE TABLE IF NOT EXISTS order_items (
    item_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_id UUID NOT NULL REFERENCES orders(order_id) ON DELETE CASCADE,
    listing_id VARCHAR(64),
    seller_party_id VARCHAR(64),
    seller_name VARCHAR(255),
    commodity_code VARCHAR(32) NOT NULL REFERENCES commodity_master(commodity_code),
    commodity_name VARCHAR(128),
    lot_id UUID,
    warehouse_id UUID,
    reservation_id VARCHAR(64),
    quantity_mt NUMERIC(12, 4) NOT NULL,
    quantity_kg NUMERIC(12, 2) NOT NULL,
    dispatched_quantity_kg NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    delivered_quantity_kg NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    unit_price NUMERIC(14, 2) NOT NULL,
    quality_grade VARCHAR(20) NOT NULL DEFAULT 'GRADE_1',
    subtotal_value NUMERIC(14, 2) NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'PENDING',
    notes TEXT
);

CREATE INDEX idx_order_items_order ON order_items(order_id);
CREATE INDEX idx_order_items_lot ON order_items(lot_id);
CREATE INDEX idx_order_items_commodity ON order_items(commodity_code);

CREATE TABLE IF NOT EXISTS order_fulfillments (
    fulfillment_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_id UUID NOT NULL REFERENCES orders(order_id) ON DELETE CASCADE,
    seller_party_id VARCHAR(64) NOT NULL,
    shipment_id UUID REFERENCES shipments(shipment_id) ON DELETE SET NULL,
    waybill_number VARCHAR(64),
    carrier_name VARCHAR(255),
    allocated_warehouse_id UUID,
    item_ids JSONB NOT NULL DEFAULT '[]',
    status VARCHAR(32) NOT NULL DEFAULT 'UNFULFILLED',
    dispatched_at TIMESTAMPTZ,
    delivered_at TIMESTAMPTZ,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_of_order ON order_fulfillments(order_id);
CREATE INDEX idx_of_shipment ON order_fulfillments(shipment_id);

CREATE TABLE IF NOT EXISTS order_timeline_events (
    event_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_id UUID NOT NULL REFERENCES orders(order_id) ON DELETE CASCADE,
    event_type VARCHAR(64) NOT NULL,
    timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    actor_user_id UUID,
    actor_name VARCHAR(255),
    reference_id VARCHAR(128),
    metadata JSONB DEFAULT '{}'
);

CREATE INDEX idx_ote_order ON order_timeline_events(order_id);
CREATE INDEX idx_ote_type ON order_timeline_events(event_type);

-- ============================================================
-- MODULE 27: MADOX PAYMENT ARCHITECTURE
-- ============================================================

CREATE TABLE IF NOT EXISTS payment_intents (
    intent_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    intent_reference VARCHAR(100) UNIQUE NOT NULL,
    order_id UUID REFERENCES orders(order_id) ON DELETE SET NULL,
    payer_party_id UUID NOT NULL REFERENCES parties(party_id),
    payer_email VARCHAR(255),
    payer_name VARCHAR(255),
    beneficiary_party_id UUID REFERENCES parties(party_id),
    amount NUMERIC(16, 2) NOT NULL,
    currency VARCHAR(3) NOT NULL DEFAULT 'NGN',
    purpose VARCHAR(50) NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'CREATED',
    idempotency_key VARCHAR(100) UNIQUE NOT NULL,
    selected_provider VARCHAR(50),
    provider_reference VARCHAR(128),
    payment_method_type VARCHAR(32),
    fee_amount NUMERIC(14, 2) DEFAULT 0.00,
    paid_amount NUMERIC(16, 2) DEFAULT 0.00,
    refunded_amount NUMERIC(16, 2) DEFAULT 0.00,
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    metadata JSONB DEFAULT '{}'
);

CREATE INDEX idx_pi_reference ON payment_intents(intent_reference);
CREATE INDEX idx_pi_order ON payment_intents(order_id);
CREATE INDEX idx_pi_payer ON payment_intents(payer_party_id);
CREATE INDEX idx_pi_status ON payment_intents(status);

CREATE TABLE IF NOT EXISTS payment_transactions (
    transaction_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    transaction_reference VARCHAR(100) UNIQUE NOT NULL,
    intent_id UUID NOT NULL REFERENCES payment_intents(intent_id) ON DELETE CASCADE,
    order_id UUID REFERENCES orders(order_id) ON DELETE SET NULL,
    payer_party_id UUID NOT NULL REFERENCES parties(party_id),
    beneficiary_party_id UUID REFERENCES parties(party_id),
    amount NUMERIC(16, 2) NOT NULL,
    currency VARCHAR(3) NOT NULL DEFAULT 'NGN',
    provider VARCHAR(50) NOT NULL,
    provider_transaction_id VARCHAR(128) NOT NULL,
    provider_reference VARCHAR(128),
    payment_method VARCHAR(32) NOT NULL,
    payment_method_details JSONB DEFAULT '{}',
    status VARCHAR(30) NOT NULL DEFAULT 'PENDING',
    provider_fee NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
    platform_fee NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
    net_amount NUMERIC(16, 2) NOT NULL DEFAULT 0.00,
    paid_at TIMESTAMPTZ,
    failure_code VARCHAR(64),
    failure_message TEXT,
    is_reconciled BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    metadata JSONB DEFAULT '{}'
);

CREATE INDEX idx_ptx_intent ON payment_transactions(intent_id);
CREATE INDEX idx_ptx_order ON payment_transactions(order_id);
CREATE INDEX idx_ptx_provider ON payment_transactions(provider);
CREATE INDEX idx_ptx_provider_tx ON payment_transactions(provider_transaction_id);
CREATE INDEX idx_ptx_status ON payment_transactions(status);

CREATE TABLE IF NOT EXISTS payment_refunds (
    refund_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    refund_reference VARCHAR(100) UNIQUE NOT NULL,
    transaction_id UUID NOT NULL REFERENCES payment_transactions(transaction_id) ON DELETE CASCADE,
    intent_id UUID NOT NULL REFERENCES payment_intents(intent_id) ON DELETE CASCADE,
    order_id UUID REFERENCES orders(order_id) ON DELETE SET NULL,
    amount NUMERIC(16, 2) NOT NULL,
    currency VARCHAR(3) NOT NULL DEFAULT 'NGN',
    reason TEXT NOT NULL,
    requested_by_user_id UUID NOT NULL REFERENCES users(user_id),
    approved_by_user_id UUID REFERENCES users(user_id),
    status VARCHAR(30) NOT NULL DEFAULT 'REQUESTED',
    provider_refund_id VARCHAR(128),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    processed_at TIMESTAMPTZ,
    metadata JSONB DEFAULT '{}'
);

CREATE INDEX idx_pref_tx ON payment_refunds(transaction_id);
CREATE INDEX idx_pref_status ON payment_refunds(status);

CREATE TABLE IF NOT EXISTS inbound_webhooks (
    webhook_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    provider VARCHAR(50) NOT NULL,
    event_id VARCHAR(128) NOT NULL,
    event_type VARCHAR(100) NOT NULL,
    payload JSONB NOT NULL,
    raw_body_hash VARCHAR(128),
    signature_verified BOOLEAN NOT NULL DEFAULT FALSE,
    processed_status VARCHAR(30) NOT NULL DEFAULT 'RECEIVED',
    processing_error TEXT,
    received_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    processed_at TIMESTAMPTZ,
    CONSTRAINT uq_webhook_provider_event UNIQUE (provider, event_id)
);

CREATE INDEX idx_wh_provider ON inbound_webhooks(provider);
CREATE INDEX idx_wh_event_id ON inbound_webhooks(event_id);
CREATE INDEX idx_wh_status ON inbound_webhooks(processed_status);

CREATE TABLE IF NOT EXISTS payment_reconciliations (
    reconciliation_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    intent_id UUID REFERENCES payment_intents(intent_id) ON DELETE SET NULL,
    transaction_id UUID REFERENCES payment_transactions(transaction_id) ON DELETE SET NULL,
    order_id UUID REFERENCES orders(order_id) ON DELETE SET NULL,
    provider VARCHAR(50) NOT NULL,
    discrepancy_type VARCHAR(64) NOT NULL,
    expected_amount NUMERIC(16, 2),
    actual_amount NUMERIC(16, 2),
    expected_currency VARCHAR(3),
    actual_currency VARCHAR(3),
    expected_status VARCHAR(30),
    actual_status VARCHAR(30),
    severity VARCHAR(20) NOT NULL DEFAULT 'MEDIUM',
    resolution_status VARCHAR(30) NOT NULL DEFAULT 'OPEN',
    resolved_by_user_id UUID REFERENCES users(user_id),
    resolution_notes TEXT,
    detected_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    resolved_at TIMESTAMPTZ
);

CREATE INDEX idx_prec_provider ON payment_reconciliations(provider);
CREATE INDEX idx_prec_type ON payment_reconciliations(discrepancy_type);
CREATE INDEX idx_prec_status ON payment_reconciliations(resolution_status);

CREATE TABLE IF NOT EXISTS provider_configurations (
    provider_name VARCHAR(50) PRIMARY KEY,
    display_name VARCHAR(100) NOT NULL,
    is_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    is_default BOOLEAN NOT NULL DEFAULT FALSE,
    environment VARCHAR(20) NOT NULL DEFAULT 'SANDBOX',
    supported_currencies TEXT[] NOT NULL DEFAULT ARRAY['NGN'],
    supported_methods TEXT[] NOT NULL DEFAULT ARRAY['CARD', 'BANK_TRANSFER'],
    min_transaction_amount NUMERIC(14, 2) NOT NULL DEFAULT 100.00,
    max_transaction_amount NUMERIC(14, 2) NOT NULL DEFAULT 50000000.00,
    daily_transaction_limit NUMERIC(14, 2) NOT NULL DEFAULT 200000000.00,
    fee_structure JSONB NOT NULL DEFAULT '{"fixedFee": 0, "percentageFee": 1.5, "cap": 2500}'::jsonb,
    webhook_secret_hash VARCHAR(255),
    capabilities JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- MODULE 29: FEES, COMMISSIONS, SETTLEMENT & RECONCILIATION
-- ============================================================

CREATE TYPE fee_scope_enum AS ENUM ('PLATFORM_DEFAULT', 'ORGANIZATION', 'PROJECT', 'OPERATIONAL_CONTEXT');
CREATE TYPE fee_type_enum AS ENUM ('FIXED', 'PERCENTAGE', 'COMBINED');
CREATE TYPE settlement_status_enum AS ENUM ('CALCULATED', 'APPROVED', 'RECORDED_IN_LEDGER', 'PAYOUT_INITIATED', 'PAYOUT_CONFIRMED', 'FAILED', 'UNDER_INVESTIGATION', 'REVERSED');
CREATE TYPE financial_account_code_enum AS ENUM (
    'ACCOUNTS_RECEIVABLE_ESCROW',
    'PLATFORM_FEE_REVENUE',
    'COMMISSION_EXPENSE',
    'COMMISSION_REVENUE',
    'PROVIDER_FEE_EXPENSE',
    'VENDOR_SETTLEMENT_PAYABLE',
    'FARMER_PAYOUT_PAYABLE',
    'SETTLEMENT_DISBURSEMENT',
    'REFUND_EXPENSE'
);

CREATE TABLE IF NOT EXISTS fee_rules (
    rule_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    rule_code VARCHAR(100) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    scope fee_scope_enum NOT NULL DEFAULT 'PLATFORM_DEFAULT',
    organization_id UUID REFERENCES organizations(organization_id) ON DELETE CASCADE,
    project_id UUID REFERENCES projects(project_id) ON DELETE CASCADE,
    transaction_type VARCHAR(50) NOT NULL,
    fee_type fee_type_enum NOT NULL DEFAULT 'COMBINED',
    percentage_rate NUMERIC(8, 4) NOT NULL DEFAULT 0.0000,
    fixed_amount NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
    min_fee NUMERIC(14, 2),
    max_fee NUMERIC(14, 2),
    currency VARCHAR(3) NOT NULL DEFAULT 'NGN',
    effective_from TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    effective_to TIMESTAMPTZ,
    version INT NOT NULL DEFAULT 1,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    is_exempt BOOLEAN NOT NULL DEFAULT FALSE,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_fr_type ON fee_rules(transaction_type);
CREATE INDEX idx_fr_scope ON fee_rules(scope);
CREATE INDEX idx_fr_active ON fee_rules(is_active);

CREATE TABLE IF NOT EXISTS commission_rules (
    commission_rule_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    rule_code VARCHAR(100) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    recipient_party_id UUID NOT NULL REFERENCES parties(party_id),
    recipient_role VARCHAR(50) NOT NULL,
    transaction_type VARCHAR(50) NOT NULL,
    vendor_party_id UUID REFERENCES parties(party_id),
    organization_id UUID REFERENCES organizations(organization_id),
    percentage_rate NUMERIC(8, 4) NOT NULL DEFAULT 0.0000,
    fixed_amount NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
    min_commission NUMERIC(14, 2),
    max_commission NUMERIC(14, 2),
    currency VARCHAR(3) NOT NULL DEFAULT 'NGN',
    effective_from TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    effective_to TIMESTAMPTZ,
    version INT NOT NULL DEFAULT 1,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_cr_party ON commission_rules(recipient_party_id);
CREATE INDEX idx_cr_vendor ON commission_rules(vendor_party_id);

CREATE TABLE IF NOT EXISTS settlement_obligations (
    settlement_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    settlement_reference VARCHAR(100) UNIQUE NOT NULL,
    source_type VARCHAR(50) NOT NULL,
    source_id VARCHAR(100) NOT NULL,
    order_number VARCHAR(100),
    payer_party_id UUID NOT NULL REFERENCES parties(party_id),
    beneficiary_party_id UUID NOT NULL REFERENCES parties(party_id),
    beneficiary_name VARCHAR(255),
    beneficiary_account JSONB NOT NULL DEFAULT '{}'::jsonb,
    gross_amount NUMERIC(16, 2) NOT NULL,
    platform_fee NUMERIC(16, 2) NOT NULL DEFAULT 0.00,
    commission_amount NUMERIC(16, 2) NOT NULL DEFAULT 0.00,
    provider_fee NUMERIC(16, 2) NOT NULL DEFAULT 0.00,
    deductions_total NUMERIC(16, 2) NOT NULL DEFAULT 0.00,
    net_payable_amount NUMERIC(16, 2) NOT NULL,
    currency VARCHAR(3) NOT NULL DEFAULT 'NGN',
    status settlement_status_enum NOT NULL DEFAULT 'CALCULATED',
    calculation_breakdown JSONB NOT NULL DEFAULT '{}'::jsonb,
    approved_by_user_id UUID REFERENCES users(user_id),
    approved_at TIMESTAMPTZ,
    approval_notes TEXT,
    payout_transaction_id VARCHAR(100),
    payout_provider VARCHAR(50),
    payout_reference VARCHAR(100),
    payout_initiated_at TIMESTAMPTZ,
    payout_confirmed_at TIMESTAMPTZ,
    payout_error TEXT,
    ledger_entry_ids TEXT[] NOT NULL DEFAULT ARRAY[]::text[],
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_so_beneficiary ON settlement_obligations(beneficiary_party_id);
CREATE INDEX idx_so_source ON settlement_obligations(source_id);
CREATE INDEX idx_so_status ON settlement_obligations(status);

CREATE TABLE IF NOT EXISTS financial_ledger_entries (
    ledger_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    entry_number VARCHAR(100) UNIQUE NOT NULL,
    settlement_id UUID REFERENCES settlement_obligations(settlement_id),
    order_id VARCHAR(100),
    transaction_id VARCHAR(100),
    account_code financial_account_code_enum NOT NULL,
    entry_type VARCHAR(10) NOT NULL, -- 'DEBIT' or 'CREDIT'
    amount NUMERIC(16, 2) NOT NULL,
    currency VARCHAR(3) NOT NULL DEFAULT 'NGN',
    party_id UUID REFERENCES parties(party_id),
    narration TEXT NOT NULL,
    timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    idempotency_key VARCHAR(100),
    block_hash VARCHAR(64)
);

CREATE INDEX idx_fle_settlement ON financial_ledger_entries(settlement_id);
CREATE INDEX idx_fle_party ON financial_ledger_entries(party_id);
CREATE INDEX idx_fle_code ON financial_ledger_entries(account_code);

CREATE TABLE IF NOT EXISTS financial_discrepancies (
    discrepancy_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    discrepancy_code VARCHAR(100) UNIQUE NOT NULL,
    source_category VARCHAR(50) NOT NULL,
    discrepancy_type VARCHAR(50) NOT NULL,
    expected_value TEXT NOT NULL,
    actual_value TEXT NOT NULL,
    difference NUMERIC(16, 2),
    currency VARCHAR(3) DEFAULT 'NGN',
    entity_reference VARCHAR(100) NOT NULL,
    severity VARCHAR(20) NOT NULL DEFAULT 'MEDIUM',
    status VARCHAR(30) NOT NULL DEFAULT 'OPEN',
    investigation_notes TEXT,
    resolved_by_user_id UUID REFERENCES users(user_id),
    detected_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    resolved_at TIMESTAMPTZ
);

CREATE INDEX idx_fd_status ON financial_discrepancies(status);
CREATE INDEX idx_fd_severity ON financial_discrepancies(severity);

-- ============================================================
-- MODULE 30: FINANCE PANEL & FINANCIAL ADJUSTMENTS
-- ============================================================

CREATE TYPE adjustment_type_enum AS ENUM (
    'FEE_REBATE',
    'GOODWILL_CREDIT',
    'PENALTY_LEVY',
    'LEDGER_CORRECTION',
    'WRITE_OFF'
);

CREATE TYPE adjustment_status_enum AS ENUM (
    'PENDING_APPROVAL',
    'APPROVED',
    'REJECTED'
);

CREATE TABLE IF NOT EXISTS financial_adjustments (
    adjustment_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    adjustment_reference VARCHAR(100) UNIQUE NOT NULL,
    related_entity_type VARCHAR(50) NOT NULL,
    related_entity_id VARCHAR(100) NOT NULL,
    adjustment_type adjustment_type_enum NOT NULL,
    direction VARCHAR(10) NOT NULL, -- 'DEBIT' or 'CREDIT'
    target_account VARCHAR(50) NOT NULL,
    balancing_account VARCHAR(50) NOT NULL,
    amount NUMERIC(16, 2) NOT NULL,
    currency VARCHAR(3) NOT NULL DEFAULT 'NGN',
    reason TEXT NOT NULL,
    supporting_doc_url TEXT,
    status adjustment_status_enum NOT NULL DEFAULT 'PENDING_APPROVAL',
    requested_by_user_id UUID REFERENCES users(user_id) NOT NULL,
    requested_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    approved_by_user_id UUID REFERENCES users(user_id),
    approved_at TIMESTAMPTZ,
    rejection_reason TEXT,
    ledger_entry_ids TEXT[],
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_fa_status ON financial_adjustments(status);
CREATE INDEX idx_fa_entity ON financial_adjustments(related_entity_id);
CREATE INDEX idx_fa_requester ON financial_adjustments(requested_by_user_id);

-- ============================================================
-- MODULE 31: FINANCING, GRANTS & CAPITAL ACCESS
-- ============================================================

CREATE TYPE funding_provider_type_enum AS ENUM (
    'COMMERCIAL_BANK',
    'DEVELOPMENT_FINANCE',
    'GRANT_DONOR',
    'IMPACT_FUND',
    'MICROFINANCE',
    'COOPERATIVE_FUND',
    'GOVERNMENT_AGENCY'
);

CREATE TYPE funding_provider_status_enum AS ENUM (
    'PENDING_VERIFICATION',
    'VERIFIED',
    'REJECTED',
    'SUSPENDED'
);

CREATE TYPE opportunity_type_enum AS ENUM (
    'LOAN',
    'WORKING_CAPITAL',
    'EQUIPMENT_FINANCING',
    'INPUT_FINANCING',
    'GRANT',
    'SUBSIDY',
    'DEVELOPMENT_PROGRAM',
    'COOPERATIVE_FINANCING'
);

CREATE TYPE opportunity_status_enum AS ENUM (
    'DRAFT',
    'PUBLISHED',
    'SUSPENDED',
    'EXPIRED',
    'CLOSED'
);

CREATE TYPE opportunity_verification_status_enum AS ENUM (
    'UNVERIFIED',
    'VERIFIED',
    'REJECTED'
);

CREATE TYPE application_status_enum AS ENUM (
    'DRAFT',
    'SUBMITTED',
    'UNDER_INITIAL_REVIEW',
    'ADDITIONAL_INFO_REQUESTED',
    'DOCUMENTS_PENDING',
    'ELIGIBLE_FOR_CONSIDERATION',
    'INELIGIBLE',
    'UNDER_PROVIDER_REVIEW',
    'APPROVED',
    'DECLINED',
    'WITHDRAWN',
    'EXPIRED',
    'CLOSED'
);

CREATE TYPE funding_decision_status_enum AS ENUM (
    'APPROVED',
    'DECLINED',
    'CONDITIONALLY_APPROVED',
    'REFERRED'
);

CREATE TYPE disbursement_status_enum AS ENUM (
    'PROPOSED',
    'APPROVED',
    'SCHEDULED',
    'INITIATED',
    'CONFIRMED',
    'FAILED',
    'CANCELLED'
);

CREATE TABLE IF NOT EXISTS funding_providers (
    provider_id VARCHAR(64) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    organization_id UUID REFERENCES organizations(organization_id),
    provider_type funding_provider_type_enum NOT NULL,
    contact_email VARCHAR(255) NOT NULL,
    contact_phone VARCHAR(50) NOT NULL,
    website VARCHAR(255),
    supported_regions TEXT[] NOT NULL DEFAULT '{}',
    supported_commodities TEXT[] NOT NULL DEFAULT '{}',
    verification_status funding_provider_status_enum NOT NULL DEFAULT 'PENDING_VERIFICATION',
    verified_by_user_id UUID REFERENCES users(user_id),
    verified_at TIMESTAMPTZ,
    relationship_owner_user_id UUID REFERENCES users(user_id),
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS financing_opportunities (
    opportunity_id VARCHAR(64) PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    provider_id VARCHAR(64) REFERENCES funding_providers(provider_id) NOT NULL,
    opportunity_type opportunity_type_enum NOT NULL,
    target_participants TEXT[] NOT NULL DEFAULT '{}',
    supported_locations TEXT[] NOT NULL DEFAULT '{}',
    supported_commodities TEXT[] NOT NULL DEFAULT '{}',
    min_amount NUMERIC(16, 2) NOT NULL DEFAULT 0,
    max_amount NUMERIC(16, 2) NOT NULL,
    currency VARCHAR(3) NOT NULL DEFAULT 'NGN',
    interest_rate_pct NUMERIC(5, 2),
    tenor_months_min INT,
    tenor_months_max INT,
    criteria JSONB NOT NULL DEFAULT '{}'::jsonb,
    required_documents TEXT[] NOT NULL DEFAULT '{}',
    application_opening_date TIMESTAMPTZ NOT NULL,
    application_closing_date TIMESTAMPTZ NOT NULL,
    terms_and_conditions TEXT NOT NULL,
    application_instructions TEXT,
    status opportunity_status_enum NOT NULL DEFAULT 'DRAFT',
    verification_status opportunity_verification_status_enum NOT NULL DEFAULT 'UNVERIFIED',
    source VARCHAR(255) NOT NULL DEFAULT 'Madox Capital Desk',
    rule_version VARCHAR(32) NOT NULL DEFAULT 'v1.0',
    created_by_user_id UUID REFERENCES users(user_id) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS financing_applications (
    application_id VARCHAR(64) PRIMARY KEY,
    application_reference VARCHAR(100) UNIQUE NOT NULL,
    opportunity_id VARCHAR(64) REFERENCES financing_opportunities(opportunity_id) NOT NULL,
    provider_id VARCHAR(64) REFERENCES funding_providers(provider_id) NOT NULL,
    participant_id VARCHAR(64) REFERENCES participants(participant_id) NOT NULL,
    party_id VARCHAR(64) NOT NULL,
    organization_id UUID REFERENCES organizations(organization_id),
    project_id UUID REFERENCES projects(project_id),
    requested_amount NUMERIC(16, 2) NOT NULL,
    currency VARCHAR(3) NOT NULL DEFAULT 'NGN',
    purpose TEXT NOT NULL,
    tenor_months INT,
    status application_status_enum NOT NULL DEFAULT 'DRAFT',
    attached_documents JSONB NOT NULL DEFAULT '[]'::jsonb,
    info_requests JSONB NOT NULL DEFAULT '[]'::jsonb,
    internal_review_notes TEXT,
    readiness_snapshot JSONB NOT NULL DEFAULT '{}'::jsonb,
    timeline JSONB NOT NULL DEFAULT '[]'::jsonb,
    submitted_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS funding_decisions (
    decision_id VARCHAR(64) PRIMARY KEY,
    application_id VARCHAR(64) REFERENCES financing_applications(application_id) NOT NULL,
    decision funding_decision_status_enum NOT NULL,
    approved_amount NUMERIC(16, 2),
    currency VARCHAR(3) DEFAULT 'NGN',
    interest_rate_pct NUMERIC(5, 2),
    tenor_months INT,
    terms_and_conditions TEXT,
    rejection_reason TEXT,
    provider_reference VARCHAR(100),
    decided_by_user_id UUID REFERENCES users(user_id) NOT NULL,
    decided_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS financing_disbursements (
    disbursement_id VARCHAR(64) PRIMARY KEY,
    application_id VARCHAR(64) REFERENCES financing_applications(application_id) NOT NULL,
    disbursement_reference VARCHAR(100) UNIQUE NOT NULL,
    amount NUMERIC(16, 2) NOT NULL,
    currency VARCHAR(3) NOT NULL DEFAULT 'NGN',
    recipient_party_id VARCHAR(64) NOT NULL,
    status disbursement_status_enum NOT NULL DEFAULT 'PROPOSED',
    disbursement_method VARCHAR(50) NOT NULL DEFAULT 'BANK_TRANSFER',
    scheduled_date TIMESTAMPTZ,
    confirmed_at TIMESTAMPTZ,
    external_transaction_ref VARCHAR(100),
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_fop_provider ON financing_opportunities(provider_id);
CREATE INDEX idx_fop_status ON financing_opportunities(status);
CREATE INDEX idx_fapp_opp ON financing_applications(opportunity_id);
CREATE INDEX idx_fapp_part ON financing_applications(participant_id);
CREATE INDEX idx_fapp_status ON financing_applications(status);
CREATE INDEX idx_fdisb_app ON financing_disbursements(application_id);

-- ============================================================
-- MODULE 32: CUSTOMER CARE & TICKETING
-- ============================================================

CREATE TYPE support_ticket_status_enum AS ENUM (
    'OPEN', 'ASSIGNED', 'IN_PROGRESS', 'WAITING_FOR_REQUESTER', 
    'WAITING_FOR_INTERNAL_TEAM', 'ESCALATED', 'RESOLVED', 'CLOSED', 'REOPENED'
);

CREATE TYPE support_ticket_priority_enum AS ENUM (
    'LOW', 'NORMAL', 'HIGH', 'URGENT'
);

CREATE TYPE support_team_enum AS ENUM (
    'CUSTOMER_CARE', 'FINANCE_SUPPORT', 'LOGISTICS_SUPPORT', 
    'QUALITY_SUPPORT', 'FIELD_OPS_SUPPORT', 'TECHNICAL_SUPPORT', 'EXECUTIVE_MANAGEMENT'
);

CREATE TABLE IF NOT EXISTS support_tickets (
    ticket_id VARCHAR(64) PRIMARY KEY,
    ticket_number VARCHAR(64) UNIQUE NOT NULL,
    raised_by_party_id VARCHAR(64) NOT NULL,
    raised_by_user_id VARCHAR(64) NOT NULL,
    raised_by_email VARCHAR(255) NOT NULL,
    raised_by_name VARCHAR(255) NOT NULL,
    requester_role VARCHAR(64) NOT NULL,
    organization_id VARCHAR(64),
    category VARCHAR(64) NOT NULL,
    priority support_ticket_priority_enum NOT NULL DEFAULT 'NORMAL',
    subject VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    ticket_status support_ticket_status_enum NOT NULL DEFAULT 'OPEN',
    assigned_agent_user_id VARCHAR(64),
    assigned_agent_name VARCHAR(255),
    assigned_team support_team_enum DEFAULT 'CUSTOMER_CARE',
    related_entity_type VARCHAR(64),
    related_entity_id VARCHAR(64),
    related_entity_reference VARCHAR(100),
    resolution_notes TEXT,
    resolved_at TIMESTAMPTZ,
    resolved_by_user_id VARCHAR(64),
    resolved_by_name VARCHAR(255),
    closed_at TIMESTAMPTZ,
    closed_by_user_id VARCHAR(64),
    reopened_at TIMESTAMPTZ,
    reopen_reason TEXT,
    reopen_count INT NOT NULL DEFAULT 0,
    first_response_at TIMESTAMPTZ,
    last_message_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS ticket_messages (
    message_id VARCHAR(64) PRIMARY KEY,
    ticket_id VARCHAR(64) REFERENCES support_tickets(ticket_id) ON DELETE CASCADE NOT NULL,
    sender_user_id VARCHAR(64) NOT NULL,
    sender_party_id VARCHAR(64) NOT NULL,
    sender_name VARCHAR(255) NOT NULL,
    sender_role VARCHAR(64) NOT NULL,
    message_body TEXT NOT NULL,
    is_internal_note BOOLEAN NOT NULL DEFAULT FALSE,
    sent_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS ticket_status_history (
    transition_id VARCHAR(64) PRIMARY KEY,
    ticket_id VARCHAR(64) REFERENCES support_tickets(ticket_id) ON DELETE CASCADE NOT NULL,
    from_status support_ticket_status_enum NOT NULL,
    to_status support_ticket_status_enum NOT NULL,
    changed_by_user_id VARCHAR(64) NOT NULL,
    changed_by_name VARCHAR(255) NOT NULL,
    changed_by_role VARCHAR(64) NOT NULL,
    reason TEXT,
    timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS ticket_escalations (
    escalation_id VARCHAR(64) PRIMARY KEY,
    ticket_id VARCHAR(64) REFERENCES support_tickets(ticket_id) ON DELETE CASCADE NOT NULL,
    from_team support_team_enum,
    to_team support_team_enum NOT NULL,
    escalated_by_user_id VARCHAR(64) NOT NULL,
    escalated_by_name VARCHAR(255) NOT NULL,
    escalated_by_role VARCHAR(64) NOT NULL,
    reason TEXT NOT NULL,
    previous_priority support_ticket_priority_enum NOT NULL,
    new_priority support_ticket_priority_enum NOT NULL,
    escalated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_st_number ON support_tickets(ticket_number);
CREATE INDEX idx_st_party ON support_tickets(raised_by_party_id);
CREATE INDEX idx_st_status ON support_tickets(ticket_status);
CREATE INDEX idx_st_category ON support_tickets(category);
CREATE INDEX idx_st_assigned ON support_tickets(assigned_agent_user_id);
CREATE INDEX idx_st_team ON support_tickets(assigned_team);
CREATE INDEX idx_tm_ticket ON ticket_messages(ticket_id);
CREATE INDEX idx_tsh_ticket ON ticket_status_history(ticket_id);
CREATE INDEX idx_te_ticket ON ticket_escalations(ticket_id);




