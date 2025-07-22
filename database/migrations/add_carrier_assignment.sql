-- Migration: Add Carrier Assignment Fields to CarrierQuote
-- This migration adds assignment capability to the existing CarrierQuote model
-- to support primary/backup carrier assignment functionality

-- Add assignment fields to carrier_quotes table
ALTER TABLE carrier_quotes 
ADD COLUMN assigned_to_quote BOOLEAN DEFAULT FALSE,
ADD COLUMN assigned_at TIMESTAMP,
ADD COLUMN assigned_by_admin_id INTEGER REFERENCES users(id),
ADD COLUMN assignment_notes TEXT,
ADD COLUMN assignment_priority INTEGER DEFAULT NULL CHECK (assignment_priority >= 1 AND assignment_priority <= 5);

-- Create index for efficient queries
CREATE INDEX idx_carrier_quotes_assigned ON carrier_quotes(assigned_to_quote, assignment_priority);
CREATE INDEX idx_carrier_quotes_assignment_date ON carrier_quotes(assigned_at);

-- Add carrier_assigned status to existing QuoteStatus enum if needed
-- This would be handled in Prisma schema update

-- Comments for clarity
COMMENT ON COLUMN carrier_quotes.assigned_to_quote IS 'Boolean flag indicating if this carrier quote is assigned to the quote';
COMMENT ON COLUMN carrier_quotes.assigned_at IS 'Timestamp when the carrier was assigned';
COMMENT ON COLUMN carrier_quotes.assigned_by_admin_id IS 'Admin user who made the assignment';
COMMENT ON COLUMN carrier_quotes.assignment_notes IS 'Optional notes about the assignment';
COMMENT ON COLUMN carrier_quotes.assignment_priority IS 'Assignment priority: 1=primary, 2+=backup. NULL=not assigned';