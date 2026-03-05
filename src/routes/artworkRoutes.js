//商品路由
const express = require('express');
const router = express.Router();
const artworkController = require('../controllers/artworkController');

// 公开路由
router.get('/', artworkController.getAllArtworks);
router.get('/:id', artworkController.getArtworkById);

// 保护路由 (需要在 headers 中携带 Authorization: Bearer <token>)
router.post('/', artworkController.createArtwork);
router.get('/user/me', artworkController.getUserArtworks);

module.exports = router;
