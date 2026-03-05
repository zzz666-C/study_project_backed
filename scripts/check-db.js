
const supabase = require('../src/config/supabaseClient');

async function checkConnection() {
  console.log('Checking Supabase connection...');
  try {
    const { data, error } = await supabase.from('products').select('count', { count: 'exact', head: true });
    
    if (error && error.code !== 'PGRST116') { // PGRST116 is "The result contains 0 rows" which is fine for empty table
       // If table doesn't exist, it might throw a specific error, but usually connection error is different
       if (error.code === '42P01') {
         console.log('✅ Connection successful! (Note: "products" table does not exist yet)');
       } else {
         throw error;
       }
    } else {
       console.log('✅ Connection successful! Supabase is reachable.');
    }
  } catch (err) {
    console.error('❌ Connection failed:', err.message);
  }
}

checkConnection();
