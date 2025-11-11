/*
  # FuelEU Maritime Compliance Platform - Database Schema

  ## Overview
  This migration creates the complete database schema for the FuelEU Maritime compliance platform,
  implementing tables for route management, compliance balance tracking, banking operations, and pooling.

  ## Tables Created

  ### 1. routes
  Stores maritime route data including vessel type, fuel type, emissions, and baseline designation
  - `id` (uuid, primary key) - Internal identifier
  - `route_id` (text, unique) - External route identifier (e.g., R001)
  - `vessel_type` (text) - Type of vessel (Container, BulkCarrier, Tanker, RoRo)
  - `fuel_type` (text) - Fuel used (HFO, LNG, MGO)
  - `year` (integer) - Reporting year
  - `ghg_intensity` (numeric) - GHG intensity in gCO₂e/MJ
  - `fuel_consumption` (numeric) - Fuel consumption in tonnes
  - `distance` (numeric) - Distance traveled in kilometers
  - `total_emissions` (numeric) - Total emissions in tonnes
  - `is_baseline` (boolean) - Whether this route is set as baseline
  - `created_at` (timestamptz) - Record creation timestamp
  - `updated_at` (timestamptz) - Record update timestamp

  ### 2. ship_compliance
  Tracks compliance balance calculations for ships by year
  - `id` (uuid, primary key)
  - `ship_id` (text) - Ship identifier
  - `year` (integer) - Compliance year
  - `cb_gco2eq` (numeric) - Compliance Balance in gCO₂eq
  - `target_intensity` (numeric) - Target GHG intensity for the year
  - `actual_intensity` (numeric) - Actual GHG intensity achieved
  - `energy_in_scope` (numeric) - Energy in scope (MJ)
  - `created_at` (timestamptz)
  - `updated_at` (timestamptz)

  ### 3. bank_entries
  Records banked surplus compliance balance for future use
  - `id` (uuid, primary key)
  - `ship_id` (text) - Ship identifier
  - `year` (integer) - Year the surplus was banked
  - `amount_gco2eq` (numeric) - Amount banked in gCO₂eq
  - `applied_amount` (numeric) - Amount already applied from this entry
  - `remaining_amount` (numeric) - Remaining available amount
  - `created_at` (timestamptz)

  ### 4. pools
  Registry of pooling arrangements between ships
  - `id` (uuid, primary key)
  - `year` (integer) - Pooling year
  - `total_cb_before` (numeric) - Sum of CB before pooling
  - `total_cb_after` (numeric) - Sum of CB after pooling
  - `created_at` (timestamptz)

  ### 5. pool_members
  Individual ship participation in pools with before/after CB values
  - `id` (uuid, primary key)
  - `pool_id` (uuid, foreign key to pools)
  - `ship_id` (text) - Ship identifier
  - `cb_before` (numeric) - CB before pooling
  - `cb_after` (numeric) - CB after pooling
  - `created_at` (timestamptz)

  ## Security
  - RLS enabled on all tables
  - Policies allow authenticated users to read all data
  - Policies allow authenticated users to insert/update data (suitable for internal platform)

  ## Indexes
  - Composite indexes on ship_id + year for performance
  - Index on route_id for quick lookups
  - Index on pool_id for member queries
*/

-- Create routes table
CREATE TABLE IF NOT EXISTS routes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  route_id text UNIQUE NOT NULL,
  vessel_type text NOT NULL,
  fuel_type text NOT NULL,
  year integer NOT NULL,
  ghg_intensity numeric(10, 4) NOT NULL,
  fuel_consumption numeric(10, 2) NOT NULL,
  distance numeric(10, 2) NOT NULL,
  total_emissions numeric(10, 2) NOT NULL,
  is_baseline boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create ship_compliance table
CREATE TABLE IF NOT EXISTS ship_compliance (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ship_id text NOT NULL,
  year integer NOT NULL,
  cb_gco2eq numeric(15, 2) NOT NULL,
  target_intensity numeric(10, 4) NOT NULL,
  actual_intensity numeric(10, 4) NOT NULL,
  energy_in_scope numeric(15, 2) NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(ship_id, year)
);

-- Create bank_entries table
CREATE TABLE IF NOT EXISTS bank_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ship_id text NOT NULL,
  year integer NOT NULL,
  amount_gco2eq numeric(15, 2) NOT NULL,
  applied_amount numeric(15, 2) DEFAULT 0,
  remaining_amount numeric(15, 2) NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- Create pools table
CREATE TABLE IF NOT EXISTS pools (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  year integer NOT NULL,
  total_cb_before numeric(15, 2) NOT NULL,
  total_cb_after numeric(15, 2) NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- Create pool_members table
CREATE TABLE IF NOT EXISTS pool_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pool_id uuid NOT NULL REFERENCES pools(id) ON DELETE CASCADE,
  ship_id text NOT NULL,
  cb_before numeric(15, 2) NOT NULL,
  cb_after numeric(15, 2) NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_routes_route_id ON routes(route_id);
CREATE INDEX IF NOT EXISTS idx_routes_year ON routes(year);
CREATE INDEX IF NOT EXISTS idx_routes_baseline ON routes(is_baseline);
CREATE INDEX IF NOT EXISTS idx_ship_compliance_ship_year ON ship_compliance(ship_id, year);
CREATE INDEX IF NOT EXISTS idx_bank_entries_ship_year ON bank_entries(ship_id, year);
CREATE INDEX IF NOT EXISTS idx_pool_members_pool_id ON pool_members(pool_id);
CREATE INDEX IF NOT EXISTS idx_pools_year ON pools(year);

-- Enable RLS
ALTER TABLE routes ENABLE ROW LEVEL SECURITY;
ALTER TABLE ship_compliance ENABLE ROW LEVEL SECURITY;
ALTER TABLE bank_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE pools ENABLE ROW LEVEL SECURITY;
ALTER TABLE pool_members ENABLE ROW LEVEL SECURITY;

-- RLS Policies for routes
CREATE POLICY "Allow authenticated users to read routes"
  ON routes FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Allow authenticated users to insert routes"
  ON routes FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Allow authenticated users to update routes"
  ON routes FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- RLS Policies for ship_compliance
CREATE POLICY "Allow authenticated users to read ship_compliance"
  ON ship_compliance FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Allow authenticated users to insert ship_compliance"
  ON ship_compliance FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Allow authenticated users to update ship_compliance"
  ON ship_compliance FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- RLS Policies for bank_entries
CREATE POLICY "Allow authenticated users to read bank_entries"
  ON bank_entries FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Allow authenticated users to insert bank_entries"
  ON bank_entries FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Allow authenticated users to update bank_entries"
  ON bank_entries FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- RLS Policies for pools
CREATE POLICY "Allow authenticated users to read pools"
  ON pools FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Allow authenticated users to insert pools"
  ON pools FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- RLS Policies for pool_members
CREATE POLICY "Allow authenticated users to read pool_members"
  ON pool_members FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Allow authenticated users to insert pool_members"
  ON pool_members FOR INSERT
  TO authenticated
  WITH CHECK (true);