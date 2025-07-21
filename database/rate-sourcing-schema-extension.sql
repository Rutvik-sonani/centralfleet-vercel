-- Rate Sourcing Database Schema Extension
-- This extends the existing Prisma schema with carrier quote request functionality

-- Add to prisma/schema.prisma:

-- ===============================
-- CARRIER QUOTE REQUEST WORKFLOW
-- ===============================

-- Track requests sent to carriers for specific quotes
model CarrierQuoteRequest {
  id                      String                @id @default(cuid()) @db.VarChar(30)
  quoteId                 Int                   @map("quote_id")
  carrierId               String                @map("carrier_id") @db.VarChar(20)
  requestId               String                @unique @map("request_id") @db.VarChar(30) // CQR-YYYYMMDD-XXXX
  
  // Request Details
  status                  CarrierRequestStatus  @default(SENT)
  priority                RequestPriority       @default(NORMAL)
  requestedAmount         Decimal?              @map("requested_amount") @db.Decimal(10, 2)
  maxAcceptableAmount     Decimal?              @map("max_acceptable_amount") @db.Decimal(10, 2)
  
  // Timeline Requirements
  requestDeadline         DateTime?             @map("request_deadline")
  estimatedResponse       DateTime?             @map("estimated_response")
  pickupFlexibility       Int?                  @map("pickup_flexibility") // days
  deliveryFlexibility     Int?                  @map("delivery_flexibility") // days
  
  // Communication
  requestMessage          String?               @map("request_message") @db.Text
  internalNotes          String?               @map("internal_notes") @db.Text
  contactPersonId        String?               @map("contact_person_id") @db.VarChar(30)
  
  // Tracking
  sentAt                 DateTime              @default(now()) @map("sent_at")
  responseReceivedAt     DateTime?             @map("response_received_at")
  followUpCount          Int                   @map("follow_up_count") @default(0)
  lastFollowUpAt         DateTime?             @map("last_follow_up_at")
  
  // Admin Actions
  sentByAdminId          Int                   @map("sent_by_admin_id")
  lastActionByAdminId    Int?                  @map("last_action_by_admin_id")
  
  // Email Integration
  emailThreadId          String?               @map("email_thread_id") @db.VarChar(100)
  emailStatus            EmailStatus?          @map("email_status")
  emailSentAt            DateTime?             @map("email_sent_at")
  emailDelivered         Boolean               @map("email_delivered") @default(false)
  emailOpened            Boolean               @map("email_opened") @default(false)
  
  createdAt              DateTime              @default(now()) @map("created_at")
  updatedAt              DateTime              @updatedAt @map("updated_at")

  // Relations
  quote                  Quote                 @relation(fields: [quoteId], references: [id], onDelete: Cascade)
  carrier                Carrier               @relation(fields: [carrierId], references: [id], onDelete: Cascade)
  contactPerson          CarrierContact?       @relation(fields: [contactPersonId], references: [id])
  sentByAdmin            User                  @relation("RequestSentBy", fields: [sentByAdminId], references: [id])
  lastActionByAdmin      User?                 @relation("RequestLastActionBy", fields: [lastActionByAdminId], references: [id])
  
  // Received quotes for this request
  carrierQuotes          CarrierQuote[]
  followUps              CarrierRequestFollowUp[]

  @@unique([quoteId, carrierId], name: "unique_quote_carrier_request")
  @@index([quoteId])
  @@index([carrierId])
  @@index([status])
  @@index([sentAt])
  @@index([requestDeadline])
  @@map("carrier_quote_requests")
}

-- Track follow-up communications
model CarrierRequestFollowUp {
  id                     String                @id @default(cuid()) @db.VarChar(30)
  carrierRequestId       String                @map("carrier_request_id") @db.VarChar(30)
  
  // Follow-up Details
  type                   FollowUpType
  method                 ContactMethod
  subject                String?               @db.VarChar(255)
  message                String                @db.Text
  
  // Communication Tracking
  sentAt                 DateTime              @default(now()) @map("sent_at")
  responseReceived       Boolean               @map("response_received") @default(false)
  responseReceivedAt     DateTime?             @map("response_received_at")
  
  // Admin Actions
  sentByAdminId          Int                   @map("sent_by_admin_id")
  
  // Email Integration
  emailMessageId         String?               @map("email_message_id") @db.VarChar(100)
  emailDelivered         Boolean               @map("email_delivered") @default(false)
  
  createdAt              DateTime              @default(now()) @map("created_at")

  // Relations
  carrierRequest         CarrierQuoteRequest   @relation(fields: [carrierRequestId], references: [id], onDelete: Cascade)
  sentByAdmin            User                  @relation(fields: [sentByAdminId], references: [id])

  @@index([carrierRequestId])
  @@index([sentAt])
  @@map("carrier_request_follow_ups")
}

-- Store received quotes from carriers
model CarrierQuote {
  id                     String                @id @default(cuid()) @db.VarChar(30)
  carrierRequestId       String                @map("carrier_request_id") @db.VarChar(30)
  quoteId                Int                   @map("quote_id")
  carrierId              String                @map("carrier_id") @db.VarChar(20)
  carrierQuoteId         String                @map("carrier_quote_id") @db.VarChar(50) // Carrier's internal quote ID
  
  // Quote Details
  status                 CarrierQuoteStatus    @default(RECEIVED)
  carrierAmount          Decimal               @map("carrier_amount") @db.Decimal(10, 2) // What carrier charges
  customerAmount         Decimal               @map("customer_amount") @db.Decimal(10, 2) // What we charge customer
  margin                 Decimal               @map("margin") @db.Decimal(10, 2) // Our margin
  marginPercentage       Decimal               @map("margin_percentage") @db.Decimal(5, 2) // Margin %
  
  // Service Details
  estimatedPickupDate    DateTime?             @map("estimated_pickup_date")
  estimatedDeliveryDate  DateTime?             @map("estimated_delivery_date")
  transitDays            Int?                  @map("transit_days")
  transportType          TransportType?        @map("transport_type")
  
  // Terms and Conditions
  paymentTerms           String?               @map("payment_terms") @db.VarChar(100)
  validUntil             DateTime?             @map("valid_until")
  cancellationTerms      String?               @map("cancellation_terms") @db.Text
  specialRequirements    String[]              @map("special_requirements") @default([])
  
  // Insurance and Coverage
  insuranceCoverage      Decimal?              @map("insurance_coverage") @db.Decimal(10, 2)
  deductible             Decimal?              @map("deductible") @db.Decimal(8, 2)
  
  // Additional Services
  expeditedService       Boolean               @map("expedited_service") @default(false)
  trackingIncluded       Boolean               @map("tracking_included") @default(true)
  storageAvailable       Boolean               @map("storage_available") @default(false)
  
  // Response Details
  responseMessage        String?               @map("response_message") @db.Text
  attachmentUrls         String[]              @map("attachment_urls") @default([])
  contactPersonId        String?               @map("contact_person_id") @db.VarChar(30)
  
  // Admin Actions
  reviewedByAdminId      Int?                  @map("reviewed_by_admin_id")
  reviewedAt             DateTime?             @map("reviewed_at")
  adminNotes             String?               @map("admin_notes") @db.Text
  selectedForCustomer    Boolean               @map("selected_for_customer") @default(false)
  selectedAt             DateTime?             @map("selected_at")
  
  // Timestamps
  receivedAt             DateTime              @default(now()) @map("received_at")
  createdAt              DateTime              @default(now()) @map("created_at")
  updatedAt              DateTime              @updatedAt @map("updated_at")

  // Relations
  carrierRequest         CarrierQuoteRequest   @relation(fields: [carrierRequestId], references: [id], onDelete: Cascade)
  quote                  Quote                 @relation(fields: [quoteId], references: [id], onDelete: Cascade)
  carrier                Carrier               @relation(fields: [carrierId], references: [id], onDelete: Cascade)
  contactPerson          CarrierContact?       @relation(fields: [contactPersonId], references: [id])
  reviewedByAdmin        User?                 @relation("QuoteReviewedBy", fields: [reviewedByAdminId], references: [id])

  @@unique([carrierRequestId, carrierQuoteId], name: "unique_carrier_quote")
  @@index([carrierRequestId])
  @@index([quoteId])
  @@index([carrierId])
  @@index([status])
  @@index([receivedAt])
  @@index([selectedForCustomer])
  @@map("carrier_quotes")
}

-- Add enums to existing schema:

enum CarrierRequestStatus {
  DRAFT         @map("draft")
  SENT          @map("sent")
  DELIVERED     @map("delivered")
  READ          @map("read")
  RESPONDED     @map("responded")
  DECLINED      @map("declined")
  EXPIRED       @map("expired")
  CANCELLED     @map("cancelled")
}

enum RequestPriority {
  LOW           @map("low")
  NORMAL        @map("normal")
  HIGH          @map("high")
  URGENT        @map("urgent")
}

enum EmailStatus {
  PENDING       @map("pending")
  SENT          @map("sent")
  DELIVERED     @map("delivered")
  BOUNCED       @map("bounced")
  FAILED        @map("failed")
}

enum FollowUpType {
  REMINDER      @map("reminder")
  URGENT        @map("urgent")
  CLARIFICATION @map("clarification")
  DEADLINE      @map("deadline")
  FINAL_NOTICE  @map("final_notice")
}

enum ContactMethod {
  EMAIL         @map("email")
  PHONE         @map("phone")
  SMS           @map("sms")
  SYSTEM        @map("system")
}

enum CarrierQuoteStatus {
  RECEIVED      @map("received")
  UNDER_REVIEW  @map("under_review")
  APPROVED      @map("approved")
  REJECTED      @map("rejected")
  SELECTED      @map("selected")
  EXPIRED       @map("expired")
}

-- Add relations to existing models:

-- Add to Quote model:
-- carrierRequests     CarrierQuoteRequest[]
-- carrierQuotes       CarrierQuote[]

-- Add to Carrier model:
-- quoteRequests       CarrierQuoteRequest[]
-- quotes              CarrierQuote[]

-- Add to User model (Admin):
-- sentRequests        CarrierQuoteRequest[] @relation("RequestSentBy")
-- lastActionRequests  CarrierQuoteRequest[] @relation("RequestLastActionBy")
-- reviewedQuotes      CarrierQuote[]        @relation("QuoteReviewedBy")
-- sentFollowUps       CarrierRequestFollowUp[]

-- Add to CarrierContact model:
-- quoteRequests       CarrierQuoteRequest[]
-- carrierQuotes       CarrierQuote[]