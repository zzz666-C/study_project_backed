// 作品控制器
const { createClient } = require('@supabase/supabase-js');
const { v4: uuidv4 } = require('uuid');

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_KEY;

// 全局客户端（仅用于不需要 RLS 或公共查询的场景）
const globalSupabase = createClient(supabaseUrl, supabaseKey);

// 获取所有作品
exports.getAllArtworks = async (req, res) => {
  try {
    const { data, error } = await globalSupabase
      .from('artworks')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;
    res.status(200).json(data);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

// 获取单个作品
exports.getArtworkById = async (req, res) => {
  const { id } = req.params;
  try {
    const { data, error } = await globalSupabase
      .from('artworks')
      .select('*')
      .eq('id', id)
      .single();

    if (error) throw error;
    res.status(200).json(data);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

// 创建作品
exports.createArtwork = async (req, res) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'Missing token' });

  const { algo_type, params, image_base64 } = req.body;

  try {
    // 1. 获取当前用户（校验 Token）
    // 注意：这里我们使用全局 client 校验 token，但为了 insert，我们需要一个 authenticated client
    const { data: { user }, error: userError } = await globalSupabase.auth.getUser(token);
    
    // 处理 Auth 错误，特别是 JWT 过期
    if (userError) {
      const status = userError.status || 401;
      return res.status(status).json({ error: userError.message });
    }

    // 2. 创建一个基于当前用户 Token 的 Authenticated Client
    // 这样 RLS 策略 (auth.uid() = user_id) 才能生效
    const authenticatedSupabase = createClient(supabaseUrl, supabaseKey, {
      global: {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
    });

    let image_url = null;

    // 3. 如果有 base64 图片，上传到 Storage
    if (image_base64) {
      // 移除 base64 前缀
      const base64Data = image_base64.replace(/^data:image\/\w+;base64,/, "");
      const buffer = Buffer.from(base64Data, 'base64');
      
      const fileName = `${user.id}/${Date.now()}_${uuidv4()}.png`;

      // 使用 authenticated client 上传，以防 Storage 也有 RLS
      const { data: uploadData, error: uploadError } = await authenticatedSupabase.storage
        .from('artwork-images')
        .upload(fileName, buffer, {
          contentType: 'image/png',
          upsert: false
        });

      if (uploadError) throw uploadError;

      // 获取公开访问链接
      const { data: publicUrlData } = authenticatedSupabase.storage
        .from('artwork-images')
        .getPublicUrl(fileName);
      
      image_url = publicUrlData.publicUrl;
    }

    // 4. 插入数据库记录
    // 使用 authenticated client 进行插入
    const { data, error } = await authenticatedSupabase
      .from('artworks')
      .insert([
        { 
          user_id: user.id, 
          algo_type, 
          params, 
          image_url 
        }
      ])
      .select()
      .single();

    if (error) throw error;
    res.status(201).json(data);
  } catch (error) {
    console.error('Create artwork error:', error);
    const status = error.status || 400;
    res.status(status).json({ error: error.message });
  }
};

// 获取用户的作品列表
exports.getUserArtworks = async (req, res) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'Missing token' });

  try {
    const { data: { user }, error: userError } = await globalSupabase.auth.getUser(token);
    if (userError) {
        const status = userError.status || 401;
        return res.status(status).json({ error: userError.message });
    }

    // 同样使用 authenticated client 以防 RLS 限制 SELECT
    const authenticatedSupabase = createClient(supabaseUrl, supabaseKey, {
        global: {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
    });

    const { data, error } = await authenticatedSupabase
      .from('artworks')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (error) throw error;
    res.status(200).json(data);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};
