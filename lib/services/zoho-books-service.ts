interface ZohoTokenResponse {
  access_token: string;
  expires_in: number;
  token_type: string;
}

interface ZohoBillingAddress {
  attention: string;
  address: string;
  street2?: string;
  state_code: string;
  city: string;
  state: string;
  zip: string | number;
  country: string;
  fax?: string;
  phone?: string;
}

interface ZohoContactPerson {
  salutation?: string;
  first_name: string;
  last_name: string;
  email: string;
  phone?: string;
  mobile?: string;
  designation?: string;
  department?: string;
  skype?: string;
  is_primary_contact: boolean;
}

interface ZohoContactRequest {
  contact_name: string;
  company_name: string;
  contact_type: "customer" | "vendor";
  customer_sub_type?: "business";
  billing_address?: ZohoBillingAddress;
  contact_persons: ZohoContactPerson[];
}

interface ZohoContactResponse {
  contact: {
    contact_id: string;
    contact_name: string;
    company_name: string;
    billing_address?: {
      address_id: string;
      attention: string;
      address: string;
      street2?: string;
      state_code: string;
      city: string;
      state: string;
      zip: string;
      country: string;
      fax?: string;
      phone?: string;
    };
  };
}

interface ZohoErrorResponse {
  code: number;
  message: string;
}

interface ZohoContactListResponse {
  code: number;
  message: string;
  contacts?: Array<{
    contact_id: string;
    contact_name: string;
    contact_type?: string;
  }>;
}

interface ZohoInvoiceLineItem {
  line_item_id?: string;
  item_id?: string;
  description: string;
  rate: number;
  quantity: number;
  unit?: string;
  discount_amount?: number;
  discount?: number;
  tax_id?: string;
}

interface ZohoCustomField {
  customfield_id?: string;
  index?: number;
  label?: string;
  value: string | number;
}

interface ZohoInvoiceRequest {
  customer_id: string;
  invoice_number: string;
  reference_number?: string;
  date: string;
  is_discount_before_tax?: boolean;
  discount_type?: string;
  is_inclusive_tax?: boolean;
  exchange_rate?: number;
  line_items: ZohoInvoiceLineItem[];
  notes?: string;
  terms?: string;
  billing_address_id?: string;
  custom_fields?: ZohoCustomField[];
}

interface ZohoInvoiceResponse {
  invoice: {
    invoice_id: string;
    invoice_number: string;
    reference_number?: string;
    customer_id: string;
    customer_name: string;
    status: string;
    date: string;
    due_date: string;
    sub_total: number;
    tax_total: number;
    total: number;
    balance: number;
    billing_address?: {
      address_id: string;
      attention: string;
      address: string;
      street2?: string;
      city: string;
      state: string;
      zip: string;
      country: string;
    };
    line_items: Array<{
      line_item_id: string;
      description: string;
      rate: number;
      quantity: number;
      unit: string;
      item_total: number;
    }>;
  };
}

interface ZohoInvoiceListResponse {
  invoices?: Array<{
    invoice_id: string;
    invoice_number: string;
    reference_number?: string;
  }>;
  page_context?: {
    page?: number;
    per_page?: number;
    has_more_page?: boolean;
  };
}

interface ZohoVendorLineItem {
  description: string;
  rate: number;
  quantity: number;
  tax_id?: string;
  item_id?: string;
  account_id?: string;
}

interface ZohoItemRequest {
  name: string;
  item_type: "sales" | "purchases" | "sales_and_purchases";
  rate?: number;
  purchase_rate?: number;
  account_id?: string;
  purchase_account_id?: string;
  description?: string;
  custom_fields?: ZohoCustomField[];
}

interface ZohoItemResponse {
  item: {
    item_id: string;
    name: string;
  };
}

interface ZohoPurchaseOrderRequest {
  vendor_id: string;
  purchaseorder_number?: string;
  reference_number?: string;
  date: string;
  line_items: ZohoVendorLineItem[];
  notes?: string;
  custom_fields?: ZohoCustomField[];
}

interface ZohoPurchaseOrderResponse {
  purchaseorder: {
    purchaseorder_id: string;
    purchaseorder_number: string;
  };
}

interface ZohoPurchaseOrderDetailResponse {
  purchaseorder: {
    purchaseorder_id: string;
    purchaseorder_number?: string;
    reference_number?: string;
    total?: number;
    sub_total?: number;
    tax_total?: number;
    line_items?: Array<{
      rate?: number;
      quantity?: number;
      item_total?: number;
      total?: number;
      amount?: number;
    }>;
  };
}

interface ZohoBillRequest {
  vendor_id: string;
  bill_number?: string;
  reference_number?: string;
  date: string;
  line_items: ZohoVendorLineItem[];
  notes?: string;
}

interface ZohoBillResponse {
  bill: {
    bill_id: string;
    bill_number: string;
    reference_number?: string;
  };
}

interface ZohoCustomerPaymentRequest {
  customer_id: string;
  payment_mode: string;
  amount: number;
  date: string;
  reference_number?: string;
  description?: string;
  account_id?: string;
  invoices: Array<{
    invoice_id: string;
    amount_applied: number;
  }>;
}

interface ZohoCustomerPaymentResponse {
  payment: {
    payment_id: string;
    payment_number?: string;
    amount?: number;
  };
}

export class ZohoBooksService {
  private readonly baseUrl = 'https://www.zohoapis.ca/books/v3';
  private readonly organizationId = '110000768765';
  private readonly refreshToken = process.env.ZOHO_REFRESH_TOKEN || '1000.fabf837b44b355048d3e52384f53f61b.92b795f7b249ca4347a17c3a848a1899';
  private readonly clientId = process.env.ZOHO_CLIENT_ID || '1000.EXSTBFYUIE440M8MSO64R98AZ39BIR';
  private readonly clientSecret = process.env.ZOHO_CLIENT_SECRET || 'f3233be2a5e10d0437bc289dc58f3faf2be6191c4c';
  
  private accessToken: string | null = null;
  private tokenExpiry: number = 0;

  /**
   * Get a valid access token, refreshing if necessary
   */
  private async getAccessToken(): Promise<string> {
    const now = Date.now();
    
    // Check if we have a valid token
    if (this.accessToken && now < this.tokenExpiry) {
      return this.accessToken;
    }

    try {
      const response = await fetch('https://accounts.zohocloud.ca/oauth/v2/token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          refresh_token: this.refreshToken,
          client_id: this.clientId,
          client_secret: this.clientSecret,
          grant_type: 'refresh_token',
        }),
      });

      if (!response.ok) {
        throw new Error(`Failed to refresh token: ${response.status} ${response.statusText}`);
      }

      const data: ZohoTokenResponse = await response.json();
      
      this.accessToken = data.access_token;
      // Set expiry to 50 minutes (tokens are valid for 1 hour, but we refresh early)
      this.tokenExpiry = now + (50 * 60 * 1000);
      
      return this.accessToken;
    } catch (error) {
      console.error('Error refreshing Zoho access token:', error);
      throw new Error('Failed to get Zoho access token');
    }
  }

  /**
   * Make an authenticated request to Zoho Books API
   */
  private async makeRequest<T>(
    endpoint: string, 
    method: 'GET' | 'POST' | 'PUT' | 'DELETE' = 'GET',
    body?: any
  ): Promise<T> {
    const accessToken = await this.getAccessToken();
    const separator = endpoint.includes('?') ? '&' : '?';
    const url = `${this.baseUrl}${endpoint}${separator}organization_id=${this.organizationId}`;

    const headers: Record<string, string> = {
      'Authorization': `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    };

    const config: RequestInit = {
      method,
      headers,
    };

    if (body && (method === 'POST' || method === 'PUT')) {
      config.body = JSON.stringify(body);
    }

    try {
      const response = await fetch(url, config);
      
      if (!response.ok) {
        const errorText = await response.text();
        let errorMessage = `HTTP ${response.status}: ${response.statusText}`;
        
        try {
          const errorData = JSON.parse(errorText) as ZohoErrorResponse;
          errorMessage = `Zoho API Error ${errorData.code}: ${errorData.message}`;
        } catch {
          // If we can't parse the error, use the raw text
          errorMessage += ` - ${errorText}`;
        }
        
        throw new Error(errorMessage);
      }

      return await response.json();
    } catch (error) {
      console.error(`Zoho Books API request failed for ${endpoint}:`, error);
      throw error;
    }
  }

  /**
   * Create a customer contact in Zoho Books
   */
  async createContact(contactData: ZohoContactRequest): Promise<ZohoContactResponse> {
    try {
      console.log('Creating Zoho Books contact:', contactData.contact_name);
      const response = await this.makeRequest<ZohoContactResponse>(
        '/contacts',
        'POST',
        contactData
      );
      
      console.log('Successfully created Zoho Books contact:', response.contact.contact_id);
      return response;
    } catch (error) {
      console.error('Failed to create Zoho Books contact:', error);
      throw error;
    }
  }

  /**
   * Update a customer contact in Zoho Books
   */
  async updateContact(contactId: string, contactData: ZohoContactRequest): Promise<ZohoContactResponse> {
    try {
      console.log('Updating Zoho Books contact:', contactId);
      const response = await this.makeRequest<ZohoContactResponse>(
        `/contacts/${contactId}`,
        'PUT',
        contactData
      );
      
      console.log('Successfully updated Zoho Books contact:', contactId);
      return response;
    } catch (error) {
      console.error('Failed to update Zoho Books contact:', error);
      throw error;
    }
  }

  /**
   * Convert user data to Zoho contact format
   */
  private userToZohoContact(user: {
    firstName: string;
    lastName: string;
    email: string;
    company: string;
    phone?: string | null;
    billingAddress?: any;
  }): ZohoContactRequest {
    const contactPerson: ZohoContactPerson = {
      first_name: user.firstName,
      last_name: user.lastName,
      email: user.email,
      is_primary_contact: true,
    };

    if (user.phone) {
      contactPerson.phone = user.phone;
    }

    const contactRequest: ZohoContactRequest = {
      contact_name: user.company || `${user.firstName} ${user.lastName}`,
      company_name: user.company || `${user.firstName} ${user.lastName}`,
      contact_type: "customer",
      customer_sub_type: "business",
      contact_persons: [contactPerson],
    };

    // Add billing address if available
    if (user.billingAddress) {
      const billing = user.billingAddress;
      contactRequest.billing_address = {
        attention: `${user.firstName} ${user.lastName}`,
        address: billing.address || '',
        street2: billing.street2,
        state_code: billing.state || billing.province || '',
        city: billing.city || '',
        state: billing.state || billing.province || '',
        zip: billing.postalCode || billing.zip || '',
        country: billing.country || 'Canada',
        phone: user.phone || undefined,
      };
    }

    return contactRequest;
  }

  /**
   * Create a Zoho Books contact from user data
   */
  async createContactFromUser(user: {
    firstName: string;
    lastName: string;
    email: string;
    company: string;
    phone?: string | null;
    billingAddress?: any;
  }): Promise<{ contactId: string; billingAddressId?: string }> {
    const contactData = this.userToZohoContact(user);
    try {
      const response = await this.createContact(contactData);
      return {
        contactId: response.contact.contact_id,
        billingAddressId: response.contact.billing_address?.address_id,
      };
    } catch (error) {
      const isDuplicateCustomerNameError =
        error instanceof Error &&
        error.message.includes('Zoho API Error 3062') &&
        error.message.toLowerCase().includes('customer');

      if (!isDuplicateCustomerNameError) {
        throw error;
      }

      const fallbackCustomerName =
        (user.company || '').trim() ||
        `${user.firstName || ''} ${user.lastName || ''}`.trim() ||
        user.email;
      const existingCustomer = await this.findCustomerByName(fallbackCustomerName);
      if (!existingCustomer) {
        throw error;
      }

      let billingAddressId: string | undefined;
      try {
        const existingCustomerDetail = await this.getContact(existingCustomer.contact_id);
        billingAddressId = existingCustomerDetail.contact.billing_address?.address_id;
      } catch {
        // Non-blocking: if detail fetch fails, still return contact id.
      }

      return {
        contactId: existingCustomer.contact_id,
        billingAddressId,
      };
    }
  }

  /**
   * Create a Zoho Books vendor from carrier data
   */
  async createVendorFromCarrier(carrier: {
    name: string;
    contactName?: string;
    contactEmail: string;
    contactPhone?: string;
    streetAddress?: string;
    city?: string;
    province?: string;
    postalCode?: string;
    country?: string;
  }): Promise<{ vendorId: string; billingAddressId?: string }> {
    const [firstName, ...lastNameParts] = (carrier.contactName || carrier.name || 'Carrier Contact').trim().split(/\s+/);
    const lastName = lastNameParts.join(' ').trim() || 'Contact';

    const contactData: ZohoContactRequest = {
      contact_name: carrier.name,
      company_name: carrier.name,
      contact_type: "vendor",
      contact_persons: [{
        first_name: firstName || 'Carrier',
        last_name: lastName,
        email: carrier.contactEmail,
        phone: carrier.contactPhone,
        is_primary_contact: true,
      }],
      billing_address: {
        attention: carrier.contactName || carrier.name,
        address: carrier.streetAddress || '',
        state_code: carrier.province || '',
        city: carrier.city || '',
        state: carrier.province || '',
        zip: carrier.postalCode || '',
        country: carrier.country || 'Canada',
        phone: carrier.contactPhone,
      }
    };

    try {
      const response = await this.createContact(contactData);
      return {
        vendorId: response.contact.contact_id,
        billingAddressId: response.contact.billing_address?.address_id,
      };
    } catch (error) {
      const isDuplicateVendorNameError =
        error instanceof Error &&
        error.message.includes('Zoho API Error 3062') &&
        error.message.toLowerCase().includes('vendor with the name');

      if (!isDuplicateVendorNameError) {
        throw error;
      }

      const existingVendor = await this.findVendorByName(carrier.name);
      if (!existingVendor) {
        throw error;
      }

      // If vendor already exists in Zoho with same name, reuse and refresh details.
      const reused = await this.updateVendorFromCarrier(existingVendor.contact_id, carrier);
      try {
        await this.markContactAsActive(reused.vendorId);
      } catch {
        // Ignore activate failures here; PO flow also activates before create.
      }
      return reused;
    }
  }

  private async findVendorByName(name: string): Promise<{ contact_id: string; contact_name: string } | null> {
    const encoded = encodeURIComponent(name.trim());
    const response = await this.makeRequest<ZohoContactListResponse>(
      `/contacts?contact_type=vendor&contact_name_contains=${encoded}`
    );

    const contacts = response.contacts || [];
    const normalized = name.trim().toLowerCase();
    const exactMatch = contacts.find(
      (contact) =>
        String(contact.contact_name || '').trim().toLowerCase() === normalized
    );

    if (exactMatch) {
      return {
        contact_id: exactMatch.contact_id,
        contact_name: exactMatch.contact_name,
      };
    }

    const firstVendor = contacts.find((contact) => {
      const type = String(contact.contact_type || '').toLowerCase();
      return type === 'vendor' || type === '';
    });

    if (!firstVendor) return null;

    return {
      contact_id: firstVendor.contact_id,
      contact_name: firstVendor.contact_name,
    };
  }

  /**
   * Update an existing Zoho Books vendor from carrier data
   */
  async updateVendorFromCarrier(
    vendorId: string,
    carrier: {
      name: string;
      contactName?: string;
      contactEmail: string;
      contactPhone?: string;
      streetAddress?: string;
      city?: string;
      province?: string;
      postalCode?: string;
      country?: string;
    }
  ): Promise<{ vendorId: string; billingAddressId?: string }> {
    const [firstName, ...lastNameParts] = (carrier.contactName || carrier.name || 'Carrier Contact').trim().split(/\s+/);
    const lastName = lastNameParts.join(' ').trim() || 'Contact';

    const contactData: ZohoContactRequest = {
      contact_name: carrier.name,
      company_name: carrier.name,
      contact_type: "vendor",
      contact_persons: [{
        first_name: firstName || 'Carrier',
        last_name: lastName,
        email: carrier.contactEmail,
        phone: carrier.contactPhone,
        is_primary_contact: true,
      }],
      billing_address: {
        attention: carrier.contactName || carrier.name,
        address: carrier.streetAddress || '',
        state_code: carrier.province || '',
        city: carrier.city || '',
        state: carrier.province || '',
        zip: carrier.postalCode || '',
        country: carrier.country || 'Canada',
        phone: carrier.contactPhone,
      }
    };

    const response = await this.updateContact(vendorId, contactData);
    return {
      vendorId: response.contact.contact_id,
      billingAddressId: response.contact.billing_address?.address_id,
    };
  }

  /**
   * Update a Zoho Books contact from user data
   */
  async updateContactFromUser(
    contactId: string,
    user: {
      firstName: string;
      lastName: string;
      email: string;
      company: string;
      phone?: string | null;
      billingAddress?: any;
    }
  ): Promise<{ contactId: string; billingAddressId?: string }> {
    const contactData = this.userToZohoContact(user);
    try {
      const response = await this.updateContact(contactId, contactData);
      return {
        contactId: response.contact.contact_id,
        billingAddressId: response.contact.billing_address?.address_id,
      };
    } catch (error) {
      const invalidOrMissingContact =
        error instanceof Error &&
        (
          error.message.includes('Invalid URL Passed') ||
          error.message.toLowerCase().includes('does not exist') ||
          error.message.toLowerCase().includes('contact not found')
        );

      if (!invalidOrMissingContact) {
        throw error;
      }

      // Recover from stale/invalid stored contact IDs by resolving or creating a valid customer contact.
      return this.createContactFromUser(user);
    }
  }

  private async findCustomerByName(name: string): Promise<{ contact_id: string; contact_name: string } | null> {
    const encoded = encodeURIComponent(name.trim());
    const response = await this.makeRequest<ZohoContactListResponse>(
      `/contacts?contact_type=customer&contact_name_contains=${encoded}`
    );

    const contacts = response.contacts || [];
    const normalized = name.trim().toLowerCase();
    const exactMatch = contacts.find(
      (contact) =>
        String(contact.contact_name || '').trim().toLowerCase() === normalized
    );

    if (exactMatch) {
      return {
        contact_id: exactMatch.contact_id,
        contact_name: exactMatch.contact_name,
      };
    }

    const firstCustomer = contacts.find((contact) => {
      const type = String(contact.contact_type || '').toLowerCase();
      return type === 'customer' || type === '';
    });

    if (!firstCustomer) return null;

    return {
      contact_id: firstCustomer.contact_id,
      contact_name: firstCustomer.contact_name,
    };
  }

  /**
   * Get contact details by ID
   */
  async getContact(contactId: string): Promise<ZohoContactResponse> {
    try {
      const response = await this.makeRequest<ZohoContactResponse>(`/contacts/${contactId}`);
      return response;
    } catch (error) {
      console.error('Failed to get Zoho Books contact:', error);
      throw error;
    }
  }

  /**
   * Reactivate an inactive Zoho Books customer/vendor contact.
   * POST /contacts/{contact_id}/active
   */
  async markContactAsActive(contactId: string): Promise<void> {
    try {
      await this.makeRequest(`/contacts/${contactId}/active`, 'POST', {});
      console.log('Marked Zoho Books contact as active:', contactId);
    } catch (error) {
      // Already active is fine; only fail loudly for real errors.
      const message = error instanceof Error ? error.message : String(error);
      if (
        message.toLowerCase().includes('already active') ||
        message.toLowerCase().includes('is active')
      ) {
        return;
      }
      console.error('Failed to mark Zoho Books contact as active:', error);
      throw error;
    }
  }

  /**
   * Create an invoice in Zoho Books
   */
  async createInvoice(invoiceData: ZohoInvoiceRequest): Promise<ZohoInvoiceResponse> {
    try {
      console.log('Creating Zoho Books invoice for customer:', invoiceData.customer_id);
      const response = await this.makeRequest<ZohoInvoiceResponse>(
        '/invoices',
        'POST',
        invoiceData
      );
      
      console.log('Successfully created Zoho Books invoice:', response.invoice.invoice_id);
      return response;
    } catch (error) {
      console.error('Failed to create Zoho Books invoice:', error);
      throw error;
    }
  }

  async updateInvoice(invoiceId: string, invoiceData: ZohoInvoiceRequest): Promise<ZohoInvoiceResponse> {
    try {
      console.log('Updating Zoho Books invoice:', invoiceId);
      const response = await this.makeRequest<ZohoInvoiceResponse>(
        `/invoices/${invoiceId}`,
        'PUT',
        invoiceData
      );
      console.log('Successfully updated Zoho Books invoice:', invoiceId);
      return response;
    } catch (error) {
      console.error('Failed to update Zoho Books invoice:', error);
      throw error;
    }
  }

  async createItem(itemData: ZohoItemRequest): Promise<ZohoItemResponse> {
    try {
      console.log('Creating Zoho Books item:', itemData.name);
      const response = await this.makeRequest<ZohoItemResponse>(
        '/items',
        'POST',
        itemData
      );
      console.log('Successfully created Zoho Books item:', response.item.item_id);
      return response;
    } catch (error) {
      console.error('Failed to create Zoho Books item:', error);
      throw error;
    }
  }

  async createItemFromVehicle(params: {
    vehicle: {
      make?: string | null;
      model?: string | null;
      year?: number | string | null;
      vin?: string | null;
    };
    salesRate: number;
    purchaseRate?: number;
    description?: string;
  }): Promise<{ itemId: string; itemName: string }> {
    const itemSalesAccountId = process.env.ZOHO_ITEM_SALES_ACCOUNT_ID;
    const itemPurchaseAccountId = process.env.ZOHO_ITEM_PURCHASE_ACCOUNT_ID;
    const makeFieldId = process.env.ZOHO_ITEM_CF_MAKE_ID;
    const modelFieldId = process.env.ZOHO_ITEM_CF_MODEL_ID;
    const yearFieldId = process.env.ZOHO_ITEM_CF_YEAR_ID;
    const vinFieldId = process.env.ZOHO_ITEM_CF_VIN_ID;

    if (!itemSalesAccountId || !itemPurchaseAccountId) {
      throw new Error('Missing required Zoho item account configuration: ZOHO_ITEM_SALES_ACCOUNT_ID and/or ZOHO_ITEM_PURCHASE_ACCOUNT_ID');
    }

    if (!makeFieldId || !modelFieldId || !yearFieldId || !vinFieldId) {
      throw new Error('Missing required Zoho item custom field IDs: ZOHO_ITEM_CF_MAKE_ID, ZOHO_ITEM_CF_MODEL_ID, ZOHO_ITEM_CF_YEAR_ID, ZOHO_ITEM_CF_VIN_ID');
    }

    const make = String(params.vehicle.make || '').trim().toUpperCase() || 'UNKNOWN';
    const model = String(params.vehicle.model || '').trim() || 'UNKNOWN';
    const year = params.vehicle.year ? String(params.vehicle.year).trim() : '';
    const vin = String(params.vehicle.vin || '').trim().toUpperCase() || 'UNKNOWNVIN';
    const uniqueSuffix = Date.now().toString();
    const name = `${year || 'YEARLESS'} ${make} ${model} - ${vin} - ${uniqueSuffix}`.trim();

    const customFields: ZohoCustomField[] = [
      { customfield_id: makeFieldId, value: make },
      { customfield_id: modelFieldId, value: model },
      { customfield_id: yearFieldId, value: year || 'N/A' },
      { customfield_id: vinFieldId, value: vin },
    ];

    const itemData: ZohoItemRequest = {
      name,
      item_type: "sales_and_purchases",
      rate: Number(params.salesRate || 0),
      purchase_rate: Number(params.purchaseRate ?? 0),
      account_id: itemSalesAccountId,
      purchase_account_id: itemPurchaseAccountId,
      description: params.description || `Vehicle item for ${year || 'N/A'} ${make} ${model} (VIN: ${vin})`,
      custom_fields: customFields,
    };

    const response = await this.createItem(itemData);
    return {
      itemId: response.item.item_id,
      itemName: response.item.name,
    };
  }

  /**
   * Convert our invoice data to Zoho invoice format
   */
  private invoiceToZohoInvoice(invoice: {
    userId: number;
    invoiceNumber: string;
    referenceNumber?: string;
    issueDate: Date;
    subtotal: number;
    taxAmount: number;
    totalAmount: number;
    notes?: string;
    terms?: string;
    lineItems: Array<{
      description: string;
      details?: string;
      quantity: number;
      unitPrice: number;
      totalPrice: number;
      itemId?: string;
      /** Existing Zoho Books row id — include on PUT so line updates in place */
      zohoLineItemId?: string;
    }>;
    customFields?: ZohoCustomField[];
  }, user: {
    zohoContactId?: string;
    zohoBillingAddressId?: string;
  }, zohoTaxId?: string): ZohoInvoiceRequest {
    if (!user.zohoContactId) {
      throw new Error('User does not have a Zoho contact ID');
    }

    const zohoLineItems: ZohoInvoiceLineItem[] = invoice.lineItems.map(item => ({
      ...(item.zohoLineItemId ? { line_item_id: item.zohoLineItemId } : {}),
      description: item.description + (item.details ? ` - ${item.details}` : ''),
      rate: Number(item.unitPrice),
      quantity: item.quantity,
      unit: " ",
      tax_id: zohoTaxId || "30379000000251047", // Use dynamic tax ID or fallback to active GST
      ...(item.itemId ? { item_id: item.itemId } : {})
    }));

    const zohoInvoice: ZohoInvoiceRequest = {
      customer_id: user.zohoContactId,
      invoice_number: invoice.invoiceNumber,
      ...(invoice.referenceNumber ? { reference_number: invoice.referenceNumber } : {}),
      date: invoice.issueDate.toISOString().split('T')[0], // YYYY-MM-DD format
      is_discount_before_tax: true,
      discount_type: "item_level",
      is_inclusive_tax: false,
      exchange_rate: 1,
      line_items: zohoLineItems,
      notes: invoice.notes || "Looking forward for your business.",
      terms: invoice.terms || "Terms & Conditions apply",
      ...(invoice.customFields && invoice.customFields.length > 0 ? { custom_fields: invoice.customFields } : {})
    };

    // Add billing address if available
    if (user.zohoBillingAddressId) {
      zohoInvoice.billing_address_id = user.zohoBillingAddressId;
    }

    return zohoInvoice;
  }

  /**
   * Create a Zoho Books invoice from our invoice data
   */
  async createInvoiceFromInvoice(invoice: {
    invoiceNumber: string;
    referenceNumber?: string;
    userId: number;
    issueDate: Date;
    subtotal: number;
    taxAmount: number;
    totalAmount: number;
    notes?: string;
    terms?: string;
    lineItems: Array<{
      description: string;
      details?: string;
      quantity: number;
      unitPrice: number;
      totalPrice: number;
      itemId?: string;
      zohoLineItemId?: string;
    }>;
    customFields?: ZohoCustomField[];
  }, user: {
    zohoContactId?: string;
    zohoBillingAddressId?: string;
  }, zohoTaxId?: string): Promise<{ invoiceId: string }> {
    const zohoInvoiceData = this.invoiceToZohoInvoice(invoice, user, zohoTaxId);
    const response = await this.createInvoice(zohoInvoiceData);
    
    return {
      invoiceId: response.invoice.invoice_id,
    };
  }

  async updateInvoiceFromInvoice(
    zohoInvoiceId: string,
    invoice: {
      invoiceNumber: string;
      referenceNumber?: string;
      userId: number;
      issueDate: Date;
      subtotal: number;
      taxAmount: number;
      totalAmount: number;
      notes?: string;
      terms?: string;
      lineItems: Array<{
        description: string;
        details?: string;
        quantity: number;
        unitPrice: number;
        totalPrice: number;
        itemId?: string;
        zohoLineItemId?: string;
      }>;
      customFields?: ZohoCustomField[];
    },
    user: {
      zohoContactId?: string;
      zohoBillingAddressId?: string;
    },
    zohoTaxId?: string
  ): Promise<{ invoiceId: string }> {
    const zohoInvoiceData = this.invoiceToZohoInvoice(invoice, user, zohoTaxId);
    const response = await this.updateInvoice(zohoInvoiceId, zohoInvoiceData);
    return {
      invoiceId: response.invoice.invoice_id,
    };
  }

  /**
   * Find a Zoho Books invoice that matches BOTH our invoice number and order id (reference_number).
   * Order: (1) validate stored zoho id if provided, (2) combined contains query, (3) search by reference, (4) search by invoice number.
   */
  async findInvoiceByNumberAndReference(
    invoiceNumber: string,
    referenceNumber: string,
    knownZohoInvoiceId?: string | null
  ): Promise<{ invoiceId: string; invoiceNumber: string; referenceNumber?: string } | null> {
    const invTrim = invoiceNumber.trim();
    const refTrim = referenceNumber.trim();

    const exactRow = (
      row: { invoice_id: string; invoice_number: string; reference_number?: string }
    ): { invoiceId: string; invoiceNumber: string; referenceNumber?: string } | null => {
      const numOk = String(row.invoice_number || '').trim() === invTrim;
      const refOk = String(row.reference_number || '').trim() === refTrim;
      if (!numOk || !refOk) return null;
      return {
        invoiceId: row.invoice_id,
        invoiceNumber: row.invoice_number,
        referenceNumber: row.reference_number,
      };
    };

    // 1) Stored Zoho ID: confirm it still matches our invoice # + order reference
    if (knownZohoInvoiceId?.trim()) {
      try {
        const detail = await this.getInvoice(knownZohoInvoiceId.trim());
        const row = detail.invoice;
        const matched = exactRow({
          invoice_id: row.invoice_id,
          invoice_number: row.invoice_number,
          reference_number: row.reference_number,
        });
        if (matched) return matched;
      } catch {
        // stale / wrong org — fall through to search
      }
    }

    // 2) Both fields (contains) — Zoho may return a small set; require exact match on both
    const encodedInvoice = encodeURIComponent(invTrim);
    const encodedReference = encodeURIComponent(refTrim);
    const combined = await this.makeRequest<ZohoInvoiceListResponse>(
      `/invoices?invoice_number_contains=${encodedInvoice}&reference_number_contains=${encodedReference}`
    );
    for (const row of combined.invoices || []) {
      const m = exactRow(row);
      if (m) return m;
    }

    // 3) Search by order id (reference) — paginate; exact match on invoice_number + reference_number
    for (let page = 1; page <= 10; page++) {
      const byRef = await this.makeRequest<ZohoInvoiceListResponse>(
        `/invoices?reference_number_contains=${encodedReference}&page=${page}&per_page=200`
      );
      for (const row of byRef.invoices || []) {
        const m = exactRow(row);
        if (m) return m;
      }
      const more = byRef.page_context?.has_more_page === true;
      const count = (byRef.invoices || []).length;
      if (!more || count < 1) break;
    }

    // 4) Search by invoice number contains — same exact filter
    for (let page = 1; page <= 10; page++) {
      const byNum = await this.makeRequest<ZohoInvoiceListResponse>(
        `/invoices?invoice_number_contains=${encodedInvoice}&page=${page}&per_page=200`
      );
      for (const row of byNum.invoices || []) {
        const m = exactRow(row);
        if (m) return m;
      }
      const more = byNum.page_context?.has_more_page === true;
      const count = (byNum.invoices || []).length;
      if (!more || count < 1) break;
    }

    return null;
  }

  /**
   * Get invoice details by ID
   */
  async getInvoice(invoiceId: string): Promise<ZohoInvoiceResponse> {
    try {
      const response = await this.makeRequest<ZohoInvoiceResponse>(`/invoices/${invoiceId}`);
      return response;
    } catch (error) {
      console.error('Failed to get Zoho Books invoice:', error);
      throw error;
    }
  }

  async markInvoiceAsSent(invoiceId: string): Promise<void> {
    try {
      await this.makeRequest(`/invoices/${invoiceId}/status/sent`, 'POST', {});
    } catch (error) {
      console.error('Failed to mark Zoho Books invoice as sent:', error);
      throw error;
    }
  }

  /**
   * Record a customer payment against a Zoho invoice so its status becomes paid.
   * Uses remaining Zoho balance. No-ops if the invoice is already paid.
   */
  async markInvoicePaid(params: {
    zohoInvoiceId: string;
    paymentMode?: string;
    paymentDate?: string;
    referenceNumber?: string;
    description?: string;
  }): Promise<{ alreadyPaid: boolean; paymentId?: string; zohoInvoiceId: string; amountApplied: number }> {
    const invoiceRes = await this.getInvoice(params.zohoInvoiceId);
    const invoice = invoiceRes.invoice;
    const status = String(invoice.status || '').toLowerCase();

    if (status === 'void' || status === 'voided') {
      throw new Error('Cannot record payment on a voided Zoho invoice');
    }

    const balance = Number(invoice.balance ?? invoice.total ?? 0);
    if (status === 'paid' || balance <= 0) {
      return {
        alreadyPaid: true,
        zohoInvoiceId: params.zohoInvoiceId,
        amountApplied: 0,
      };
    }

    if (status === 'draft') {
      try {
        await this.markInvoiceAsSent(params.zohoInvoiceId);
      } catch (sentError) {
        console.warn('Could not mark Zoho invoice as sent before payment:', sentError);
      }
    }

    if (!invoice.customer_id) {
      throw new Error('Zoho invoice is missing customer_id');
    }

    const paymentBody: ZohoCustomerPaymentRequest = {
      customer_id: invoice.customer_id,
      payment_mode: params.paymentMode || 'banktransfer',
      amount: balance,
      date: params.paymentDate || new Date().toISOString().split('T')[0],
      reference_number: params.referenceNumber,
      description: params.description || 'Payment recorded from Central Fleet',
      invoices: [
        {
          invoice_id: params.zohoInvoiceId,
          amount_applied: balance,
        },
      ],
    };

    const accountId = process.env.ZOHO_PAYMENT_ACCOUNT_ID;
    if (accountId) {
      paymentBody.account_id = accountId;
    }

    const response = await this.makeRequest<ZohoCustomerPaymentResponse>(
      '/customerpayments',
      'POST',
      paymentBody
    );

    return {
      alreadyPaid: false,
      paymentId: response.payment?.payment_id,
      zohoInvoiceId: params.zohoInvoiceId,
      amountApplied: balance,
    };
  }

  async updateInvoiceDatesOnly(
    invoiceId: string,
    issueDate: Date,
    dueDate: Date
  ): Promise<void> {
    try {
      await this.makeRequest(`/invoices/${invoiceId}`, 'PUT', {
        date: issueDate.toISOString().split('T')[0],
        due_date: dueDate.toISOString().split('T')[0]
      });
    } catch (error) {
      console.error('Failed to update Zoho Books invoice dates:', error);
      throw error;
    }
  }

  async createPurchaseOrder(data: ZohoPurchaseOrderRequest): Promise<ZohoPurchaseOrderResponse> {
    return this.makeRequest<ZohoPurchaseOrderResponse>('/purchaseorders', 'POST', data);
  }

  async updatePurchaseOrder(purchaseOrderId: string, data: ZohoPurchaseOrderRequest): Promise<ZohoPurchaseOrderResponse> {
    return this.makeRequest<ZohoPurchaseOrderResponse>(`/purchaseorders/${purchaseOrderId}`, 'PUT', data);
  }

  async getPurchaseOrder(purchaseOrderId: string): Promise<ZohoPurchaseOrderDetailResponse> {
    return this.makeRequest<ZohoPurchaseOrderDetailResponse>(`/purchaseorders/${purchaseOrderId}`, 'GET');
  }

  async createBill(data: ZohoBillRequest): Promise<ZohoBillResponse> {
    return this.makeRequest<ZohoBillResponse>('/bills', 'POST', data);
  }

  async createVendorBillForQuote(params: {
    vendorId: string;
    quoteNumber: string;
    issueDate?: Date;
    amount: number;
    taxId?: string;
    note?: string;
    createPOFirst?: boolean;
  }): Promise<{ billId: string; billNumber: string; purchaseOrderId?: string; purchaseOrderNumber?: string }> {
    const date = (params.issueDate || new Date()).toISOString().split('T')[0];
    const defaultItemId = process.env.ZOHO_BILL_ITEM_ID;
    const defaultAccountId = process.env.ZOHO_BILL_ACCOUNT_ID;

    const lineItem: ZohoVendorLineItem = {
      description: `Carrier charge for accepted quote ${params.quoteNumber}`,
      rate: Number(params.amount || 0),
      quantity: 1,
      tax_id: params.taxId,
      ...(defaultItemId ? { item_id: defaultItemId } : {}),
      ...(defaultAccountId ? { account_id: defaultAccountId } : {}),
    };

    let poId: string | undefined;
    let poNumber: string | undefined;
    const shouldCreatePO = params.createPOFirst === true;

    if (shouldCreatePO) {
      try {
        const poRes = await this.createPurchaseOrder({
          vendor_id: params.vendorId,
          purchaseorder_number: `PO-${params.quoteNumber}`,
          date,
          line_items: [lineItem],
          notes: params.note || `Auto PO generated for quote ${params.quoteNumber}`,
        });
        poId = poRes.purchaseorder.purchaseorder_id;
        poNumber = poRes.purchaseorder.purchaseorder_number;
      } catch (error) {
        // Continue with bill creation even if PO fails
        console.warn('[ZOHO] PO creation failed, continuing with bill creation:', error);
      }
    }

    const billRes = await this.createBill({
      vendor_id: params.vendorId,
      bill_number: `BILL-${params.quoteNumber}`,
      reference_number: poNumber || params.quoteNumber,
      date,
      line_items: [lineItem],
      notes: params.note || `Auto bill generated for accepted quote ${params.quoteNumber}`,
    });

    return {
      billId: billRes.bill.bill_id,
      billNumber: billRes.bill.bill_number,
      purchaseOrderId: poId,
      purchaseOrderNumber: poNumber,
    };
  }

  /**
   * Test the connection to Zoho Books API
   */
  async testConnection(): Promise<boolean> {
    try {
      await this.makeRequest('/contacts', 'GET');
      return true;
    } catch (error) {
      console.error('Zoho Books connection test failed:', error);
      return false;
    }
  }
}

// Export a singleton instance
export const zohoBooksService = new ZohoBooksService();