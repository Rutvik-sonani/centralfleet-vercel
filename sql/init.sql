-- Create users table
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    company VARCHAR(255) NOT NULL,
    role VARCHAR(20) DEFAULT 'customer' CHECK (role IN ('customer', 'admin')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create updated_at trigger
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_users_updated_at BEFORE UPDATE
    ON users FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Create quotes table
CREATE TABLE IF NOT EXISTS quotes (
    id SERIAL PRIMARY KEY,
    quote_id VARCHAR(20) UNIQUE NOT NULL, -- Format: QTE-YYYYMMDD-XXXX
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    status VARCHAR(20) DEFAULT 'requested' CHECK (status IN ('requested', 'sent', 'accepted', 'rejected')),
    
    -- Route information
    pickup_address TEXT NOT NULL,
    pickup_city VARCHAR(100) NOT NULL,
    pickup_state VARCHAR(50) NOT NULL,
    pickup_zip VARCHAR(20) NOT NULL,
    pickup_date DATE,
    pickup_contact_name VARCHAR(100),
    pickup_contact_phone VARCHAR(20),
    pickup_contact_email VARCHAR(255),
    
    delivery_address TEXT NOT NULL,
    delivery_city VARCHAR(100) NOT NULL,
    delivery_state VARCHAR(50) NOT NULL,
    delivery_zip VARCHAR(20) NOT NULL,
    delivery_date DATE,
    delivery_contact_name VARCHAR(100),
    delivery_contact_phone VARCHAR(20),
    delivery_contact_email VARCHAR(255),
    
    -- Pricing
    price_per_vehicle DECIMAL(10,2),
    total_price DECIMAL(10,2),
    valid_until DATE,
    
    -- Special instructions and notes
    special_instructions TEXT,
    internal_notes TEXT,
    
    -- Status tracking
    requested_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    sent_at TIMESTAMP,
    responded_at TIMESTAMP,
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create quote_vehicles table
CREATE TABLE IF NOT EXISTS quote_vehicles (
    id SERIAL PRIMARY KEY,
    quote_id INTEGER NOT NULL REFERENCES quotes(id) ON DELETE CASCADE,
    vin VARCHAR(17),
    year INTEGER NOT NULL,
    make VARCHAR(50) NOT NULL,
    model VARCHAR(50) NOT NULL,
    condition VARCHAR(20) CHECK (condition IN ('running', 'non-running')) DEFAULT 'running',
    transport_type VARCHAR(20) CHECK (transport_type IN ('open', 'enclosed')) DEFAULT 'open',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create quote_attachments table
CREATE TABLE IF NOT EXISTS quote_attachments (
    id SERIAL PRIMARY KEY,
    quote_id INTEGER NOT NULL REFERENCES quotes(id) ON DELETE CASCADE,
    file_name VARCHAR(255) NOT NULL,
    file_path VARCHAR(500) NOT NULL,
    file_size INTEGER,
    file_type VARCHAR(100),
    uploaded_by INTEGER NOT NULL REFERENCES users(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create orders table (for accepted quotes)
CREATE TABLE IF NOT EXISTS orders (
    id SERIAL PRIMARY KEY,
    order_id VARCHAR(20) UNIQUE NOT NULL, -- Format: ORD-YYYYMMDD-XXXX
    quote_id INTEGER NOT NULL REFERENCES quotes(id),
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'in_transit', 'delivered', 'cancelled')),
    
    -- Carrier information
    carrier_name VARCHAR(255),
    carrier_contact VARCHAR(100),
    carrier_phone VARCHAR(20),
    carrier_email VARCHAR(255),
    
    -- Tracking
    tracking_number VARCHAR(100),
    estimated_pickup_date DATE,
    actual_pickup_date DATE,
    estimated_delivery_date DATE,
    actual_delivery_date DATE,
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create triggers for updated_at
CREATE TRIGGER update_quotes_updated_at BEFORE UPDATE
    ON quotes FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_orders_updated_at BEFORE UPDATE
    ON orders FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Create indexes for performance
CREATE INDEX idx_quotes_user_id ON quotes(user_id);
CREATE INDEX idx_quotes_status ON quotes(status);
CREATE INDEX idx_quotes_quote_id ON quotes(quote_id);
CREATE INDEX idx_quote_vehicles_quote_id ON quote_vehicles(quote_id);
CREATE INDEX idx_quote_attachments_quote_id ON quote_attachments(quote_id);
CREATE INDEX idx_orders_quote_id ON orders(quote_id);
CREATE INDEX idx_orders_user_id ON orders(user_id);
CREATE INDEX idx_orders_status ON orders(status);

-- Function to generate quote ID
CREATE OR REPLACE FUNCTION generate_quote_id()
RETURNS TEXT AS $$
DECLARE
    new_id TEXT;
    counter INTEGER;
BEGIN
    -- Get current date in YYYYMMDD format
    SELECT TO_CHAR(CURRENT_DATE, 'YYYYMMDD') INTO new_id;
    
    -- Get the next sequence number for today
    SELECT COALESCE(MAX(CAST(SUBSTRING(quote_id FROM 13) AS INTEGER)), 0) + 1
    INTO counter
    FROM quotes
    WHERE quote_id LIKE 'QTE-' || new_id || '-%';
    
    -- Format as QTE-YYYYMMDD-XXXX
    new_id := 'QTE-' || new_id || '-' || LPAD(counter::TEXT, 4, '0');
    
    RETURN new_id;
END;
$$ LANGUAGE plpgsql;

-- Function to generate order ID
CREATE OR REPLACE FUNCTION generate_order_id()
RETURNS TEXT AS $$
DECLARE
    new_id TEXT;
    counter INTEGER;
BEGIN
    -- Get current date in YYYYMMDD format
    SELECT TO_CHAR(CURRENT_DATE, 'YYYYMMDD') INTO new_id;
    
    -- Get the next sequence number for today
    SELECT COALESCE(MAX(CAST(SUBSTRING(order_id FROM 13) AS INTEGER)), 0) + 1
    INTO counter
    FROM orders
    WHERE order_id LIKE 'ORD-' || new_id || '-%';
    
    -- Format as ORD-YYYYMMDD-XXXX
    new_id := 'ORD-' || new_id || '-' || LPAD(counter::TEXT, 4, '0');
    
    RETURN new_id;
END;
$$ LANGUAGE plpgsql;