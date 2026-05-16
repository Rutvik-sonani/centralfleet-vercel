import { prisma } from '@/lib/prisma';
import bcrypt from 'bcryptjs';
import { cookies } from 'next/headers';
import { jwtVerify, SignJWT } from 'jose';
import { zohoBooksService } from '@/lib/services/zoho-books-service';
import {
  getOrganizationInfo,
  provisionSignupOrganizationMembership,
} from '@/lib/organization';
import { OrganizationRole } from '@prisma/client';

// Environment validation - use the JWT_SECRET from .env
const JWT_SECRET = process.env.JWT_SECRET || "q8Yh*2L$kPz!9xT@7rW#dM3^bJ6fH&uSgA";
if (!JWT_SECRET) {
  throw new Error('JWT_SECRET environment variable is required for authentication');
}

const COOKIE_DOMAIN = process.env.COOKIE_DOMAIN || undefined;
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  company: string;
  role: 'CUSTOMER' | 'ADMIN';
  organizationRole: OrganizationRole;
  organizationId: string;
  organizationName: string;
  password_hash: string;
  created_at: Date;
  updated_at: Date;
}

export async function getAuth() {
  const cookieStore = await cookies();
  const token = cookieStore.get('auth-token')?.value;

  if (!token) {
    return { user: null };
  }

  try {
    // Convert JWT_SECRET to Uint8Array for jose
    const secret = new TextEncoder().encode(JWT_SECRET);
    
    // Verify the JWT token
    const { payload } = await jwtVerify(token, secret);
    const userId = parseInt(payload.userId as string, 10);

    let user = null;
    if (!isNaN(userId)) {
      user = await prisma.user.findUnique({
        where: { id: userId },
      });
    }

    if (!user) {
      return { user: null };
    }

    // Check if user's portal access has been revoked during their session
    if (user.portalStatus === 'INACTIVE') {
      console.log(`Session invalidated for ${user.email}: Portal access has been revoked`);
      return { user: null };
    }

    // Check if user's account has been suspended during their session
    if (user.status === 'SUSPENDED') {
      console.log(`Session invalidated for ${user.email}: Account has been suspended`);
      return { user: null };
    }

    // Membership-level access control: if this user participates in organizations,
    // they must have at least one ACTIVE membership to keep a valid session.
    const membershipCounts = await (prisma as any).organizationMembership.groupBy({
      by: ['portalStatus'],
      where: { userId: user.id },
      _count: { _all: true }
    })
    const totalMemberships = membershipCounts.reduce((sum: number, row: any) => sum + row._count._all, 0)
    const activeMemberships = membershipCounts.find((row: any) => row.portalStatus === 'ACTIVE')?._count?._all || 0
    if (totalMemberships > 0 && activeMemberships === 0) {
      console.log(`Session invalidated for ${user.email}: No active organization memberships`);
      return { user: null };
    }

    // Get organization information
    const organizationInfo = await getOrganizationInfo(user.id);
    const organizationId =
      organizationInfo?.organizationId != null
        ? String(organizationInfo.organizationId)
        : '0';
    const organizationName =
      organizationInfo?.organizationName || user.company || `${user.firstName}'s Organization`;
    const organizationRole =
      organizationInfo?.organizationRole ?? OrganizationRole.OWNER;

    return {
      user: {
        ...user,
        id: user.id.toString(),
        organizationId,
        organizationName,
        organizationRole,
        password_hash: user.passwordHash || '',
        created_at: user.createdAt,
        updated_at: user.updatedAt,
      },
    };
  } catch (error) {
    console.error('Authentication error:', error);
    return { user: null };
  }
}

export async function createUser(userData: {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  company: string;
  role?: 'CUSTOMER' | 'ADMIN';
}): Promise<User | null> {
  const { email, password, firstName, lastName, company, role = 'CUSTOMER' } = userData;

  const hashedPassword = await bcrypt.hash(password, 10);

  try {
    const user = await prisma.user.create({
      data: {
        email,
        passwordHash: hashedPassword,
        firstName,
        lastName,
        company,
        role: role === 'ADMIN' ? 'ADMIN' : 'CUSTOMER',
      },
    });

    // Create Zoho Books contact for customer users
    if (role !== 'ADMIN') {
      try {
        console.log('Creating Zoho Books contact for new user:', email);
        const zohoResult = await zohoBooksService.createContactFromUser({
          firstName,
          lastName,
          email,
          company,
          phone: null,
          billingAddress: null,
        });

        // Update user with Zoho contact ID
        await prisma.user.update({
          where: { id: user.id },
          data: {
            zohoContactId: zohoResult.contactId,
            zohoBillingAddressId: zohoResult.billingAddressId,
          },
        });

        console.log('Successfully created Zoho Books contact:', zohoResult.contactId);
      } catch (zohoError) {
        console.error('Failed to create Zoho Books contact (continuing with user creation):', zohoError);
        // Continue with user creation even if Zoho fails
      }

      const provisioned = await provisionSignupOrganizationMembership(user.id, company);
      if (!provisioned) {
        console.error('Failed to provision organization for user', user.id);
      }
    }

    const organizationInfo = await getOrganizationInfo(user.id);

    return {
      ...user,
      id: user.id.toString(),
      password_hash: user.passwordHash || '',
      organizationId:
        organizationInfo?.organizationId != null
          ? String(organizationInfo.organizationId)
          : '0',
      organizationName:
        organizationInfo?.organizationName ?? company,
      organizationRole:
        organizationInfo?.organizationRole ?? OrganizationRole.OWNER,
      created_at: user.createdAt,
      updated_at: user.updatedAt,
    };
  } catch (error) {
    console.error('Error creating user:', error);
    return null;
  }
}

export async function createUserWithoutPassword(userData: {
  email: string;
  firstName: string;
  lastName: string;
  company: string;
  role?: 'CUSTOMER' | 'ADMIN';
}): Promise<User | null> {
  const { email, firstName, lastName, company, role = 'CUSTOMER' } = userData;

  try {
    const user = await prisma.user.create({
      data: {
        email,
        firstName,
        lastName,
        company,
        role: role === 'ADMIN' ? 'ADMIN' : 'CUSTOMER',
        isEmailVerified: false,
      },
    });

    console.log('User created successfully without Zoho integration:', user.id);

    if (role !== 'ADMIN') {
      const provisioned = await provisionSignupOrganizationMembership(user.id, company);
      if (!provisioned) {
        console.error('Failed to provision organization for user', user.id);
      }
    }

    const organizationInfo = await getOrganizationInfo(user.id);

    return {
      ...user,
      id: user.id.toString(),
      password_hash: user.passwordHash || '',
      organizationId:
        organizationInfo?.organizationId != null
          ? String(organizationInfo.organizationId)
          : '0',
      organizationName: organizationInfo?.organizationName ?? company,
      organizationRole:
        organizationInfo?.organizationRole ?? OrganizationRole.OWNER,
      created_at: user.createdAt,
      updated_at: user.updatedAt,
    };
  } catch (error) {
    console.error('Error creating user without password:', error);
    return null;
  }
}

export async function authenticateUser(email: string, password: string): Promise<User | null> {
  try {
    const user = await prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      return null;
    }

    const isValid = await bcrypt.compare(password, user.passwordHash || '');

    if (!isValid) {
      return null;
    }

    // Check if user's portal access has been revoked
    if (user.portalStatus === 'INACTIVE') {
      console.log(`Login blocked for ${email}: Portal access has been revoked`);
      return null;
    }

    // Check if user's account is suspended
    if (user.status === 'SUSPENDED') {
      console.log(`Login blocked for ${email}: Account has been suspended`);
      return null;
    }

    const membershipCounts = await (prisma as any).organizationMembership.groupBy({
      by: ['portalStatus'],
      where: { userId: user.id },
      _count: { _all: true }
    })
    const totalMemberships = membershipCounts.reduce((sum: number, row: any) => sum + row._count._all, 0)
    const activeMemberships = membershipCounts.find((row: any) => row.portalStatus === 'ACTIVE')?._count?._all || 0
    if (totalMemberships > 0 && activeMemberships === 0) {
      console.log(`Login blocked for ${email}: No active organization memberships`);
      return null;
    }

    const organizationInfo = await getOrganizationInfo(user.id);
    const organizationId =
      organizationInfo?.organizationId != null
        ? String(organizationInfo.organizationId)
        : '0';
    const organizationName =
      organizationInfo?.organizationName || user.company || `${user.firstName}'s Organization`;
    const organizationRole =
      organizationInfo?.organizationRole ?? OrganizationRole.OWNER;

    return {
      ...user,
      id: user.id.toString(),
      organizationId,
      organizationName,
      organizationRole,
      password_hash: user.passwordHash || '',
      created_at: user.createdAt,
      updated_at: user.updatedAt,
    };
  } catch (error) {
    console.error('Error authenticating user:', error);
    return null;
  }
}

export async function getUserByEmail(email: string): Promise<User | null> {
  try {
    const user = await prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      return null;
    }

    // Get organization information
    const organizationInfo = await getOrganizationInfo(user.id);
    const organizationId =
      organizationInfo?.organizationId != null
        ? String(organizationInfo.organizationId)
        : '0';
    const organizationName =
      organizationInfo?.organizationName || user.company || `${user.firstName}'s Organization`;
    const organizationRole =
      organizationInfo?.organizationRole ?? OrganizationRole.OWNER;

    return {
      ...user,
      id: user.id.toString(),
      organizationId,
      organizationName,
      organizationRole,
      password_hash: user.passwordHash || '',
      created_at: user.createdAt,
      updated_at: user.updatedAt,
    };
  } catch (error) {
    console.error('Error getting user by email:', error);
    return null;
  }
}

/**
 * Create a JWT token with organization information
 */
export async function createAuthToken(user: { 
  id: number; 
  email: string; 
  role: string;
  organizationRole: OrganizationRole;
  organizationId?: number;
  organizationName?: string;
}): Promise<string> {
  const secret = new TextEncoder().encode(JWT_SECRET);
  
  // Get organization info if not provided
  let orgId = user.organizationId;
  let orgName = user.organizationName;
  
  if (
    orgId === undefined ||
    orgId === null ||
    Number.isNaN(Number(orgId)) ||
    Number(orgId) === 0 ||
    !orgName
  ) {
    const orgInfo = await getOrganizationInfo(user.id);
    orgId = orgInfo?.organizationId ?? 0;
    orgName = orgInfo?.organizationName || 'Personal';
  }

  const orgIdStr =
    orgId !== undefined && orgId !== null && !Number.isNaN(Number(orgId)) && Number(orgId) !== 0
      ? String(orgId)
      : '0';
  
  const payload = {
    userId: user.id.toString(),
    email: user.email,
    role: user.role,
    organizationRole: user.organizationRole,
    organizationId: orgIdStr,
    organizationName: orgName || 'Personal'
  };

  return await new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(secret);
}

/**
 * Set authentication cookie with organization-enhanced JWT
 */
export async function setAuthCookie(user: { 
  id: number; 
  email: string; 
  role: string;
  organizationRole: OrganizationRole;
  organizationId?: number;
  organizationName?: string;
}) {
  const token = await createAuthToken(user);
  const cookieStore = await cookies();
  
  cookieStore.set('auth-token', token, {
    httpOnly: true,
    secure: false,
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60, // 7 days
    domain: COOKIE_DOMAIN,
    path: '/'
  });
}
