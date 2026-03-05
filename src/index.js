//整个后端服务的启动文件
const express = require('express');
const cors = require('cors');
require('dotenv').config();

const productRoutes = require('./routes/productRoutes');
const authRoutes = require('./routes/authRoutes');
const artworkRoutes = require('./routes/artworkRoutes'); // 新增

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
// 增加请求体大小限制，解决 PayloadTooLargeError
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// Routes
app.use('/api/products', productRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/artworks', artworkRoutes); // 挂载

// Base route
app.get('/', (req, res) => {
  res.send('Welcome to Study Backed API');
});

// Start server
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
