
const supabase = require('../src/config/supabaseClient');
const fs = require('fs');
const path = require('path');

const bucketName = 'product-images';
const imagesToUpload = [
  { path: '../src/img/nft-image-1.png', name: 'nft-image-1.png' },
  { path: '../src/img/nft-image-2.png', name: 'nft-image-2.png' },
  { path: '../src/img/nft-image-3.png', name: 'nft-image-3.png' },
];

async function uploadImages() {
  console.log('Starting image upload process...');

  // 1. Check if bucket exists, if not create it (Note: Creating buckets via client requires service role key usually,
  // or specific policies. For simplicity, we assume bucket might exist or we try to upload directly. 
  // If it fails, user might need to create bucket in dashboard manually or we handle error.)
  // Actually, standard client can create bucket if RLS allows. Let's try to list buckets first.
  
  const { data: buckets, error: bucketError } = await supabase.storage.listBuckets();
  
  if (bucketError) {
    console.error('Error listing buckets:', bucketError.message);
    return;
  }

  const bucketExists = buckets.find(b => b.name === bucketName);
  
  if (!bucketExists) {
    console.log(`Bucket '${bucketName}' not found in list. Attempting to create (or maybe it exists but is hidden)...`);
    const { data, error } = await supabase.storage.createBucket(bucketName, {
        public: true,
        fileSizeLimit: 10485760, // 10MB
        allowedMimeTypes: ['image/png', 'image/jpeg']
    });
    
    if (error) {
        // 如果错误是权限相关（RLS），很可能 bucket 已经存在但我们没权限列出它，或者没权限创建。
        // 既然用户说已经手动创建了，我们这里就忽略创建错误，继续尝试上传。
        console.warn('⚠️ Warning creating bucket:', error.message);
        console.log('ℹ️ Assuming bucket exists (created manually) and proceeding to upload...');
    } else {
        console.log(`Bucket '${bucketName}' created successfully.`);
    }
  } else {
    console.log(`Bucket '${bucketName}' already exists.`);
  }

  // 2. Upload images
  const uploadedUrls = [];

  for (const img of imagesToUpload) {
    const filePath = path.join(__dirname, img.path);
    
    try {
        const fileContent = fs.readFileSync(filePath);
        const fileName = img.name;

        // Upload
        const { data, error } = await supabase.storage
            .from(bucketName)
            .upload(fileName, fileContent, {
                contentType: 'image/png',
                upsert: true 
            });

        if (error) {
            console.error(`Error uploading ${fileName}:`, error.message);
            continue;
        }

        // Get Public URL
        const { data: publicUrlData } = supabase.storage
            .from(bucketName)
            .getPublicUrl(fileName);

        const publicUrl = publicUrlData.publicUrl;
        console.log(`✅ Uploaded ${fileName} -> ${publicUrl}`);
        uploadedUrls.push({ name: fileName, url: publicUrl });

    } catch (err) {
        console.error(`Error reading file ${img.path}:`, err.message);
    }
  }

  // 3. Update products table
  // We will update the first 3 products we find (or specific ones if we had IDs)
  // For this demo, let's just fetch all products and update the first 3.
  if (uploadedUrls.length > 0) {
      console.log('Updating products table with new image URLs...');
      
      const { data: products, error: fetchError } = await supabase
        .from('products')
        .select('id')
        .limit(3);

      if (fetchError) {
          console.error('Error fetching products:', fetchError.message);
          return;
      }

      for (let i = 0; i < products.length; i++) {
          if (i < uploadedUrls.length) {
              const productId = products[i].id;
              const imageUrl = uploadedUrls[i].url;
              
              const { error: updateError } = await supabase
                .from('products')
                .update({ image: imageUrl })
                .eq('id', productId);
                
              if (updateError) {
                  console.error(`Error updating product ${productId}:`, updateError.message);
              } else {
                  console.log(`✅ Updated Product ID ${productId} with image ${uploadedUrls[i].name}`);
              }
          }
      }
  }
}

uploadImages();
