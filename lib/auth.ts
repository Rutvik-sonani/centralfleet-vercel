import bcrypt from 'bcryptjs'
import pool from './db'

export interface User {
  id: string
  email: string
  firstName: string
  lastName: string
  company: string
  role: 'customer' | 'admin'
  password_hash: string
  created_at: Date
  updated_at: Date
}

export async function createUser(userData: {
  email: string
  password: string
  firstName: string
  lastName: string
  company: string
  role?: 'customer' | 'admin'
}): Promise<User | null> {
  const { email, password, firstName, lastName, company, role = 'customer' } = userData
  
  const hashedPassword = await bcrypt.hash(password, 10)
  
  try {
    const result = await pool.query(
      `INSERT INTO users (email, password_hash, first_name, last_name, company, role)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, email, first_name as "firstName", last_name as "lastName", company, role, created_at, updated_at`,
      [email, hashedPassword, firstName, lastName, company, role]
    )
    
    return result.rows[0]
  } catch (error) {
    console.error('Error creating user:', error)
    return null
  }
}

export async function authenticateUser(email: string, password: string): Promise<User | null> {
  try {
    const result = await pool.query(
      `SELECT id, email, password_hash, first_name as "firstName", last_name as "lastName", company, role, created_at, updated_at
       FROM users WHERE email = $1`,
      [email]
    )
    
    if (result.rows.length === 0) {
      return null
    }
    
    const user = result.rows[0]
    const isValid = await bcrypt.compare(password, user.password_hash)
    
    if (!isValid) {
      return null
    }
    
    return user
  } catch (error) {
    console.error('Error authenticating user:', error)
    return null
  }
}

export async function getUserByEmail(email: string): Promise<User | null> {
  try {
    const result = await pool.query(
      `SELECT id, email, first_name as "firstName", last_name as "lastName", company, role, created_at, updated_at
       FROM users WHERE email = $1`,
      [email]
    )
    
    return result.rows[0] || null
  } catch (error) {
    console.error('Error getting user by email:', error)
    return null
  }
}