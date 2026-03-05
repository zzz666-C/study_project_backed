// 认证控制器
const { createClient } = require('@supabase/supabase-js');
const globalSupabase = require('../config/supabaseClient'); // 保留全局 client 用于注册/登录

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_KEY;

// 用户注册
exports.register = async (req, res) => {
  const { email, password } = req.body;
  console.log('Registering user:', email); 

  try {
    const { data, error } = await globalSupabase.auth.signUp({
      email,
      password,
    });

    if (error) {
        console.error('Supabase SignUp Error:', error);
        throw error;
    }

    res.status(201).json({ message: 'User registered successfully', user: data.user });
  } catch (error) {
    console.error('Registration Controller Error:', error);
    res.status(400).json({ error: error.message });
  }
};

exports.login = async (req, res) => {
  const { email, password } = req.body;
  console.log('Login attempt for:', email);

  try {
    const { data, error } = await globalSupabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
        console.error('Supabase Login Error:', error);
        throw error;
    }

    res.status(200).json({ message: 'Login successful', session: data.session });
  } catch (error) {
    console.error('Login Controller Error:', error);
    res.status(400).json({ error: error.message });
  }
};

// 获取个人资料
exports.getProfile = async (req, res) => {
  const token = req.headers.authorization?.split(' ')[1]; // Bearer <token>
  if (!token) return res.status(401).json({ error: 'Missing token' });

  try {
    const { data: { user }, error } = await globalSupabase.auth.getUser(token);
    if (error) throw error;
    
    res.status(200).json({ user });
  } catch (error) {
    res.status(401).json({ error: error.message });
  }
};

// 更新个人资料 (修改密码)
exports.updateProfile = async (req, res) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'Missing token' });
  
  const { password } = req.body;

  try {
    // 1. 创建 Authenticated Client (使用用户的 Access Token)
    // 这样可以直接代表用户调用 auth.updateUser，无需 service_role key
    const authenticatedSupabase = createClient(supabaseUrl, supabaseKey, {
        global: {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
    });

    // 2. 直接调用 updateUser 更新密码
    // 注意：supabase.auth.updateUser 在服务端使用时，如果 client 带有用户 token，
    // 它会更新该 token 对应用户的属性。
    const { data, error } = await authenticatedSupabase.auth.updateUser({
        password: password
    });
    
    if (error) throw error;

    res.status(200).json({ message: 'Password updated successfully', user: data.user });
  } catch (error) {
    console.error('Update password error:', error);
    res.status(400).json({ error: error.message });
  }
};
