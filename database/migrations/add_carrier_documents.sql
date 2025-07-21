-- Add carrier documents table
CREATE TABLE IF NOT EXISTS carrier_documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    carrier_id UUID NOT NULL REFERENCES carriers(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    type VARCHAR(50) NOT NULL CHECK (type IN ('insurance', 'registration', 'license', 'certificate', 'other')),
    url TEXT NOT NULL,
    uploaded_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    expiry_date DATE,
    status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('valid', 'expired', 'pending')),
    verified_by UUID REFERENCES users(id),
    verified_at TIMESTAMP WITH TIME ZONE,
    file_size INTEGER NOT NULL,
    mime_type VARCHAR(100) NOT NULL,
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- Create indexes
CREATE INDEX idx_carrier_documents_carrier_id ON carrier_documents(carrier_id);
CREATE INDEX idx_carrier_documents_type ON carrier_documents(type);
CREATE INDEX idx_carrier_documents_status ON carrier_documents(status);
CREATE INDEX idx_carrier_documents_expiry ON carrier_documents(expiry_date);

-- Add RLS policies
ALTER TABLE carrier_documents ENABLE ROW LEVEL SECURITY;

-- Allow authenticated users to read carrier documents
CREATE POLICY "Users can read carrier documents" ON carrier_documents
    FOR SELECT USING (auth.role() = 'authenticated');

-- Allow admin users to manage carrier documents
CREATE POLICY "Admin users can manage carrier documents" ON carrier_documents
    FOR ALL USING (
        auth.jwt() ->> 'role' = 'admin' OR 
        auth.jwt() ->> 'role' = 'super_admin'
    );

-- Add trigger for updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_carrier_documents_updated_at 
    BEFORE UPDATE ON carrier_documents 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

-- Add comments for documentation
COMMENT ON TABLE carrier_documents IS 'Stores documents uploaded for carriers including insurance, registration, licenses, etc.';
COMMENT ON COLUMN carrier_documents.type IS 'Type of document: insurance, registration, license, certificate, other';
COMMENT ON COLUMN carrier_documents.status IS 'Document status: valid, expired, pending verification';
COMMENT ON COLUMN carrier_documents.expiry_date IS 'When the document expires (for time-sensitive documents like insurance)';
COMMENT ON COLUMN carrier_documents.verified_by IS 'User ID who verified the document';
COMMENT ON COLUMN carrier_documents.file_size IS 'File size in bytes';
COMMENT ON COLUMN carrier_documents.mime_type IS 'MIME type of the uploaded file';