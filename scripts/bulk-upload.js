
const supabase = require('../src/config/supabaseClient');
const fs = require('fs');
const path = require('path');

const bucketName = 'product-images';
const sourceDir = path.resolve(__dirname, '../../study_fronted/src/assets/img');

// 定义 11 个商品数据
const products = [
  // 5 个 laptop
  { category: 'laptop', tag: '轻薄本', title: 'MacBook Air M2', desc: '超薄设计，强劲性能。', price: 'RMB 8,999', imageName: 'creatorbackground-1.jpeg', chip: 'M2', colors: ['#e3e4e5', '#2e3642'] },
  { category: 'laptop', tag: '高性能', title: 'MacBook Pro 14', desc: 'M3 Pro 芯片，极致体验。', price: 'RMB 14,999', imageName: 'creatorbackground-2.jpeg', chip: 'M3 Pro', colors: ['#000000', '#e3e4e5'] },
  { category: 'laptop', tag: '', title: 'MacBook Pro 16', desc: '大屏生产力工具。', price: 'RMB 19,999', imageName: 'creatorbackground-3.jpeg', chip: 'M3 Max', colors: ['#000000', '#e3e4e5'] },
  { category: 'laptop', tag: '入门首选', title: 'MacBook Air M1', desc: '经典设计，性价比之选。', price: 'RMB 7,199', imageName: 'creatorbackground-4.jpg', chip: 'M1', colors: ['#e3e4e5', '#f0e5d3'] },
  { category: 'laptop', tag: '新款', title: 'MacBook Air 15', desc: '更大屏幕，更多可能。', price: 'RMB 10,499', imageName: 'creatorbackground-5.jpg', chip: 'M2', colors: ['#2e3642', '#f0e5d3'] },
  
  // 6 个 desktop
  { category: 'desktop', tag: '一体机', title: 'iMac 24', desc: '七彩配色，惊艳桌面。', price: 'RMB 9,999', imageName: 'creatorbackground-6.jpg', chip: 'M3', colors: ['#4477ce', '#4caf50', '#e91e63'] },
  { category: 'desktop', tag: '迷你主机', title: 'Mac mini', desc: '小巧强悍。', price: 'RMB 4,499', imageName: 'creatorbackground-7.jpg', chip: 'M2', colors: ['#e3e4e5'] },
  { category: 'desktop', tag: '专业级', title: 'Mac Studio', desc: '工作室的性能怪兽。', price: 'RMB 16,499', imageName: 'creatorbackground-8.jpg', chip: 'M2 Max', colors: ['#e3e4e5'] },
  { category: 'desktop', tag: '顶级工作站', title: 'Mac Pro', desc: '扩展性与性能的巅峰。', price: 'RMB 55,999', imageName: 'creatorbackground-9.jpg', chip: 'M2 Ultra', colors: ['#e3e4e5'] },
  { category: 'desktop', tag: '', title: 'iMac Pro', desc: '为专业人士打造。', price: 'RMB 38,199', imageName: 'creatorbackground-10.jpg', chip: 'Intel Xeon', colors: ['#2e3642'] },
  { category: 'desktop', tag: '限定版', title: 'Mac mini Pro', desc: '黑色特别版。', price: 'RMB 8,999', imageName: 'creatorbackground-11.jpg', chip: 'M2 Pro', colors: ['#2e3642'] },
];

async function bulkUploadAndInsert() {
  console.log('Starting bulk upload and insert process...');

  for (const product of products) {
    const filePath = path.join(sourceDir, product.imageName);
    const fileName = product.imageName;

    try {
      // 1. 上传图片 (如果存在则覆盖)
      if (fs.existsSync(filePath)) {
        const fileContent = fs.readFileSync(filePath);
        
        // 根据扩展名判断 content-type
        const ext = path.extname(fileName).toLowerCase();
        const contentType = ext === '.png' ? 'image/png' : 'image/jpeg';

        const { error: uploadError } = await supabase.storage
          .from(bucketName)
          .upload(fileName, fileContent, {
            contentType: contentType,
            upsert: true
          });

        if (uploadError) {
          console.error(`❌ Error uploading ${fileName}:`, uploadError.message);
          // 继续尝试插入数据，可能会使用旧的图片 URL (如果之前传过)
        } else {
          console.log(`✅ Uploaded ${fileName}`);
        }
      } else {
        console.warn(`⚠️ File not found locally: ${filePath}`);
      }

      // 2. 获取公开链接
      const { data: publicUrlData } = supabase.storage
        .from(bucketName)
        .getPublicUrl(fileName);
      
      const imageUrl = publicUrlData.publicUrl;

      // 3. 插入数据库
      const { error: insertError } = await supabase
        .from('products')
        .insert([{
          category: product.category,
          tag: product.tag,
          title: product.title,
          desc: product.desc,
          price: product.price,
          image: imageUrl,
          chip: product.chip,
          colors: product.colors
        }]);

      if (insertError) {
        console.error(`❌ Error inserting product ${product.title}:`, insertError.message);
      } else {
        console.log(`✅ Inserted product: ${product.title}`);
      }

    } catch (err) {
      console.error(`❌ Unexpected error processing ${product.title}:`, err.message);
    }
  }

  console.log('🎉 Bulk process completed!');
}

bulkUploadAndInsert();
