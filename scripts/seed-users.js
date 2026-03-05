
const supabase = require('../src/config/supabaseClient');

const testUsers = [
  { email: 'user1@test.com', password: 'password123' },
  { email: 'user2@test.com', password: 'password123' },
  { email: 'admin@test.com', password: 'adminpassword' }
];

async function seedUsers() {
  console.log('Starting user seeding process...');

  for (const user of testUsers) {
    try {
      console.log(`Creating user: ${user.email}...`);
      const { data, error } = await supabase.auth.signUp({
        email: user.email,
        password: user.password,
        options: {
            data: {
                role: 'test_user'
            }
        }
      });

      if (error) {
        console.error(`❌ Error creating ${user.email}:`, error.message);
      } else {
        console.log(`✅ Created ${user.email} (ID: ${data.user.id})`);
        
        // 如果 Supabase 设置为无需验证邮箱，则用户已激活。
        // 如果需要验证，这里仅仅是发送了邮件。
        // 在本地开发环境中，如果你有 Service Role Key，可以使用 admin.createUser 来自动确认邮箱。
        // 但这里使用的是标准 Client (anon key)，所以只能走 signUp 流程。
      }
    } catch (err) {
      console.error(`❌ Unexpected error for ${user.email}:`, err.message);
    }
  }

  console.log('🎉 User seeding process completed!');
}

seedUsers();
