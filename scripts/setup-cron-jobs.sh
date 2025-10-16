#!/bin/bash

# Central Fleet - Cron Jobs Setup Script
# This script sets up the daily missed pickup and delivery notifications cron jobs

echo "Setting up Central Fleet cron jobs..."

# Configuration
CRON_USER="$(whoami)"  # Use current user
APP_URL="https://centralfleet.ca"  # Production URL
CRON_SECRET="central-fleet-cron-2024"  # Simple secret for development

# Create the cron job entries
PICKUP_CRON_ENTRY="0 9 * * * curl -X POST -H 'Authorization: Bearer $CRON_SECRET' $APP_URL/api/cron/missed-pickup-notifications >> /var/log/central-fleet-cron.log 2>&1"
DELIVERY_CRON_ENTRY="0 10 * * * curl -X POST -H 'Authorization: Bearer $CRON_SECRET' $APP_URL/api/cron/missed-delivery-notifications >> /var/log/central-fleet-cron.log 2>&1"

# Add to crontab
echo "Adding missed pickup notifications cron job (9:00 AM)..."
(crontab -l 2>/dev/null; echo "$PICKUP_CRON_ENTRY") | crontab -

echo "Adding missed delivery notifications cron job (10:00 AM)..."
(crontab -l 2>/dev/null; echo "$DELIVERY_CRON_ENTRY") | crontab -

echo "Cron jobs added successfully!"
echo "The missed pickup notifications will run daily at 9:00 AM"
echo "The missed delivery notifications will run daily at 10:00 AM"
echo ""
echo "To view the cron job:"
echo "crontab -l"
echo ""
echo "To remove the cron job:"
echo "crontab -e"
echo ""
echo "Logs will be written to: /var/log/central-fleet-cron.log"
echo ""
echo "IMPORTANT: Update the following in this script before running:"
echo "1. CRON_USER - Set to your web server user"
echo "2. APP_URL - Set to your actual domain"
echo "3. CRON_SECRET - Set to a secure random string"
echo ""
echo "Then run: chmod +x scripts/setup-cron-jobs.sh && ./scripts/setup-cron-jobs.sh"
