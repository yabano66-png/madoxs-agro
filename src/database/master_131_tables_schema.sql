-- ============================================================================
-- MADOX AGRICULTURAL TRANSACTION & INTELLIGENCE PLATFORM (MATIP)
-- Master Relational & Spatial Database Schema (131 Tables Baseline)
-- PostgreSQL 16 + PostGIS Extension DDL
-- (c) Madox Consulting Ltd. All Rights Reserved.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "postgis";

-- ############################################################################
-- PACKAGE 01: IDENTITY, ORGANIZATIONS, PROJECTS & RBAC (18 TABLES)
-- ############################################################################

-- 1. parties (Polymorphic Master)
CREATE TABLE IF NOT EXISTS parties (
    party_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    party_type VARCHAR(50) NOT NULL, -- 'INDIVIDUAL', 'ORGANIZATION', 'GOVERNMENT_BODY', 'COOPERATIVE'
    legal_name VARCHAR(255) NOT NULL,
    trade_name VARCHAR(255),
    national_id_or_reg_number VARCHAR(100) UNIQUE,
    phone_number VARCHAR(30) NOT NULL UNIQUE,
    email VARCHAR(255),
    kyc_tier VARCHAR(30) NOT NULL DEFAULT 'TIER_0_UNVERIFIED',
    settlement_account_details JSONB DEFAULT '{}'::jsonb,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. persons (Natural Human Identity)
CREATE TABLE IF NOT EXISTS persons (
    person_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    party_id UUID NOT NULL UNIQUE REFERENCES parties(party_id) ON DELETE CASCADE,
    first_name VARCHAR(100) NOT NULL,
    middle_name VARCHAR(100),
    last_name VARCHAR(100) NOT NULL,
    date_of_birth DATE,
    gender VARCHAR(20),
    national_identity_number VARCHAR(50) UNIQUE,
    bvn_or_tax_id VARCHAR(50),
    residential_address TEXT,
    city VARCHAR(100) NOT NULL,
    state_province VARCHAR(100) NOT NULL,
    country VARCHAR(100) NOT NULL DEFAULT 'Nigeria',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. organizations (Corporate / Cooperative Legal Entities)
CREATE TABLE IF NOT EXISTS organizations (
    organization_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    party_id UUID NOT NULL UNIQUE REFERENCES parties(party_id) ON DELETE CASCADE,
    org_type VARCHAR(50) NOT NULL, -- 'COOPERATIVE', 'AGRIBUSINESS', 'OFF_TAKER', 'FINANCIER', 'GOVERNMENT_AGENCY', 'NGO'
    registration_number VARCHAR(100) UNIQUE,
    tax_identification_number VARCHAR(100),
    registered_office_address TEXT,
    state_province VARCHAR(100) NOT NULL,
    country VARCHAR(100) NOT NULL DEFAULT 'Nigeria',
    website_url VARCHAR(255),
    parent_organization_id UUID REFERENCES organizations(organization_id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. organization_members (Memberships & Internal Ranks)
CREATE TABLE IF NOT EXISTS organization_members (
    membership_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID NOT NULL REFERENCES organizations(organization_id) ON DELETE CASCADE,
    person_id UUID NOT NULL REFERENCES persons(person_id) ON DELETE CASCADE,
    membership_role VARCHAR(50) NOT NULL, -- 'EXECUTIVE', 'MANAGER', 'FIELD_OFFICER', 'MEMBER_FARMER'
    member_identifier VARCHAR(100),
    shares_or_patronage_units NUMERIC(14, 2) DEFAULT 0.00,
    joined_date DATE NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(organization_id, person_id)
);

-- 5. teams (Internal Organizational Units)
CREATE TABLE IF NOT EXISTS teams (
    team_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID NOT NULL REFERENCES organizations(organization_id) ON DELETE CASCADE,
    team_name VARCHAR(100) NOT NULL,
    team_lead_person_id UUID REFERENCES persons(person_id),
    operational_region VARCHAR(100),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. projects (Time-Bound / Mandate Agricultural Projects)
CREATE TABLE IF NOT EXISTS projects (
    project_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID NOT NULL REFERENCES organizations(organization_id) ON DELETE CASCADE,
    project_code VARCHAR(50) UNIQUE NOT NULL,
    project_name VARCHAR(255) NOT NULL,
    description TEXT,
    start_date DATE NOT NULL,
    end_date DATE,
    target_budget NUMERIC(16, 2) DEFAULT 0.00,
    currency VARCHAR(3) NOT NULL DEFAULT 'NGN',
    status VARCHAR(30) NOT NULL DEFAULT 'ACTIVE',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. programmes (Multi-Project Strategic Frameworks e.g. Outgrower / Subsidies)
CREATE TABLE IF NOT EXISTS programmes (
    programme_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    lead_organization_id UUID NOT NULL REFERENCES organizations(organization_id),
    programme_name VARCHAR(255) NOT NULL,
    funder_name VARCHAR(255),
    objective TEXT,
    start_date DATE NOT NULL,
    end_date DATE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. geographic_scopes (Project / Operation Regional Boundaries)
CREATE TABLE IF NOT EXISTS geographic_scopes (
    scope_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    scope_name VARCHAR(100) NOT NULL,
    country VARCHAR(100) NOT NULL DEFAULT 'Nigeria',
    state_province VARCHAR(100) NOT NULL,
    lga_district VARCHAR(100),
    ward VARCHAR(100),
    boundary_geom GEOMETRY(MultiPolygon, 4326),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. project_participants (Enrolled Actors in Specific Projects)
CREATE TABLE IF NOT EXISTS project_participants (
    enrollment_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    project_id UUID NOT NULL REFERENCES projects(project_id) ON DELETE CASCADE,
    party_id UUID NOT NULL REFERENCES parties(party_id) ON DELETE CASCADE,
    enrollment_status VARCHAR(30) NOT NULL DEFAULT 'ACTIVE',
    credit_line_limit NUMERIC(14, 2) DEFAULT 0.00,
    disbursed_credit_value NUMERIC(14, 2) DEFAULT 0.00,
    enrolled_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(project_id, party_id)
);

-- 10. roles_master (System Role Master)
CREATE TABLE IF NOT EXISTS roles_master (
    role_code VARCHAR(50) PRIMARY KEY,
    role_name VARCHAR(100) NOT NULL,
    description TEXT,
    is_system_role BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. permissions_master (Fine-Grained Capability Keys)
CREATE TABLE IF NOT EXISTS permissions_master (
    permission_key VARCHAR(100) PRIMARY KEY,
    category VARCHAR(50) NOT NULL, -- 'IDENTITY', 'AGRONOMY', 'COMMODITY', 'FINANCE', 'ADMIN'
    description TEXT NOT NULL
);

-- 12. role_permissions (Role to Permission Matrix)
CREATE TABLE IF NOT EXISTS role_permissions (
    role_code VARCHAR(50) NOT NULL REFERENCES roles_master(role_code) ON DELETE CASCADE,
    permission_key VARCHAR(100) NOT NULL REFERENCES permissions_master(permission_key) ON DELETE CASCADE,
    PRIMARY KEY (role_code, permission_key)
);

-- 13. party_roles (Assigned Global Roles)
CREATE TABLE IF NOT EXISTS party_roles (
    party_id UUID NOT NULL REFERENCES parties(party_id) ON DELETE CASCADE,
    role_code VARCHAR(50) NOT NULL REFERENCES roles_master(role_code) ON DELETE CASCADE,
    assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    PRIMARY KEY (party_id, role_code)
);

-- 14. project_roles (Scoped Project Role Assignments)
CREATE TABLE IF NOT EXISTS project_roles (
    assignment_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    project_id UUID NOT NULL REFERENCES projects(project_id) ON DELETE CASCADE,
    party_id UUID NOT NULL REFERENCES parties(party_id) ON DELETE CASCADE,
    role_code VARCHAR(50) NOT NULL REFERENCES roles_master(role_code) ON DELETE CASCADE,
    assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(project_id, party_id, role_code)
);

-- 15. user_accounts (Authentication Credentials)
CREATE TABLE IF NOT EXISTS user_accounts (
    user_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    person_id UUID NOT NULL UNIQUE REFERENCES persons(person_id) ON DELETE CASCADE,
    email VARCHAR(255) UNIQUE NOT NULL,
    phone_number VARCHAR(30) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    password_salt VARCHAR(64) NOT NULL,
    account_status VARCHAR(30) NOT NULL DEFAULT 'UNVERIFIED', -- 'UNVERIFIED', 'ACTIVE', 'SUSPENDED', 'LOCKED'
    failed_login_attempts INTEGER NOT NULL DEFAULT 0,
    locked_until TIMESTAMPTZ,
    last_login_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 16. auth_sessions (Active User Sessions)
CREATE TABLE IF NOT EXISTS auth_sessions (
    session_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES user_accounts(user_id) ON DELETE CASCADE,
    session_token_hash VARCHAR(64) UNIQUE NOT NULL,
    ip_address VARCHAR(45),
    user_agent TEXT,
    expires_at TIMESTAMPTZ NOT NULL,
    is_revoked BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 17. otp_verifications (Multi-Factor & Registration OTPs)
CREATE TABLE IF NOT EXISTS otp_verifications (
    otp_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES user_accounts(user_id) ON DELETE CASCADE,
    channel VARCHAR(20) NOT NULL, -- 'SMS', 'EMAIL'
    destination VARCHAR(100) NOT NULL,
    otp_code_hash VARCHAR(64) NOT NULL,
    attempts_remaining INTEGER NOT NULL DEFAULT 5,
    resend_cooldown_until TIMESTAMPTZ NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    verified BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 18. password_reset_tokens (Secure Single-Use Password Recovery)
CREATE TABLE IF NOT EXISTS password_reset_tokens (
    token_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES user_accounts(user_id) ON DELETE CASCADE,
    reset_token_hash VARCHAR(64) UNIQUE NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    is_used BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- ############################################################################
-- PACKAGE 02: AGRICULTURE, FARMS & FIELD OPERATIONS (16 TABLES)
-- ############################################################################

-- 19. farms (Farmland Master with Spatial Geometry)
CREATE TABLE IF NOT EXISTS farms (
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
CREATE INDEX IF NOT EXISTS idx_farms_spatial ON farms USING GIST (boundary_geom);

-- 20. farm_boundaries (Historical Surveying GPS Logs)
CREATE TABLE IF NOT EXISTS farm_boundaries (
    boundary_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    farm_id UUID NOT NULL REFERENCES farms(farm_id) ON DELETE CASCADE,
    surveyed_by_party_id UUID NOT NULL REFERENCES parties(party_id),
    survey_device_telemetry JSONB DEFAULT '{}'::jsonb,
    recorded_points JSONB NOT NULL,
    survey_date TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 21. soil_profiles (Agronomic Soil Characteristics)
CREATE TABLE IF NOT EXISTS soil_profiles (
    soil_profile_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    farm_id UUID NOT NULL REFERENCES farms(farm_id) ON DELETE CASCADE,
    soil_texture VARCHAR(50),
    ph_level NUMERIC(4, 2),
    organic_carbon_pct NUMERIC(5, 2),
    nitrogen_level_ppm NUMERIC(8, 2),
    phosphorus_level_ppm NUMERIC(8, 2),
    tested_date DATE NOT NULL,
    tested_by_lab VARCHAR(150)
);

-- 22. seasons (Standard Crop Seasons)
CREATE TABLE IF NOT EXISTS seasons (
    season_code VARCHAR(50) PRIMARY KEY, -- e.g. '2026-MAIN-WET', '2026-DRY-IRRIGATION'
    season_name VARCHAR(100) NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE
);

-- 23. crop_cycles (Seasonal Production Runs)
CREATE TABLE IF NOT EXISTS crop_cycles (
    crop_cycle_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    farm_id UUID NOT NULL REFERENCES farms(farm_id),
    season_code VARCHAR(50) NOT NULL,
    crop_code VARCHAR(50) NOT NULL,
    variety_name VARCHAR(100),
    sowing_date DATE NOT NULL,
    expected_harvest_date DATE,
    target_yield_mt NUMERIC(10, 2),
    status VARCHAR(30) NOT NULL DEFAULT 'PLANNED',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 24. cycle_stages (Agronomic Development Stages)
CREATE TABLE IF NOT EXISTS cycle_stages (
    stage_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    crop_cycle_id UUID NOT NULL REFERENCES crop_cycles(crop_cycle_id) ON DELETE CASCADE,
    stage_name VARCHAR(50) NOT NULL, -- 'EMERGENCE', 'VEGETATIVE', 'FLOWERING', 'GRAIN_FILL', 'MATURE'
    commenced_at DATE NOT NULL,
    completed_at DATE,
    notes TEXT
);

-- 25. agronomic_activities (Field Operations Logging)
CREATE TABLE IF NOT EXISTS agronomic_activities (
    activity_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    crop_cycle_id UUID NOT NULL REFERENCES crop_cycles(crop_cycle_id) ON DELETE CASCADE,
    activity_type VARCHAR(50) NOT NULL, -- 'LAND_PREPARATION', 'PLANTING', 'WEEDING', 'IRRIGATION'
    activity_date DATE NOT NULL,
    cost_incurred NUMERIC(14, 2) DEFAULT 0.00,
    recorded_by_party_id UUID NOT NULL REFERENCES parties(party_id),
    geo_point GEOMETRY(Point, 4326),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 26. field_scouting_logs (Agronomic Scouting & Pest Observations)
CREATE TABLE IF NOT EXISTS field_scouting_logs (
    scouting_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    crop_cycle_id UUID NOT NULL REFERENCES crop_cycles(crop_cycle_id) ON DELETE CASCADE,
    scout_party_id UUID NOT NULL REFERENCES parties(party_id),
    pest_pressure_level VARCHAR(20), -- 'NONE', 'LOW', 'MODERATE', 'SEVERE'
    disease_symptoms TEXT,
    moisture_stress_detected BOOLEAN DEFAULT FALSE,
    recommended_remedy TEXT,
    scouted_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 27. input_applications (Chemical / Fertilizer Application Events)
CREATE TABLE IF NOT EXISTS input_applications (
    application_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    crop_cycle_id UUID NOT NULL REFERENCES crop_cycles(crop_cycle_id) ON DELETE CASCADE,
    input_product_name VARCHAR(100) NOT NULL,
    quantity_applied NUMERIC(10, 2) NOT NULL,
    unit_of_measure VARCHAR(20) NOT NULL,
    applied_on DATE NOT NULL,
    batch_number VARCHAR(100)
);

-- 28. harvest_events (Field Harvest Quantities)
CREATE TABLE IF NOT EXISTS harvest_events (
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

-- 29. field_officers (Extension Agent Profiles)
CREATE TABLE IF NOT EXISTS field_officers (
    officer_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    party_id UUID NOT NULL UNIQUE REFERENCES parties(party_id),
    assigned_organization_id UUID NOT NULL REFERENCES organizations(organization_id),
    supervisor_party_id UUID REFERENCES parties(party_id),
    device_imei_or_id VARCHAR(100),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 30. officer_assignments (Geographic / Farmer Allocations)
CREATE TABLE IF NOT EXISTS officer_assignments (
    assignment_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    officer_id UUID NOT NULL REFERENCES field_officers(officer_id) ON DELETE CASCADE,
    scope_id UUID NOT NULL REFERENCES geographic_scopes(scope_id),
    effective_from DATE NOT NULL,
    effective_to DATE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE
);

-- 31. farmer_visits (Officer Farm Extension Audits)
CREATE TABLE IF NOT EXISTS farmer_visits (
    visit_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    officer_id UUID NOT NULL REFERENCES field_officers(officer_id),
    farmer_party_id UUID NOT NULL REFERENCES parties(party_id),
    farm_id UUID NOT NULL REFERENCES farms(farm_id),
    visit_purpose VARCHAR(100) NOT NULL,
    summary_findings TEXT,
    check_in_geo GEOMETRY(Point, 4326) NOT NULL,
    visited_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 32. field_assessments (Yield & Disaster Assessments)
CREATE TABLE IF NOT EXISTS field_assessments (
    assessment_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    crop_cycle_id UUID NOT NULL REFERENCES crop_cycles(crop_cycle_id),
    officer_id UUID NOT NULL REFERENCES field_officers(officer_id),
    assessed_potential_yield_mt NUMERIC(10, 2) NOT NULL,
    flood_drought_damage_pct NUMERIC(5, 2) DEFAULT 0.00,
    assessment_date DATE NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 33. offline_sync_batches (Mobile Field Device Sync Batches)
CREATE TABLE IF NOT EXISTS offline_sync_batches (
    batch_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    officer_id UUID NOT NULL REFERENCES field_officers(officer_id),
    device_id VARCHAR(100) NOT NULL,
    records_count INTEGER NOT NULL,
    sync_status VARCHAR(30) NOT NULL DEFAULT 'COMPLETED',
    synced_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 34. conflict_adjudication_queue (Supervisor Field Adjudication)
CREATE TABLE IF NOT EXISTS conflict_adjudication_queue (
    conflict_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    entity_table VARCHAR(50) NOT NULL,
    entity_id UUID NOT NULL,
    conflicting_officer_ids JSONB NOT NULL,
    conflict_nature TEXT NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'PENDING_REVIEW', -- 'PENDING_REVIEW', 'ADJUDICATED', 'REJECTED'
    adjudicated_by_party_id UUID REFERENCES parties(party_id),
    adjudication_notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- ############################################################################
-- PACKAGE 03: COMMODITY MASTER, VARIETIES, QUALITY & LOTS (12 TABLES)
-- ############################################################################

-- 35. commodity_master (Standard Commodity Definitions)
CREATE TABLE IF NOT EXISTS commodity_master (
    commodity_code VARCHAR(50) PRIMARY KEY,
    common_name VARCHAR(100) NOT NULL,
    botanical_name VARCHAR(150),
    standard_moisture_pct NUMERIC(5, 2) NOT NULL,
    max_acceptable_moisture_pct NUMERIC(5, 2) NOT NULL,
    max_acceptable_foreign_matter_pct NUMERIC(5, 2) NOT NULL,
    foreign_matter_penalty_rate NUMERIC(6, 4) NOT NULL DEFAULT 0.0100,
    pricing_unit VARCHAR(20) NOT NULL DEFAULT 'METRIC_TON'
);

-- 36. commodity_varieties (Specific Registered Cultivars)
CREATE TABLE IF NOT EXISTS commodity_varieties (
    variety_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    commodity_code VARCHAR(50) NOT NULL REFERENCES commodity_master(commodity_code),
    variety_code VARCHAR(50) UNIQUE NOT NULL,
    variety_name VARCHAR(100) NOT NULL,
    maturation_days INTEGER,
    potential_yield_mt_per_ha NUMERIC(6, 2)
);

-- 37. commodity_grades (Grade Classifications)
CREATE TABLE IF NOT EXISTS commodity_grades (
    grade_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    commodity_code VARCHAR(50) NOT NULL REFERENCES commodity_master(commodity_code),
    grade_code VARCHAR(20) NOT NULL, -- 'GRADE_1', 'GRADE_2', 'GRADE_3'
    max_broken_grains_pct NUMERIC(5, 2) NOT NULL,
    max_pest_damage_pct NUMERIC(5, 2) NOT NULL,
    premium_or_discount_pct NUMERIC(6, 4) NOT NULL DEFAULT 0.0000,
    UNIQUE(commodity_code, grade_code)
);

-- 38. quality_attributes (Chemical & Physical Quality Parameters)
CREATE TABLE IF NOT EXISTS quality_attributes (
    attribute_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    commodity_code VARCHAR(50) NOT NULL REFERENCES commodity_master(commodity_code),
    attribute_name VARCHAR(100) NOT NULL, -- 'Aflatoxin (ppb)', 'Protein %', 'Oil %'
    baseline_value NUMERIC(10, 2),
    threshold_max NUMERIC(10, 2)
);

-- 39. quality_discount_rules (Dynamic ACE Discount Matrices)
CREATE TABLE IF NOT EXISTS quality_discount_rules (
    rule_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    commodity_code VARCHAR(50) NOT NULL REFERENCES commodity_master(commodity_code),
    defect_type VARCHAR(50) NOT NULL,
    tolerance_threshold_pct NUMERIC(5, 2) NOT NULL,
    penalty_rate_per_excess_pct NUMERIC(6, 4) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE
);

-- 40. commodity_lots (Minted Agricultural Batches)
CREATE TABLE IF NOT EXISTS commodity_lots (
    lot_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    lot_code VARCHAR(64) UNIQUE NOT NULL,
    crop_cycle_id UUID REFERENCES crop_cycles(crop_cycle_id),
    origin_farm_id UUID REFERENCES farms(farm_id),
    commodity_code VARCHAR(50) NOT NULL REFERENCES commodity_master(commodity_code),
    variety VARCHAR(100),
    harvest_date DATE NOT NULL,
    initial_weight_kg NUMERIC(12, 2) NOT NULL,
    current_available_weight_kg NUMERIC(12, 2) NOT NULL,
    quality_grade VARCHAR(20) NOT NULL,
    lot_status VARCHAR(30) NOT NULL DEFAULT 'ACTIVE', -- 'ACTIVE', 'COMMITTED', 'SPLIT', 'BLENDED', 'CONSUMED'
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 41. lot_lineage_dag (Parent-Child Lot Lineage Graph)
CREATE TABLE IF NOT EXISTS lot_lineage_dag (
    lineage_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    parent_lot_id UUID NOT NULL REFERENCES commodity_lots(lot_id),
    child_lot_id UUID NOT NULL REFERENCES commodity_lots(lot_id),
    contributed_weight_kg NUMERIC(12, 2) NOT NULL,
    transformation_reason VARCHAR(50) NOT NULL, -- 'SPLIT', 'BLEND', 'RE_GRADING'
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 42. lot_transformation_events (Audit Records of Lot Changes)
CREATE TABLE IF NOT EXISTS lot_transformation_events (
    event_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    lot_id UUID NOT NULL REFERENCES commodity_lots(lot_id),
    event_type VARCHAR(50) NOT NULL,
    previous_state JSONB NOT NULL,
    new_state JSONB NOT NULL,
    performed_by_party_id UUID NOT NULL REFERENCES parties(party_id),
    timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 43. inspection_records (Quality Laboratory Inspections)
CREATE TABLE IF NOT EXISTS inspection_records (
    inspection_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    lot_id UUID NOT NULL REFERENCES commodity_lots(lot_id),
    inspector_party_id UUID NOT NULL REFERENCES parties(party_id),
    tested_moisture_pct NUMERIC(5, 2) NOT NULL,
    tested_foreign_matter_pct NUMERIC(5, 2) NOT NULL,
    tested_aflatoxin_ppb NUMERIC(8, 2),
    assigned_grade VARCHAR(20) NOT NULL,
    decision VARCHAR(20) NOT NULL DEFAULT 'ACCEPTED', -- 'ACCEPTED', 'REJECTED', 'CONDITIONAL'
    inspected_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 44. sampling_records (Randomized Sampling Protocols)
CREATE TABLE IF NOT EXISTS sampling_records (
    sample_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    inspection_id UUID NOT NULL REFERENCES inspection_records(inspection_id) ON DELETE CASCADE,
    sample_weight_grams NUMERIC(8, 2) NOT NULL,
    probe_locations_count INTEGER NOT NULL,
    sampled_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 45. defect_records (Specific Defects Measured in Inspection)
CREATE TABLE IF NOT EXISTS defect_records (
    defect_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    inspection_id UUID NOT NULL REFERENCES inspection_records(inspection_id) ON DELETE CASCADE,
    defect_category VARCHAR(50) NOT NULL, -- 'INSECT_DAMAGED', 'ROTTEN', 'IMMATURE', 'STONES'
    defect_weight_pct NUMERIC(5, 2) NOT NULL
);

-- 46. quality_certificates (Formal Electronic Certificates)
CREATE TABLE IF NOT EXISTS quality_certificates (
    certificate_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    certificate_number VARCHAR(100) UNIQUE NOT NULL,
    inspection_id UUID NOT NULL UNIQUE REFERENCES inspection_records(inspection_id),
    issued_by_organization_id UUID NOT NULL REFERENCES organizations(organization_id),
    qr_code_hash VARCHAR(64) NOT NULL,
    valid_until DATE,
    issued_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- ############################################################################
-- PACKAGE 04: WAREHOUSE MANAGEMENT & AUTHORITATIVE INVENTORY (14 TABLES)
-- ############################################################################

-- 47. warehouses (Physical Storage Facilities)
CREATE TABLE IF NOT EXISTS warehouses (
    warehouse_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    warehouse_code VARCHAR(50) UNIQUE NOT NULL,
    warehouse_name VARCHAR(255) NOT NULL,
    operator_party_id UUID NOT NULL REFERENCES parties(party_id),
    storage_type VARCHAR(50) NOT NULL, -- 'SILO_COMPLEX', 'FLAT_WAREHOUSE', 'COLD_CHAIN'
    total_capacity_mt NUMERIC(12, 2) NOT NULL,
    state_province VARCHAR(100) NOT NULL,
    lga_district VARCHAR(100) NOT NULL,
    geo_point GEOMETRY(Point, 4326) NOT NULL,
    is_licensed_bonded BOOLEAN NOT NULL DEFAULT FALSE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 48. warehouse_operators (Staff & Bin Allocators)
CREATE TABLE IF NOT EXISTS warehouse_operators (
    operator_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    warehouse_id UUID NOT NULL REFERENCES warehouses(warehouse_id) ON DELETE CASCADE,
    person_id UUID NOT NULL REFERENCES persons(person_id),
    duty_role VARCHAR(50) NOT NULL, -- 'MANAGER', 'SCALE_MASTER', 'SECURITY'
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 49. storage_zones (Zones / Floors within Warehouse)
CREATE TABLE IF NOT EXISTS storage_zones (
    zone_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    warehouse_id UUID NOT NULL REFERENCES warehouses(warehouse_id) ON DELETE CASCADE,
    zone_code VARCHAR(50) NOT NULL,
    description VARCHAR(100),
    UNIQUE(warehouse_id, zone_code)
);

-- 50. storage_bins (Individual Silo Cells / Bays)
CREATE TABLE IF NOT EXISTS storage_bins (
    bin_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    zone_id UUID NOT NULL REFERENCES storage_zones(zone_id) ON DELETE CASCADE,
    bin_code VARCHAR(50) NOT NULL,
    bin_capacity_mt NUMERIC(10, 2) NOT NULL,
    current_commodity_code VARCHAR(50) REFERENCES commodity_master(commodity_code),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    UNIQUE(zone_id, bin_code)
);

-- 51. bin_telemetry_logs (Temperature & Relative Humidity Sensor Logs)
CREATE TABLE IF NOT EXISTS bin_telemetry_logs (
    telemetry_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    bin_id UUID NOT NULL REFERENCES storage_bins(bin_id) ON DELETE CASCADE,
    temperature_celsius NUMERIC(5, 2) NOT NULL,
    humidity_pct NUMERIC(5, 2) NOT NULL,
    recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 52. inventory_ledger (Authoritative Physical Stock Ledger)
CREATE TABLE IF NOT EXISTS inventory_ledger (
    entry_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    warehouse_id UUID NOT NULL REFERENCES warehouses(warehouse_id),
    bin_id UUID REFERENCES storage_bins(bin_id),
    lot_id UUID NOT NULL REFERENCES commodity_lots(lot_id),
    movement_type VARCHAR(50) NOT NULL, -- 'INTAKE', 'DISPATCH', 'INTERNAL_TRANSFER', 'SHRINKAGE'
    quantity_delta_kg NUMERIC(14, 2) NOT NULL,
    running_balance_kg NUMERIC(14, 2) NOT NULL CHECK (running_balance_kg >= 0),
    reference_ticket_id UUID,
    reference_waybill_id UUID,
    recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_inventory_ledger_lot ON inventory_ledger (lot_id);
CREATE INDEX IF NOT EXISTS idx_inventory_ledger_wh ON inventory_ledger (warehouse_id);

-- 53. warehouse_receipts (Electronic Warehouse Receipts - eWR)
CREATE TABLE IF NOT EXISTS warehouse_receipts (
    receipt_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    receipt_number VARCHAR(100) UNIQUE NOT NULL,
    warehouse_id UUID NOT NULL REFERENCES warehouses(warehouse_id),
    depositor_party_id UUID NOT NULL REFERENCES parties(party_id),
    lot_id UUID NOT NULL REFERENCES commodity_lots(lot_id),
    stored_weight_kg NUMERIC(12, 2) NOT NULL,
    is_negotiable BOOLEAN NOT NULL DEFAULT TRUE,
    is_encumbered_lien BOOLEAN NOT NULL DEFAULT FALSE,
    status VARCHAR(30) NOT NULL DEFAULT 'ACTIVE', -- 'ACTIVE', 'PLEDGED', 'REDEEMED', 'CANCELLED'
    issued_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 54. receipt_liens (Bank/Lender Encumbrances on eWR)
CREATE TABLE IF NOT EXISTS receipt_liens (
    lien_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    receipt_id UUID NOT NULL REFERENCES warehouse_receipts(receipt_id),
    lender_party_id UUID NOT NULL REFERENCES parties(party_id),
    secured_amount NUMERIC(16, 2) NOT NULL,
    currency VARCHAR(3) NOT NULL DEFAULT 'NGN',
    lien_status VARCHAR(30) NOT NULL DEFAULT 'ACTIVE', -- 'ACTIVE', 'DISCHARGED'
    registered_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    discharged_at TIMESTAMPTZ
);

-- 55. intake_orders (Authorised Warehouse Inbound Receiving)
CREATE TABLE IF NOT EXISTS intake_orders (
    intake_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    warehouse_id UUID NOT NULL REFERENCES warehouses(warehouse_id),
    expected_lot_id UUID REFERENCES commodity_lots(lot_id),
    status VARCHAR(30) NOT NULL DEFAULT 'PENDING',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 56. dispatch_orders (Authorised Warehouse Releases)
CREATE TABLE IF NOT EXISTS dispatch_orders (
    dispatch_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    warehouse_id UUID NOT NULL REFERENCES warehouses(warehouse_id),
    lot_id UUID NOT NULL REFERENCES commodity_lots(lot_id),
    authorized_quantity_kg NUMERIC(12, 2) NOT NULL,
    authorized_by_party_id UUID NOT NULL REFERENCES parties(party_id),
    status VARCHAR(30) NOT NULL DEFAULT 'PENDING',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 57. internal_transfers (Bin to Bin Moves)
CREATE TABLE IF NOT EXISTS internal_transfers (
    transfer_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    warehouse_id UUID NOT NULL REFERENCES warehouses(warehouse_id),
    source_bin_id UUID NOT NULL REFERENCES storage_bins(bin_id),
    target_bin_id UUID NOT NULL REFERENCES storage_bins(bin_id),
    quantity_kg NUMERIC(12, 2) NOT NULL,
    performed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 58. shrinkage_adjustments (Moisture & Dust Shrinkage Logging)
CREATE TABLE IF NOT EXISTS shrinkage_adjustments (
    adjustment_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    warehouse_id UUID NOT NULL REFERENCES warehouses(warehouse_id),
    lot_id UUID NOT NULL REFERENCES commodity_lots(lot_id),
    shrinkage_loss_kg NUMERIC(10, 2) NOT NULL,
    reason VARCHAR(50) NOT NULL, -- 'MOISTURE_EQUILIBRIUM', 'AERATION_LOSS', 'DUST_SEPARATION'
    approved_by_party_id UUID NOT NULL REFERENCES parties(party_id),
    adjusted_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 59. fumigation_records (Pest Eradication & Treatment Logs)
CREATE TABLE IF NOT EXISTS fumigation_records (
    fumigation_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    bin_id UUID NOT NULL REFERENCES storage_bins(bin_id),
    chemical_used VARCHAR(100) NOT NULL,
    dosage VARCHAR(100) NOT NULL,
    applied_on DATE NOT NULL,
    withholding_period_days INTEGER NOT NULL
);

-- 60. stock_reconciliations (Periodic Physical Stock Count Audits)
CREATE TABLE IF NOT EXISTS stock_reconciliations (
    reconciliation_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    warehouse_id UUID NOT NULL REFERENCES warehouses(warehouse_id),
    system_stock_kg NUMERIC(14, 2) NOT NULL,
    physical_count_kg NUMERIC(14, 2) NOT NULL,
    variance_kg NUMERIC(14, 2) GENERATED ALWAYS AS (physical_count_kg - system_stock_kg) STORED,
    reconciled_by_party_id UUID NOT NULL REFERENCES parties(party_id),
    conducted_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- ############################################################################
-- PACKAGE 05: MARKETPLACE, LISTINGS & TRADE CONTRACTS (10 TABLES)
-- ############################################################################

-- 61. marketplace_listings (Offers to Sell and Buy Commodities)
CREATE TABLE IF NOT EXISTS marketplace_listings (
    listing_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    seller_party_id UUID NOT NULL REFERENCES parties(party_id),
    listing_type VARCHAR(20) NOT NULL, -- 'SPOT_SELL', 'FORWARD_SELL', 'INPUT_OFFER'
    commodity_code VARCHAR(50) NOT NULL REFERENCES commodity_master(commodity_code),
    lot_id UUID REFERENCES commodity_lots(lot_id),
    available_quantity_mt NUMERIC(12, 2) NOT NULL,
    unit_price NUMERIC(14, 2) NOT NULL,
    currency VARCHAR(3) NOT NULL DEFAULT 'NGN',
    delivery_terms VARCHAR(50) NOT NULL, -- 'EX_WAREHOUSE', 'FOB_FARM_GATE', 'DELIVERED_BUYER'
    state_province VARCHAR(100) NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'ACTIVE', -- 'ACTIVE', 'PAUSED', 'FULFILLED', 'EXPIRED'
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expires_at TIMESTAMPTZ
);

-- 62. listing_commodity_specs (Quality Specifications on Listing)
CREATE TABLE IF NOT EXISTS listing_commodity_specs (
    spec_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    listing_id UUID NOT NULL REFERENCES marketplace_listings(listing_id) ON DELETE CASCADE,
    grade VARCHAR(20) NOT NULL,
    max_moisture_pct NUMERIC(5, 2) NOT NULL,
    max_foreign_matter_pct NUMERIC(5, 2) NOT NULL
);

-- 63. commodity_offers (Direct Bids from Buyers on Listings)
CREATE TABLE IF NOT EXISTS commodity_offers (
    offer_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    listing_id UUID NOT NULL REFERENCES marketplace_listings(listing_id),
    buyer_party_id UUID NOT NULL REFERENCES parties(party_id),
    offered_quantity_mt NUMERIC(12, 2) NOT NULL,
    offered_unit_price NUMERIC(14, 2) NOT NULL,
    offer_status VARCHAR(30) NOT NULL DEFAULT 'PENDING', -- 'PENDING', 'ACCEPTED', 'REJECTED', 'COUNTERED'
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 64. demand_requests (Reverse RFQs Posted by Industrial Off-Takers)
CREATE TABLE IF NOT EXISTS demand_requests (
    request_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    buyer_party_id UUID NOT NULL REFERENCES parties(party_id),
    commodity_code VARCHAR(50) NOT NULL REFERENCES commodity_master(commodity_code),
    demanded_quantity_mt NUMERIC(12, 2) NOT NULL,
    target_price_per_mt NUMERIC(14, 2),
    delivery_destination_lga VARCHAR(100) NOT NULL,
    required_by_date DATE NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'OPEN',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 65. trade_contracts (Legally Binding Bilateral Purchase Contracts)
CREATE TABLE IF NOT EXISTS trade_contracts (
    contract_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    contract_number VARCHAR(100) UNIQUE NOT NULL,
    buyer_party_id UUID NOT NULL REFERENCES parties(party_id),
    seller_party_id UUID NOT NULL REFERENCES parties(party_id),
    commodity_code VARCHAR(50) NOT NULL REFERENCES commodity_master(commodity_code),
    contract_type VARCHAR(30) NOT NULL, -- 'SPOT', 'FORWARD', 'OUTGROWER_OFFTAKE'
    total_quantity_mt NUMERIC(12, 2) NOT NULL,
    agreed_unit_price NUMERIC(14, 2) NOT NULL,
    total_contract_value NUMERIC(16, 2) NOT NULL,
    currency VARCHAR(3) NOT NULL DEFAULT 'NGN',
    contract_status VARCHAR(30) NOT NULL DEFAULT 'SIGNED', -- 'SIGNED', 'IN_FULFILMENT', 'FULFILLED', 'DISPUTED'
    signed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    fulfillment_deadline DATE NOT NULL
);

-- 66. contract_terms (Clauses & Penalty Provisions)
CREATE TABLE IF NOT EXISTS contract_terms (
    term_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    contract_id UUID NOT NULL REFERENCES trade_contracts(contract_id) ON DELETE CASCADE,
    clause_category VARCHAR(50) NOT NULL, -- 'QUALITY_PENALTY', 'LATE_DELIVERY', 'FORCE_MAJEURE'
    clause_text TEXT NOT NULL
);

-- 67. contract_milestones (Delivery Stages on Large Forward Contracts)
CREATE TABLE IF NOT EXISTS contract_milestones (
    milestone_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    contract_id UUID NOT NULL REFERENCES trade_contracts(contract_id) ON DELETE CASCADE,
    milestone_number INTEGER NOT NULL,
    scheduled_date DATE NOT NULL,
    scheduled_quantity_mt NUMERIC(12, 2) NOT NULL,
    delivered_quantity_mt NUMERIC(12, 2) DEFAULT 0.00,
    status VARCHAR(30) NOT NULL DEFAULT 'PENDING'
);

-- 68. price_feed_snapshots (Live Commodity Spot Prices by Hub)
CREATE TABLE IF NOT EXISTS price_feed_snapshots (
    feed_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    commodity_code VARCHAR(50) NOT NULL REFERENCES commodity_master(commodity_code),
    state_province VARCHAR(100) NOT NULL,
    lga_district VARCHAR(100) NOT NULL,
    spot_price_per_mt NUMERIC(14, 2) NOT NULL,
    currency VARCHAR(3) NOT NULL DEFAULT 'NGN',
    source_market_name VARCHAR(150),
    captured_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 69. vwap_indices (Volume-Weighted Average Price Indices)
CREATE TABLE IF NOT EXISTS vwap_indices (
    index_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    commodity_code VARCHAR(50) NOT NULL REFERENCES commodity_master(commodity_code),
    date_period DATE NOT NULL,
    vwap_price_per_kg NUMERIC(10, 2) NOT NULL,
    aggregate_volume_kg NUMERIC(14, 2) NOT NULL,
    calculated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 70. escrow_agreements (Buyer Escrow Allocations for Contracts)
CREATE TABLE IF NOT EXISTS escrow_agreements (
    escrow_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    contract_id UUID NOT NULL REFERENCES trade_contracts(contract_id),
    buyer_party_id UUID NOT NULL REFERENCES parties(party_id),
    escrow_amount NUMERIC(16, 2) NOT NULL,
    currency VARCHAR(3) NOT NULL DEFAULT 'NGN',
    escrow_status VARCHAR(30) NOT NULL DEFAULT 'FUNDS_LOCKED', -- 'FUNDS_LOCKED', 'RELEASED_TO_SELLER', 'REFUNDED'
    locked_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    released_at TIMESTAMPTZ
);


-- ############################################################################
-- PACKAGE 06: PROCUREMENT OPERATIONS & INTAKE TICKETS (10 TABLES)
-- ############################################################################

-- 71. procurement_plans (Annual / Seasonal Off-Taker Procurement Targets)
CREATE TABLE IF NOT EXISTS procurement_plans (
    plan_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID NOT NULL REFERENCES organizations(organization_id),
    commodity_code VARCHAR(50) NOT NULL REFERENCES commodity_master(commodity_code),
    target_quantity_mt NUMERIC(12, 2) NOT NULL,
    max_budget NUMERIC(16, 2) NOT NULL,
    currency VARCHAR(3) NOT NULL DEFAULT 'NGN',
    season_code VARCHAR(50) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 72. procurement_budgets (Financial Tranches Allocated to Hubs)
CREATE TABLE IF NOT EXISTS procurement_budgets (
    budget_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    plan_id UUID NOT NULL REFERENCES procurement_plans(plan_id) ON DELETE CASCADE,
    aggregation_hub_name VARCHAR(100) NOT NULL,
    allocated_amount NUMERIC(16, 2) NOT NULL,
    disbursed_amount NUMERIC(16, 2) DEFAULT 0.00
);

-- 73. purchase_orders (Commercial PO Issued to Suppliers/Aggregators)
CREATE TABLE IF NOT EXISTS purchase_orders (
    po_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    po_number VARCHAR(100) UNIQUE NOT NULL,
    buyer_party_id UUID NOT NULL REFERENCES parties(party_id),
    supplier_party_id UUID NOT NULL REFERENCES parties(party_id),
    total_amount NUMERIC(16, 2) NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'ISSUED',
    issued_date DATE NOT NULL
);

-- 74. po_items (Line Items on Purchase Orders)
CREATE TABLE IF NOT EXISTS po_items (
    po_item_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    po_id UUID NOT NULL REFERENCES purchase_orders(po_id) ON DELETE CASCADE,
    commodity_code VARCHAR(50) NOT NULL REFERENCES commodity_master(commodity_code),
    quantity_ordered_mt NUMERIC(10, 2) NOT NULL,
    unit_price NUMERIC(14, 2) NOT NULL
);

-- 75. weighbridge_captures (Raw Telemetry from Scale Terminals)
CREATE TABLE IF NOT EXISTS weighbridge_captures (
    capture_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    scale_device_id VARCHAR(100) NOT NULL,
    terminal_gross_kg NUMERIC(12, 2) NOT NULL,
    terminal_tare_kg NUMERIC(12, 2) NOT NULL,
    operator_user_id UUID NOT NULL,
    terminal_timestamp TIMESTAMPTZ NOT NULL
);

-- 76. procurement_tickets (Level 0 Raw + Level 1 Calculated Inviolable Records)
CREATE TABLE IF NOT EXISTS procurement_tickets (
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
    
    -- Level 1 Derived Calculations (Computed deterministically by ACE)
    calc_net_weight_kg NUMERIC(12, 2) NOT NULL,
    calc_adjusted_std_weight_kg NUMERIC(12, 2) NOT NULL,
    calc_quality_discount_factor NUMERIC(6, 4) NOT NULL,
    calc_effective_unit_price NUMERIC(14, 2) NOT NULL,
    calc_total_payable_value NUMERIC(14, 2) NOT NULL,
    
    ticket_status VARCHAR(30) NOT NULL DEFAULT 'DRAFT',
    digital_signature_hash VARCHAR(64) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Anti-mutation rules preserving forensic integrity
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_rules WHERE rulename = 'no_update_procurement_tickets') THEN
        CREATE RULE no_update_procurement_tickets AS ON UPDATE TO procurement_tickets DO INSTEAD NOTHING;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_rules WHERE rulename = 'no_delete_procurement_tickets') THEN
        CREATE RULE no_delete_procurement_tickets AS ON DELETE TO procurement_tickets DO INSTEAD NOTHING;
    END IF;
END $$;

-- 77. ticket_quality_factors (Line Item Quality Penalties on Ticket)
CREATE TABLE IF NOT EXISTS ticket_quality_factors (
    factor_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    ticket_id UUID NOT NULL REFERENCES procurement_tickets(ticket_id) ON DELETE CASCADE,
    defect_name VARCHAR(50) NOT NULL,
    measured_pct NUMERIC(5, 2) NOT NULL,
    applied_discount_rate NUMERIC(6, 4) NOT NULL
);

-- 78. ticket_ace_calculations (Formula Metadata & Parameter Snapshots)
CREATE TABLE IF NOT EXISTS ticket_ace_calculations (
    calculation_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    ticket_id UUID NOT NULL UNIQUE REFERENCES procurement_tickets(ticket_id) ON DELETE CASCADE,
    ace_rule_version VARCHAR(50) NOT NULL,
    shrinkage_deduction_kg NUMERIC(10, 2) NOT NULL,
    discount_monetary_value NUMERIC(14, 2) NOT NULL,
    executed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 79. receiving_inspections (Intake Verification by Receiving Clerk)
CREATE TABLE IF NOT EXISTS receiving_inspections (
    intake_inspection_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    ticket_id UUID NOT NULL REFERENCES procurement_tickets(ticket_id),
    intake_clerk_party_id UUID NOT NULL REFERENCES parties(party_id),
    visual_inspection_passed BOOLEAN NOT NULL DEFAULT TRUE,
    bag_condition VARCHAR(30) NOT NULL DEFAULT 'NEW_CLEAN_JUTE',
    intake_notes TEXT
);

-- 80. procurement_cost_allocations (Haulage, Loading & Surcharge Splits)
CREATE TABLE IF NOT EXISTS procurement_cost_allocations (
    allocation_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    ticket_id UUID NOT NULL REFERENCES procurement_tickets(ticket_id),
    cost_category VARCHAR(50) NOT NULL, -- 'HANDLING_LABOUR', 'BAGGING_COST', 'WEIGHBRIDGE_LEVY'
    amount NUMERIC(12, 2) NOT NULL,
    paid_to_party_id UUID REFERENCES parties(party_id)
);


-- ############################################################################
-- PACKAGE 07: LOGISTICS, FLEET & CUSTODY TRACKING (10 TABLES)
-- ############################################################################

-- 81. transporters (Haulage Companies & Fleets)
CREATE TABLE IF NOT EXISTS transporters (
    transporter_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    party_id UUID NOT NULL UNIQUE REFERENCES parties(party_id),
    company_name VARCHAR(255) NOT NULL,
    fleet_size INTEGER NOT NULL DEFAULT 1,
    git_insurance_policy_number VARCHAR(100),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 82. vehicles (Fleet Assets)
CREATE TABLE IF NOT EXISTS vehicles (
    vehicle_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    transporter_id UUID NOT NULL REFERENCES transporters(transporter_id) ON DELETE CASCADE,
    license_plate_number VARCHAR(30) UNIQUE NOT NULL,
    vehicle_type VARCHAR(50) NOT NULL, -- 'FLATBED_30T', 'TIPPER_15T', 'BOX_TRUCK'
    tare_weight_kg NUMERIC(10, 2) NOT NULL,
    max_payload_kg NUMERIC(10, 2) NOT NULL,
    is_tracked_gps BOOLEAN NOT NULL DEFAULT TRUE
);

-- 83. drivers (Verified Commercial Drivers)
CREATE TABLE IF NOT EXISTS drivers (
    driver_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    person_id UUID NOT NULL UNIQUE REFERENCES persons(person_id),
    transporter_id UUID NOT NULL REFERENCES transporters(transporter_id),
    commercial_license_number VARCHAR(50) UNIQUE NOT NULL,
    license_expiry DATE NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE
);

-- 84. driver_credentials (Biometric / Medical / Security Verifications)
CREATE TABLE IF NOT EXISTS driver_credentials (
    credential_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    driver_id UUID NOT NULL REFERENCES drivers(driver_id) ON DELETE CASCADE,
    credential_type VARCHAR(50) NOT NULL,
    verification_status VARCHAR(30) NOT NULL DEFAULT 'VERIFIED',
    verified_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 85. freight_orders (Haulage Requests Posted for Bidding)
CREATE TABLE IF NOT EXISTS freight_orders (
    freight_order_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    contract_id UUID REFERENCES trade_contracts(contract_id),
    pickup_warehouse_id UUID NOT NULL REFERENCES warehouses(warehouse_id),
    delivery_address TEXT NOT NULL,
    total_weight_mt NUMERIC(10, 2) NOT NULL,
    offered_rate_per_ton NUMERIC(12, 2) NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'OPEN',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 86. consignment_batches (Grouped Batches Dispatched Together)
CREATE TABLE IF NOT EXISTS consignment_batches (
    consignment_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    freight_order_id UUID NOT NULL REFERENCES freight_orders(freight_order_id),
    consignment_number VARCHAR(100) UNIQUE NOT NULL,
    total_bags INTEGER NOT NULL,
    declared_net_weight_kg NUMERIC(12, 2) NOT NULL
);

-- 87. waybills (Electronic Waybill - e-Waybill)
CREATE TABLE IF NOT EXISTS waybills (
    waybill_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    waybill_number VARCHAR(100) UNIQUE NOT NULL,
    consignment_id UUID NOT NULL REFERENCES consignment_batches(consignment_id),
    vehicle_id UUID NOT NULL REFERENCES vehicles(vehicle_id),
    driver_id UUID NOT NULL REFERENCES drivers(driver_id),
    origin_warehouse_id UUID NOT NULL REFERENCES warehouses(warehouse_id),
    destination_party_id UUID NOT NULL REFERENCES parties(party_id),
    dispatch_gross_weight_kg NUMERIC(12, 2) NOT NULL,
    dispatch_tare_weight_kg NUMERIC(12, 2) NOT NULL,
    dispatch_net_weight_kg NUMERIC(12, 2) NOT NULL,
    security_seal_numbers JSONB NOT NULL,
    dispatched_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    status VARCHAR(30) NOT NULL DEFAULT 'IN_TRANSIT' -- 'IN_TRANSIT', 'DELIVERED', 'DISCREPANCY_FLAGGED'
);

-- 88. transit_checkpoints (Security & Weight Control Stops)
CREATE TABLE IF NOT EXISTS transit_checkpoints (
    checkpoint_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    waybill_id UUID NOT NULL REFERENCES waybills(waybill_id) ON DELETE CASCADE,
    checkpoint_location VARCHAR(100) NOT NULL,
    geo_point GEOMETRY(Point, 4326),
    seals_intact BOOLEAN NOT NULL DEFAULT TRUE,
    inspected_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 89. proof_of_delivery (Electronic Proof of Delivery - ePOD)
CREATE TABLE IF NOT EXISTS proof_of_delivery (
    pod_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    waybill_id UUID NOT NULL UNIQUE REFERENCES waybills(waybill_id),
    received_gross_weight_kg NUMERIC(12, 2) NOT NULL,
    received_tare_weight_kg NUMERIC(12, 2) NOT NULL,
    received_net_weight_kg NUMERIC(12, 2) NOT NULL,
    in_transit_shrinkage_loss_kg NUMERIC(10, 2) NOT NULL,
    receiver_party_id UUID NOT NULL REFERENCES parties(party_id),
    receiver_digital_signature_hash VARCHAR(64) NOT NULL,
    delivery_timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 90. gps_telemetry_logs (Real-Time Transit Telemetry)
CREATE TABLE IF NOT EXISTS gps_telemetry_logs (
    telemetry_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    vehicle_id UUID NOT NULL REFERENCES vehicles(vehicle_id),
    geo_point GEOMETRY(Point, 4326) NOT NULL,
    speed_kmh NUMERIC(5, 2),
    logged_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- ############################################################################
-- PACKAGE 08: PAYMENTS, DOUBLE-ENTRY FINANCE, WALLETS & SETTLEMENT (22 TABLES)
-- ############################################################################

-- 91. payment_intents (Pre-authorization & Commercial Payment Intent)
CREATE TABLE IF NOT EXISTS payment_intents (
    intent_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    intent_reference VARCHAR(100) UNIQUE NOT NULL,
    payer_party_id UUID NOT NULL REFERENCES parties(party_id),
    amount NUMERIC(16, 2) NOT NULL,
    currency VARCHAR(3) NOT NULL DEFAULT 'NGN',
    purpose VARCHAR(50) NOT NULL, -- 'PROCUREMENT_TICKET', 'MARKETPLACE_ORDER', 'INPUT_PURCHASE'
    status VARCHAR(30) NOT NULL DEFAULT 'CREATED', -- 'CREATED', 'PROCESSING', 'SUCCEEDED', 'FAILED'
    idempotency_key VARCHAR(100) UNIQUE NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 92. payment_requests (Disbursement or Invoicing Requests)
CREATE TABLE IF NOT EXISTS payment_requests (
    request_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    intent_id UUID NOT NULL REFERENCES payment_intents(intent_id),
    payee_party_id UUID NOT NULL REFERENCES parties(party_id),
    amount NUMERIC(16, 2) NOT NULL,
    channel VARCHAR(50) NOT NULL, -- 'BANK_TRANSFER', 'MOBILE_MONEY'
    status VARCHAR(30) NOT NULL DEFAULT 'PENDING'
);

-- 93. provider_adapters (Payment Gateway Configurations)
CREATE TABLE IF NOT EXISTS provider_adapters (
    adapter_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    provider_name VARCHAR(50) UNIQUE NOT NULL, -- 'SUDO_AFRICA', 'INTERSWITCH', 'MTN_MOMO', 'NIBSS'
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    supports_virtual_accounts BOOLEAN NOT NULL DEFAULT FALSE,
    supports_bulk_transfers BOOLEAN NOT NULL DEFAULT TRUE,
    config_params JSONB NOT NULL DEFAULT '{}'::jsonb
);

-- 94. inbound_webhooks (Audited Webhook Payloads from Providers)
CREATE TABLE IF NOT EXISTS inbound_webhooks (
    webhook_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    provider_name VARCHAR(50) NOT NULL,
    event_type VARCHAR(100) NOT NULL,
    payload JSONB NOT NULL,
    processed_status VARCHAR(30) NOT NULL DEFAULT 'PROCESSED',
    received_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 95. wallets (Participant Financial Accounts)
CREATE TABLE IF NOT EXISTS wallets (
    wallet_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    party_id UUID NOT NULL UNIQUE REFERENCES parties(party_id),
    currency VARCHAR(3) NOT NULL DEFAULT 'NGN',
    available_balance NUMERIC(16, 2) NOT NULL DEFAULT 0.00,
    escrow_locked_balance NUMERIC(16, 2) NOT NULL DEFAULT 0.00,
    is_frozen BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 96. wallet_ledger_entries (Audit Trail of Every Balance Modification)
CREATE TABLE IF NOT EXISTS wallet_ledger_entries (
    entry_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    wallet_id UUID NOT NULL REFERENCES wallets(wallet_id),
    entry_type VARCHAR(30) NOT NULL, -- 'CREDIT', 'DEBIT'
    amount NUMERIC(16, 2) NOT NULL,
    balance_before NUMERIC(16, 2) NOT NULL,
    balance_after NUMERIC(16, 2) NOT NULL,
    reference_transaction_id UUID,
    narration TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 97. chart_of_accounts (Standard Accounting General Ledger Structure)
CREATE TABLE IF NOT EXISTS chart_of_accounts (
    account_code VARCHAR(50) PRIMARY KEY,
    account_name VARCHAR(150) NOT NULL,
    account_category VARCHAR(50) NOT NULL, -- 'ASSET', 'LIABILITY', 'EQUITY', 'REVENUE', 'EXPENSE'
    normal_balance VARCHAR(10) NOT NULL -- 'DEBIT', 'CREDIT'
);

-- 98. journal_entries (Master Accounting Ledger Journals)
CREATE TABLE IF NOT EXISTS journal_entries (
    journal_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    journal_number VARCHAR(100) UNIQUE NOT NULL,
    entry_date DATE NOT NULL,
    description TEXT NOT NULL,
    posted_by_party_id UUID NOT NULL REFERENCES parties(party_id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 99. journal_entry_lines (Debits & Credits Balancing to Zero)
CREATE TABLE IF NOT EXISTS journal_entry_lines (
    line_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    journal_id UUID NOT NULL REFERENCES journal_entries(journal_id) ON DELETE CASCADE,
    account_code VARCHAR(50) NOT NULL REFERENCES chart_of_accounts(account_code),
    party_id UUID REFERENCES parties(party_id),
    debit_amount NUMERIC(16, 2) NOT NULL DEFAULT 0.00,
    credit_amount NUMERIC(16, 2) NOT NULL DEFAULT 0.00
);

-- 100. financial_transactions (Core Commercial Settlement Clearing)
CREATE TABLE IF NOT EXISTS financial_transactions (
    transaction_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    reference_number VARCHAR(100) UNIQUE NOT NULL,
    procurement_ticket_id UUID REFERENCES procurement_tickets(ticket_id),
    contract_id UUID REFERENCES trade_contracts(contract_id),
    total_amount NUMERIC(16, 2) NOT NULL,
    currency VARCHAR(3) NOT NULL DEFAULT 'NGN',
    status VARCHAR(30) NOT NULL DEFAULT 'PENDING_FUNDS',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    settled_at TIMESTAMPTZ
);

-- 101. settlement_batches (Grouped Disbursement Settlement Batches)
CREATE TABLE IF NOT EXISTS settlement_batches (
    batch_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    batch_reference VARCHAR(100) UNIQUE NOT NULL,
    total_batch_value NUMERIC(16, 2) NOT NULL,
    transactions_count INTEGER NOT NULL,
    batch_status VARCHAR(30) NOT NULL DEFAULT 'PROCESSING',
    executed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 102. settlement_splits (Multi-Party Atomic Payout Allocations)
CREATE TABLE IF NOT EXISTS settlement_splits (
    split_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    transaction_id UUID NOT NULL REFERENCES financial_transactions(transaction_id) ON DELETE CASCADE,
    recipient_party_id UUID NOT NULL REFERENCES parties(party_id),
    split_category VARCHAR(50) NOT NULL, -- 'FARMER_PAYOUT', 'AGGREGATOR_COMMISSION', 'INPUT_LOAN_RECOVERY', 'PLATFORM_FEE'
    amount NUMERIC(16, 2) NOT NULL,
    payout_channel VARCHAR(50) NOT NULL, -- 'BANK_TRANSFER', 'MOBILE_MONEY'
    channel_payment_ref VARCHAR(100),
    payout_status VARCHAR(30) NOT NULL DEFAULT 'PENDING'
);

-- 103. payout_records (Actual Bank/Telco Disbursement Transactions)
CREATE TABLE IF NOT EXISTS payout_records (
    payout_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    split_id UUID NOT NULL REFERENCES settlement_splits(split_id),
    provider_name VARCHAR(50) NOT NULL,
    external_transfer_reference VARCHAR(150),
    disbursement_fee NUMERIC(10, 2) DEFAULT 0.00,
    disbursed_at TIMESTAMPTZ
);

-- 104. platform_fee_rules (Configured Platform Take-Rate Matrices)
CREATE TABLE IF NOT EXISTS platform_fee_rules (
    fee_rule_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    commodity_code VARCHAR(50) REFERENCES commodity_master(commodity_code),
    transaction_type VARCHAR(50) NOT NULL,
    fee_percentage NUMERIC(6, 4) NOT NULL DEFAULT 0.0150, -- 1.5% default
    flat_fee_amount NUMERIC(12, 2) DEFAULT 0.00,
    effective_from DATE NOT NULL
);

-- 105. disputes (Commercial & Financial Settlement Contests)
CREATE TABLE IF NOT EXISTS disputes (
    dispute_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    ticket_id UUID REFERENCES procurement_tickets(ticket_id),
    contract_id UUID REFERENCES trade_contracts(contract_id),
    raised_by_party_id UUID NOT NULL REFERENCES parties(party_id),
    disputed_amount NUMERIC(16, 2) NOT NULL,
    reason TEXT NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'OPEN', -- 'OPEN', 'UNDER_INVESTIGATION', 'RESOLVED'
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 106. dispute_evidence (Submitted Photographic & Document Proof)
CREATE TABLE IF NOT EXISTS dispute_evidence (
    evidence_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    dispute_id UUID NOT NULL REFERENCES disputes(dispute_id) ON DELETE CASCADE,
    uploaded_by_party_id UUID NOT NULL REFERENCES parties(party_id),
    document_url TEXT NOT NULL,
    description TEXT,
    uploaded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 107. escrow_holds (Temporary Fund Holds on Disputed Batches)
CREATE TABLE IF NOT EXISTS escrow_holds (
    hold_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    dispute_id UUID NOT NULL REFERENCES disputes(dispute_id),
    amount NUMERIC(16, 2) NOT NULL,
    hold_status VARCHAR(30) NOT NULL DEFAULT 'HELD',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 108. loan_contracts (Input Financing & Working Capital Credit)
CREATE TABLE IF NOT EXISTS loan_contracts (
    loan_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    loan_reference VARCHAR(100) UNIQUE NOT NULL,
    lender_party_id UUID NOT NULL REFERENCES parties(party_id),
    borrower_party_id UUID NOT NULL REFERENCES parties(party_id),
    principal_amount NUMERIC(16, 2) NOT NULL,
    interest_rate_pct NUMERIC(6, 2) NOT NULL,
    total_repayable_amount NUMERIC(16, 2) NOT NULL,
    tenor_months INTEGER NOT NULL,
    currency VARCHAR(3) NOT NULL DEFAULT 'NGN',
    loan_status VARCHAR(30) NOT NULL DEFAULT 'ACTIVE', -- 'ACTIVE', 'DEFAULTED', 'PAID_OFF'
    disbursed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 109. loan_schedules (Amortization Tranches & Crop Harvest Deductions)
CREATE TABLE IF NOT EXISTS loan_schedules (
    schedule_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    loan_id UUID NOT NULL REFERENCES loan_contracts(loan_id) ON DELETE CASCADE,
    installment_number INTEGER NOT NULL,
    due_date DATE NOT NULL,
    expected_amount NUMERIC(16, 2) NOT NULL,
    settled_amount NUMERIC(16, 2) DEFAULT 0.00
);

-- 110. loan_repayments (Automated Recoveries from Ticket Splits)
CREATE TABLE IF NOT EXISTS loan_repayments (
    repayment_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    loan_id UUID NOT NULL REFERENCES loan_contracts(loan_id),
    settlement_split_id UUID REFERENCES settlement_splits(split_id),
    recovered_amount NUMERIC(16, 2) NOT NULL,
    recovered_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 111. reconciliation_journals (Internal vs Bank Settlement Logs)
CREATE TABLE IF NOT EXISTS reconciliation_journals (
    recon_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    period_start DATE NOT NULL,
    period_end DATE NOT NULL,
    internal_total NUMERIC(18, 2) NOT NULL,
    provider_total NUMERIC(18, 2) NOT NULL,
    delta_amount NUMERIC(16, 2) GENERATED ALWAYS AS (internal_total - provider_total) STORED,
    status VARCHAR(30) NOT NULL DEFAULT 'BALANCED',
    reconciled_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 112. bank_statements (Imported MT940 / CAMT Statement Feeds)
CREATE TABLE IF NOT EXISTS bank_statements (
    statement_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    bank_account_number VARCHAR(50) NOT NULL,
    statement_date DATE NOT NULL,
    opening_balance NUMERIC(18, 2) NOT NULL,
    closing_balance NUMERIC(18, 2) NOT NULL,
    imported_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- ############################################################################
-- PACKAGE 09: DOCUMENTS, WORKFLOWS, NOTIFICATIONS & CUSTOMER CARE (16 TABLES)
-- ############################################################################

-- 113. document_records (Master Document Metadata & S3/Storage URLs)
CREATE TABLE IF NOT EXISTS document_records (
    document_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title VARCHAR(255) NOT NULL,
    document_type VARCHAR(50) NOT NULL, -- 'NATIONAL_ID', 'LAND_TITLE', 'LAB_CERTIFICATE', 'RECEIPT'
    mime_type VARCHAR(100) NOT NULL,
    file_size_bytes BIGINT NOT NULL,
    storage_uri TEXT NOT NULL,
    sha256_checksum VARCHAR(64) NOT NULL,
    uploaded_by_party_id UUID NOT NULL REFERENCES parties(party_id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 114. document_attachments (Polymorphic Entity Attachment Matrix)
CREATE TABLE IF NOT EXISTS document_attachments (
    attachment_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    document_id UUID NOT NULL REFERENCES document_records(document_id) ON DELETE CASCADE,
    entity_table VARCHAR(50) NOT NULL, -- 'parties', 'farms', 'procurement_tickets', 'trade_contracts'
    entity_id UUID NOT NULL,
    attached_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 115. document_verifications (KYC / Legal Verification Audits)
CREATE TABLE IF NOT EXISTS document_verifications (
    verification_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    document_id UUID NOT NULL REFERENCES document_records(document_id) ON DELETE CASCADE,
    verified_by_party_id UUID NOT NULL REFERENCES parties(party_id),
    verification_status VARCHAR(30) NOT NULL DEFAULT 'APPROVED', -- 'APPROVED', 'REJECTED'
    rejection_reason TEXT,
    verified_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 116. document_versions (Historical File Revision Audits)
CREATE TABLE IF NOT EXISTS document_versions (
    version_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    document_id UUID NOT NULL REFERENCES document_records(document_id) ON DELETE CASCADE,
    version_number INTEGER NOT NULL,
    storage_uri TEXT NOT NULL,
    sha256_checksum VARCHAR(64) NOT NULL,
    uploaded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 117. compliance_records (Regulatory & Environmental Certifications)
CREATE TABLE IF NOT EXISTS compliance_records (
    compliance_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    party_id UUID NOT NULL REFERENCES parties(party_id),
    compliance_standard VARCHAR(100) NOT NULL, -- 'GLOBAL_GAP', 'ORGANIC_USDA', 'FAIR_TRADE'
    certification_body VARCHAR(150) NOT NULL,
    valid_from DATE NOT NULL,
    valid_to DATE NOT NULL
);

-- 118. workflow_definitions (Deterministic Finite State Machine Schemas)
CREATE TABLE IF NOT EXISTS workflow_definitions (
    workflow_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    workflow_code VARCHAR(50) UNIQUE NOT NULL, -- 'PROCUREMENT_INTAKE_FSM', 'CROP_CYCLE_FSM'
    workflow_name VARCHAR(100) NOT NULL,
    description TEXT,
    initial_state VARCHAR(50) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 119. workflow_states (Registered States for Workflows)
CREATE TABLE IF NOT EXISTS workflow_states (
    state_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    workflow_id UUID NOT NULL REFERENCES workflow_definitions(workflow_id) ON DELETE CASCADE,
    state_code VARCHAR(50) NOT NULL,
    state_name VARCHAR(100) NOT NULL,
    is_terminal BOOLEAN NOT NULL DEFAULT FALSE,
    UNIQUE(workflow_id, state_code)
);

-- 120. workflow_transitions (Allowed Transitions Between States)
CREATE TABLE IF NOT EXISTS workflow_transitions (
    transition_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    workflow_id UUID NOT NULL REFERENCES workflow_definitions(workflow_id) ON DELETE CASCADE,
    from_state VARCHAR(50) NOT NULL,
    to_state VARCHAR(50) NOT NULL,
    required_role VARCHAR(50),
    UNIQUE(workflow_id, from_state, to_state)
);

-- 121. workflow_instances (Active Entity Workflow States)
CREATE TABLE IF NOT EXISTS workflow_instances (
    instance_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    workflow_id UUID NOT NULL REFERENCES workflow_definitions(workflow_id),
    entity_table VARCHAR(50) NOT NULL,
    entity_id UUID NOT NULL,
    current_state VARCHAR(50) NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 122. approval_chains (Multi-Signature Authorization Chains)
CREATE TABLE IF NOT EXISTS approval_chains (
    chain_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    action_type VARCHAR(50) NOT NULL, -- 'LARGE_DISBURSEMENT', 'LOAN_APPROVAL'
    monetary_threshold_min NUMERIC(16, 2) NOT NULL,
    required_approval_levels INTEGER NOT NULL DEFAULT 1
);

-- 123. approval_actions (Audit Logs of Approvals and Sign-Offs)
CREATE TABLE IF NOT EXISTS approval_actions (
    action_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    chain_id UUID REFERENCES approval_chains(chain_id),
    entity_table VARCHAR(50) NOT NULL,
    entity_id UUID NOT NULL,
    approved_by_party_id UUID NOT NULL REFERENCES parties(party_id),
    decision VARCHAR(20) NOT NULL, -- 'APPROVED', 'REJECTED'
    action_timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 124. notification_templates (Multi-Language Message Templates)
CREATE TABLE IF NOT EXISTS notification_templates (
    template_code VARCHAR(50) PRIMARY KEY,
    category VARCHAR(50) NOT NULL,
    channel VARCHAR(20) NOT NULL, -- 'SMS', 'EMAIL', 'IN_APP', 'WHATSAPP'
    body_template TEXT NOT NULL
);

-- 125. notifications_dispatched (Log of Dispatched Communications)
CREATE TABLE IF NOT EXISTS notifications_dispatched (
    dispatch_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    recipient_party_id UUID NOT NULL REFERENCES parties(party_id),
    channel VARCHAR(20) NOT NULL,
    destination VARCHAR(100) NOT NULL,
    message_body TEXT NOT NULL,
    dispatch_status VARCHAR(30) NOT NULL DEFAULT 'DELIVERED',
    sent_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 126. user_notification_preferences (User Communication Opt-Ins)
CREATE TABLE IF NOT EXISTS user_notification_preferences (
    preference_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES user_accounts(user_id) ON DELETE CASCADE,
    sms_alerts BOOLEAN NOT NULL DEFAULT TRUE,
    email_alerts BOOLEAN NOT NULL DEFAULT TRUE,
    in_app_alerts BOOLEAN NOT NULL DEFAULT TRUE,
    price_alerts BOOLEAN NOT NULL DEFAULT TRUE,
    transaction_alerts BOOLEAN NOT NULL DEFAULT TRUE,
    UNIQUE(user_id)
);

-- 127. support_tickets (Customer Care Desk Tickets)
CREATE TABLE IF NOT EXISTS support_tickets (
    ticket_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    ticket_number VARCHAR(100) UNIQUE NOT NULL,
    raised_by_party_id UUID NOT NULL REFERENCES parties(party_id),
    category VARCHAR(50) NOT NULL, -- 'WEIGHBRIDGE_DISCREPANCY', 'PAYMENT_DELAY', 'ACCOUNT_ACCESS'
    subject VARCHAR(255) NOT NULL,
    priority VARCHAR(20) NOT NULL DEFAULT 'MEDIUM', -- 'LOW', 'MEDIUM', 'HIGH', 'URGENT'
    ticket_status VARCHAR(30) NOT NULL DEFAULT 'OPEN', -- 'OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'
    assigned_to_party_id UUID REFERENCES parties(party_id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 128. ticket_messages (Support Ticket Message Thread)
CREATE TABLE IF NOT EXISTS ticket_messages (
    message_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    ticket_id UUID NOT NULL REFERENCES support_tickets(ticket_id) ON DELETE CASCADE,
    sender_party_id UUID NOT NULL REFERENCES parties(party_id),
    message_body TEXT NOT NULL,
    sent_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- ############################################################################
-- PACKAGE 10: ACE, INTELLIGENCE, AUDIT & SYSTEM (13 TABLES)
-- ############################################################################

-- 129. calculation_rule_versions (Versioned ACE Formula Definitions)
CREATE TABLE IF NOT EXISTS calculation_rule_versions (
    rule_version_id VARCHAR(50) PRIMARY KEY, -- e.g. 'ACE-V1.0-2026'
    formula_name VARCHAR(100) NOT NULL,
    mathematical_expression TEXT NOT NULL,
    effective_from TIMESTAMPTZ NOT NULL,
    deprecated_at TIMESTAMPTZ
);

-- 130. formula_parameters (Configurable Constants in Calculations)
CREATE TABLE IF NOT EXISTS formula_parameters (
    param_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    rule_version_id VARCHAR(50) NOT NULL REFERENCES calculation_rule_versions(rule_version_id),
    param_key VARCHAR(50) NOT NULL,
    param_value NUMERIC(12, 6) NOT NULL,
    description TEXT
);

-- 131. intelligence_insights (Traceable Agronomic & Market Insights)
CREATE TABLE IF NOT EXISTS intelligence_insights (
    insight_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    party_id UUID REFERENCES parties(party_id),
    epistemic_level VARCHAR(20) NOT NULL, -- 'FACT_L0', 'DERIVED_L1', 'INTERPRETATION_L2', 'FORECAST_L3'
    insight_type VARCHAR(50) NOT NULL, -- 'YIELD_ANOMALY', 'PRICE_TREND', 'CREDIT_DEFAULT_RISK'
    title VARCHAR(255) NOT NULL,
    summary TEXT NOT NULL,
    confidence_score NUMERIC(4, 3) NOT NULL, -- e.g. 0.950
    generated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 132. insight_lineage_nodes (DAG Nodes Explaining the Insight)
CREATE TABLE IF NOT EXISTS insight_lineage_nodes (
    node_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    insight_id UUID NOT NULL REFERENCES intelligence_insights(insight_id) ON DELETE CASCADE,
    node_type VARCHAR(50) NOT NULL, -- 'SOURCE_RECORD', 'ACE_FORMULA', 'BENCHMARK'
    reference_id VARCHAR(100) NOT NULL,
    payload_snapshot JSONB NOT NULL
);

-- 133. insight_lineage_edges (DAG Edges Linking Derivations)
CREATE TABLE IF NOT EXISTS insight_lineage_edges (
    edge_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    source_node_id UUID NOT NULL REFERENCES insight_lineage_nodes(node_id) ON DELETE CASCADE,
    target_node_id UUID NOT NULL REFERENCES insight_lineage_nodes(node_id) ON DELETE CASCADE,
    relationship_label VARCHAR(100) NOT NULL
);

-- 134. risk_alerts (Proactive Real-Time Risk Warnings)
CREATE TABLE IF NOT EXISTS risk_alerts (
    alert_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    target_party_id UUID NOT NULL REFERENCES parties(party_id),
    risk_category VARCHAR(50) NOT NULL, -- 'SPOILAGE_RISK', 'LOAN_DEFAULT_RISK', 'WEATHER_HAZARD'
    severity VARCHAR(20) NOT NULL, -- 'INFO', 'WARNING', 'CRITICAL'
    alert_message TEXT NOT NULL,
    is_dismissed BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 135. regional_forecasts (Aggregated Crop Supply Forecasts)
CREATE TABLE IF NOT EXISTS regional_forecasts (
    forecast_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    commodity_code VARCHAR(50) NOT NULL REFERENCES commodity_master(commodity_code),
    state_province VARCHAR(100) NOT NULL,
    projected_harvest_mt NUMERIC(14, 2) NOT NULL,
    forecast_confidence_interval_low NUMERIC(14, 2) NOT NULL,
    forecast_confidence_interval_high NUMERIC(14, 2) NOT NULL,
    forecast_date DATE NOT NULL
);

-- 136. fri_credit_profiles (5-Pillar Institutional Credit Profiles)
CREATE TABLE IF NOT EXISTS fri_credit_profiles (
    profile_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    party_id UUID NOT NULL UNIQUE REFERENCES parties(party_id),
    composite_fri_score NUMERIC(5, 2) NOT NULL,
    risk_tier VARCHAR(20) NOT NULL, -- 'PRIME_A', 'GROWTH_B', 'CAUTION_C', 'HIGH_RISK_D'
    credit_capacity_ceiling NUMERIC(16, 2) NOT NULL,
    production_reliability_score NUMERIC(5, 2) NOT NULL,
    transaction_regularity_score NUMERIC(5, 2) NOT NULL,
    quality_compliance_score NUMERIC(5, 2) NOT NULL,
    debt_recovery_score NUMERIC(5, 2) NOT NULL,
    kyc_collateral_score NUMERIC(5, 2) NOT NULL,
    evaluated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 137. audit_journal_blocks (Cryptographic Append-Only SHA-256 Ledger)
CREATE TABLE IF NOT EXISTS audit_journal_blocks (
    block_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    sequence_index BIGINT UNIQUE NOT NULL,
    record_type VARCHAR(100) NOT NULL,
    record_id VARCHAR(100) NOT NULL,
    payload_hash VARCHAR(64) NOT NULL,
    previous_block_hash VARCHAR(64) NOT NULL,
    block_hash VARCHAR(64) UNIQUE NOT NULL,
    timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 138. system_event_logs (Application Lifecycle Events)
CREATE TABLE IF NOT EXISTS system_event_logs (
    event_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    event_name VARCHAR(100) NOT NULL,
    severity VARCHAR(20) NOT NULL DEFAULT 'INFO',
    details JSONB DEFAULT '{}'::jsonb,
    logged_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 139. api_keys (B2B Enterprise Integration API Keys)
CREATE TABLE IF NOT EXISTS api_keys (
    key_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    party_id UUID NOT NULL REFERENCES parties(party_id),
    key_identifier VARCHAR(50) UNIQUE NOT NULL,
    key_secret_hash VARCHAR(64) NOT NULL,
    rate_limit_per_minute INTEGER NOT NULL DEFAULT 600,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 140. api_request_logs (Audit Trail of External API Requests)
CREATE TABLE IF NOT EXISTS api_request_logs (
    request_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    key_id UUID REFERENCES api_keys(key_id),
    http_method VARCHAR(10) NOT NULL,
    endpoint VARCHAR(255) NOT NULL,
    response_code INTEGER NOT NULL,
    latency_ms NUMERIC(8, 2) NOT NULL,
    client_ip VARCHAR(45),
    requested_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 141. platform_configurations (Global Platform Parameter Key-Value Store)
CREATE TABLE IF NOT EXISTS platform_configurations (
    config_key VARCHAR(100) PRIMARY KEY,
    config_value JSONB NOT NULL,
    description TEXT,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- END OF MADOX MASTER 131-TABLE SCHEMA BASELINE
-- ============================================================================
