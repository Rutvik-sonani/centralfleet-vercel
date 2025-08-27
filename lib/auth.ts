import { prisma } from '@/lib/prisma';
import bcrypt from 'bcryptjs';
import { cookies } from 'next/headers';
import { jwtVerify } from 'jose';
import { zohoBooksService } from '@/lib/services/zoho-books-service';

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

    return {
      user: {
        ...user,
        id: user.id.toString(),
        password_hash: user.passwordHash,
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
    }

    return {
      ...user,
      id: user.id.toString(),
      password_hash: user.passwordHash,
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

    return {
      ...user,
      id: user.id.toString(),
      password_hash: user.passwordHash || '',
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

    const isValid = await bcrypt.compare(password, user.passwordHash);

    if (!isValid) {
      return null;
    }

    return {
      ...user,
      id: user.id.toString(),
      password_hash: user.passwordHash,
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

    return {
      ...user,
      id: user.id.toString(),
      password_hash: user.passwordHash,
      created_at: user.createdAt,
      updated_at: user.updatedAt,
    };
  } catch (error) {
    console.error('Error getting user by email:', error);
    return null;
  }
}
