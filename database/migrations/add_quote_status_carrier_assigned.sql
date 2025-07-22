-- Migration: Add CARRIER_ASSIGNED status to QuoteStatus enum
-- This adds a new status to track when carriers have been assigned to quotes

-- Add the new status to the QuoteStatus enum
-- Note: In production, you may need to handle this differently depending on your database
-- For PostgreSQL, you can use ALTER TYPE to add new enum values
ALTER TYPE "QuoteStatus" ADD VALUE 'carrier_assigned';

-- Update any existing quotes that have assigned carriers but are still in ready_for_review status
UPDATE quotes 
SET status = 'carrier_assigned' 
WHERE status = 'ready_for_review' 
AND id IN (
  SELECT DISTINCT quote_id 
  FROM carrier_quotes 
  WHERE assigned_to_quote = true
);

-- Add comment for documentation
COMMENT ON TYPE "QuoteStatus" IS 'Quote status enum with carrier_assigned status for tracking carrier assignments';