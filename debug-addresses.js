const pool = require('./lib/db');

async function checkAddresses() {
  try {
    console.log('Checking users table...');
    const users = await pool.query('SELECT id, email, first_name, last_name FROM users LIMIT 5');
    console.log('Users:', users.rows);
    
    console.log('\nChecking addresses table...');
    const addresses = await pool.query('SELECT id, user_id, name, address, is_main FROM addresses');
    console.log('Addresses:', addresses.rows);
    
    console.log('\nChecking addresses for user fahim@gmail.com...');
    const userAddresses = await pool.query(`
      SELECT a.id, a.user_id, a.name, a.address, a.is_main 
      FROM addresses a 
      JOIN users u ON a.user_id = u.id 
      WHERE u.email = $1
    `, ['fahim@gmail.com']);
    console.log('User addresses:', userAddresses.rows);
    
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await pool.end();
  }
}

checkAddresses();