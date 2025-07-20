# 🚛 Central Fleet - Project Overview

**Project:** Central Fleet Vehicle Transport Management Platform  
**Created:** January 20, 2025  
**Status:** Active Development  
**Last Updated:** January 20, 2025  

---

## **📋 Project Summary**

Central Fleet is a comprehensive vehicle transport management platform built with Next.js 15, designed to streamline the entire logistics workflow from quote requests to payment processing. The application serves both customers requesting vehicle transport services and administrators managing operations.

### **🎯 Business Objectives**

- **Streamline vehicle transport operations** from quote to delivery
- **Provide real-time tracking** for customers and administrators
- **Automate billing and payment processing** via Stripe integration
- **Enable efficient quote management** with pricing and approval workflows
- **Deliver mobile-responsive experience** for all user types

---

## **🏗️ Technical Architecture**

### **Technology Stack**

| Layer | Technology | Version | Purpose |
|-------|------------|---------|---------|
| **Frontend** | Next.js | 15.2.4 | React framework with App Router |
| **UI Library** | React | 19 | Component-based UI |
| **Language** | TypeScript | 5 | Type safety and developer experience |
| **Styling** | TailwindCSS | 3.4.17 | Utility-first CSS framework |
| **Components** | Radix UI | Latest | Accessible component primitives |
| **Database** | PostgreSQL | Latest | Primary data store (Neon hosted) |
| **ORM** | Prisma | 6.11.0 | Type-safe database client |
| **Authentication** | JWT + bcrypt | Latest | Token-based auth with password hashing |
| **Payments** | Stripe | 18.3.0 | Payment processing |
| **Maps** | Google Maps API | 1.16.10 | Route visualization and geocoding |

### **Architecture Patterns**

- **MVC Pattern**: Clear separation between models (Prisma), views (React components), and controllers (API routes)
- **Component-Based Architecture**: Reusable UI components with proper composition
- **Context-Driven State**: React Context for global state management
- **RESTful API Design**: Resource-based endpoints with proper HTTP methods
- **Database-First Design**: Prisma schema drives TypeScript types

---

## **📊 Business Domain Model**

### **Core Entities**

```mermaid
erDiagram
    User ||--o{ Quote : creates
    User ||--o{ Order : owns
    User ||--o{ Invoice : receives
    User ||--o{ Notification : receives
    
    Quote ||--o{ QuoteVehicle : contains
    Quote ||--o{ QuoteAttachment : has
    Quote ||--o{ Order : generates
    
    Order ||--o{ Invoice : triggers
    Order }o--|| QuoteVehicle : for
    
    Invoice ||--o{ InvoiceLineItem : contains
```

### **Business Workflow**

1. **Quote Request** → Customer submits transport details with vehicles
2. **Quote Processing** → Admin reviews and provides pricing
3. **Quote Approval** → Customer accepts quote terms
4. **Order Creation** → Accepted quote becomes active order
5. **Carrier Assignment** → Admin assigns carrier and tracking details
6. **Transport Execution** → Real-time tracking and status updates
7. **Invoice Generation** → Completed transport triggers billing
8. **Payment Processing** → Stripe-powered payment collection
9. **Order Completion** → Final status update and notifications

### **User Roles & Permissions**

| Role | Permissions | Access Level |
|------|-------------|--------------|
| **Customer** | Create quotes, view orders, pay invoices, track shipments | Own data only |
| **Admin** | Manage all quotes/orders/invoices, assign carriers, generate reports | Full system access |

---

## **🖥️ Application Structure**

### **Customer Portal** (`/dashboard`)
- **Dashboard**: Summary of quotes, orders, invoices with quick actions
- **Quote Request**: Multi-step form with Google Maps integration
- **Order Tracking**: Real-time status updates with carrier details
- **Invoice Management**: View and pay invoices via Stripe
- **Profile Management**: Update personal and company information

### **Admin Portal** (`/admin`)
- **Admin Dashboard**: System-wide metrics and pending actions
- **Quote Management**: Review, price, and approve customer quotes
- **Order Operations**: Assign carriers, update status, manage delivery
- **Invoice Administration**: Generate invoices, track payments
- **User Management**: Manage customer accounts and permissions
- **Reports & Analytics**: Business intelligence and performance metrics

### **API Layer** (`/api`)
```
/api/
├── auth/          # Authentication endpoints
├── quotes/        # Quote management
├── orders/        # Order operations
├── invoices/      # Invoice handling
├── payments/      # Stripe integration
├── profile/       # User management
├── notifications/ # Real-time notifications
└── admin/         # Admin-specific endpoints
```

---

## **🗄️ Database Schema**

### **Core Tables**

| Table | Purpose | Key Relationships |
|-------|---------|-------------------|
| `users` | User accounts (customers & admins) | Parent to all user-specific data |
| `quotes` | Transport quote requests | User → Quote (1:N) |
| `quote_vehicles` | Vehicles in quote requests | Quote → QuoteVehicle (1:N) |
| `quote_attachments` | File uploads for quotes | Quote → QuoteAttachment (1:N) |
| `orders` | Active transport orders | Quote → Order (1:N) |
| `invoices` | Billing and payment records | Order → Invoice (1:N) |
| `invoice_line_items` | Detailed invoice breakdown | Invoice → LineItem (1:N) |
| `notifications` | User notifications | User → Notification (1:N) |

### **Business Enums**

```typescript
enum QuoteStatus { REQUESTED, SENT, ACCEPTED, REJECTED }
enum OrderStatus { PENDING, CONFIRMED, IN_TRANSIT, DELIVERED, CANCELLED }
enum InvoiceStatus { UNPAID, PAID, OVERDUE, PROCESSING, CANCELLED }
enum TransportType { OPEN, ENCLOSED }
enum VehicleCondition { RUNNING, NON_RUNNING }
enum NotificationType { ORDER_UPDATE, PAYMENT, QUOTE, DELIVERY, SYSTEM, REMINDER }
```

---

## **🔧 Development Environment**

### **Setup Requirements**

- **Node.js**: 18+ (for Next.js 15 compatibility)
- **Package Manager**: npm or pnpm
- **Database**: PostgreSQL (local or Neon cloud)
- **Environment Variables**: See `.env.example`

### **Key Environment Variables**

```bash
# Database
DATABASE_URL="postgresql://..."

# Authentication
JWT_SECRET="your-secret-key"

# Google Maps
GOOGLE_MAPS_API_KEY="your-maps-key"
NEXT_PUBLIC_GOOGLE_MAPS_API_KEY="your-maps-key"

# Stripe Payments
STRIPE_SECRET_KEY="sk_test_..."
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY="pk_test_..."
STRIPE_WEBHOOK_SECRET="whsec_..."
```

### **Development Commands**

```bash
# Development
npm run dev          # Start development server
npm run build        # Build for production
npm run start        # Start production server

# Database
npx prisma generate  # Generate Prisma client
npx prisma db push   # Push schema changes
npx prisma studio    # Open database browser
```

---

## **🚀 Deployment & Infrastructure**

### **Current Setup**
- **Hosting**: Not specified (likely Vercel-ready)
- **Database**: Neon PostgreSQL (cloud-hosted)
- **CDN**: Next.js built-in optimizations
- **Payments**: Stripe (test mode configured)

### **Production Considerations**
- **Environment**: Production environment variables required
- **SSL**: HTTPS enforcement for security
- **Monitoring**: Application and database monitoring needed
- **Backups**: Database backup strategy required
- **Scaling**: Horizontal scaling considerations

---

## **📋 Feature Status**

### **✅ Completed Features**

- [x] **User Authentication**: JWT-based auth with bcrypt password hashing
- [x] **Quote Management**: Full CRUD operations with file attachments
- [x] **Order Tracking**: Status updates and carrier assignment
- [x] **Invoice System**: Generation, viewing, and payment processing
- [x] **Payment Integration**: Stripe payment processing with webhooks
- [x] **Google Maps**: Address autocomplete and route visualization
- [x] **Responsive Design**: Mobile-optimized interface
- [x] **Admin Portal**: Complete administrative interface
- [x] **Notification System**: Real-time user notifications
- [x] **Database Design**: Normalized schema with proper relationships

### **🔄 In Development**

- [ ] **Enhanced Security**: Rate limiting and security hardening
- [ ] **Performance Optimization**: Caching and query optimization
- [ ] **Testing Suite**: Comprehensive test coverage
- [ ] **API Documentation**: OpenAPI/Swagger specification

### **📅 Planned Features**

- [ ] **Real-time Tracking**: Live GPS tracking integration
- [ ] **Mobile Apps**: Native iOS/Android applications
- [ ] **Advanced Analytics**: Business intelligence dashboard
- [ ] **Multi-language Support**: Internationalization
- [ ] **Document Management**: Enhanced file handling
- [ ] **Integration APIs**: Third-party carrier integrations

---

## **🔒 Security & Compliance**

### **Current Security Measures**
- **Password Security**: bcrypt hashing with 10 rounds
- **Session Management**: HTTP-only cookies for token storage
- **Content Security Policy**: Configured for external services
- **Payment Security**: PCI-compliant Stripe integration
- **Input Validation**: Basic validation on API endpoints

### **Security Improvements Needed**
- **Rate Limiting**: Prevent brute force attacks
- **Environment Security**: Remove hardcoded fallbacks
- **Audit Logging**: Track security-relevant actions
- **2FA Implementation**: Multi-factor authentication
- **Data Encryption**: Encrypt sensitive data at rest

---

## **📊 Performance Metrics**

### **Current Performance**
- **Page Load**: ~2-3 seconds (development)
- **API Response**: ~100-300ms average
- **Database Queries**: Optimized with Prisma
- **Bundle Size**: ~2MB total (could be optimized)

### **Performance Goals**
- **Page Load**: <3s on 3G network
- **API Response**: <200ms 95th percentile
- **Database**: <100ms query average
- **Bundle**: <500KB initial load

---

## **🛠️ Maintenance & Support**

### **Code Quality**
- **TypeScript**: Strong typing throughout
- **ESLint**: Code quality enforcement (disabled in dev)
- **Prettier**: Code formatting (not configured)
- **Documentation**: Inline comments and README files

### **Monitoring Requirements**
- **Application Monitoring**: Error tracking and performance
- **Database Monitoring**: Query performance and health
- **Business Metrics**: User engagement and conversion
- **Security Monitoring**: Authentication and access patterns

---

## **👥 Team & Collaboration**

### **Development Workflow**
- **Version Control**: Git with feature branch strategy
- **Code Review**: Pull request process recommended
- **Testing**: Manual testing (automated tests needed)
- **Deployment**: Manual deployment (CI/CD recommended)

### **Documentation Standards**
- **Code Comments**: TypeScript interfaces and complex logic
- **API Documentation**: OpenAPI specification needed
- **Database Schema**: Prisma schema as documentation
- **User Guides**: End-user documentation needed

---

## **📈 Success Metrics & KPIs**

### **Business Metrics**
- **Quote Conversion Rate**: Quotes to orders conversion
- **Order Completion Rate**: Successfully delivered orders
- **Payment Success Rate**: Successful payment processing
- **Customer Satisfaction**: User feedback and ratings

### **Technical Metrics**
- **System Uptime**: 99.9% availability target
- **Response Time**: Sub-200ms API response goal
- **Error Rate**: <0.1% error rate target
- **Security Incidents**: Zero security breaches

---

## **🔍 Recent Analysis**

| Analysis Type | Date | Status | Key Findings |
|---------------|------|--------|--------------|
| **Architecture Review** | 2025-01-20 | ✅ Complete | Strong foundation, security improvements needed |
| **Security Audit** | Pending | 🔄 Needed | Critical: JWT secrets, rate limiting |
| **Performance Analysis** | Pending | 🔄 Needed | Optimization opportunities identified |
| **Code Quality Review** | Pending | 🔄 Needed | TypeScript compliance, testing coverage |

---

## **📞 Project Contacts**

| Role | Contact | Responsibility |
|------|---------|----------------|
| **Project Owner** | TBD | Business requirements and roadmap |
| **Lead Developer** | TBD | Technical architecture and implementation |
| **DevOps Engineer** | TBD | Deployment and infrastructure |
| **QA Lead** | TBD | Testing and quality assurance |

---

**Document Version:** 1.0  
**Last Updated:** January 20, 2025  
**Next Review:** February 20, 2025