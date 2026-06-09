const router = require('express').Router();
const baziService = require('../services/baziService');
const ziweiService = require('../services/ziweiService');
const fengshuiService = require('../services/fengshuiService');
const { searchCities, getCitiesByProvince, getProvinces } = require('../services/trueSolarTimeService');
const { requiredAuth } = require('../middleware/auth');
const admin = require('../middleware/admin');
const { checkPermission } = require('../middleware/permission');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// 风水图片上传配置
const fengshuiUploadDir = path.join(__dirname, '..', 'uploads', 'fengshui');
if (!fs.existsSync(fengshuiUploadDir)) fs.mkdirSync(fengshuiUploadDir, { recursive: true });

const fengshuiStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, fengshuiUploadDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${req.user.id}_${Date.now()}${ext}`);
  },
});

const fengshuiUpload = multer({
  storage: fengshuiStorage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = ['.jpg', '.jpeg', '.png', '.webp'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowed.includes(ext)) return cb(null, true);
    cb(new Error('仅支持 jpg/png/webp 格式'));
  },
});

router.post('/bazi/calculate', requiredAuth, admin, checkPermission('bazi'), baziService.calculate);
router.post('/bazi/structure', requiredAuth, admin, checkPermission('bazi'), baziService.structure);
router.post('/bazi/infer-shichen', requiredAuth, admin, checkPermission('bazi'), baziService.inferShichen);
router.get('/bazi/history', requiredAuth, admin, checkPermission('bazi'), baziService.getHistory);
router.get('/bazi/history/:id', requiredAuth, admin, checkPermission('bazi'), baziService.getHistoryDetail);
router.put('/bazi/history/:id/session', requiredAuth, admin, checkPermission('bazi'), baziService.saveSession);
router.delete('/bazi/history/:id', requiredAuth, admin, checkPermission('bazi'), baziService.deleteHistory);

router.post('/ziwei/calculate', requiredAuth, admin, checkPermission('ziwei'), ziweiService.ziweiCalculate);
router.get('/ziwei/history', requiredAuth, admin, checkPermission('ziwei'), ziweiService.getZiweiHistory);
router.get('/ziwei/history/:id', requiredAuth, admin, checkPermission('ziwei'), ziweiService.getZiweiHistoryDetail);
router.put('/ziwei/history/:id/session', requiredAuth, admin, checkPermission('ziwei'), ziweiService.saveZiweiSession);
router.delete('/ziwei/history/:id', requiredAuth, admin, checkPermission('ziwei'), ziweiService.deleteZiweiHistory);

// 城市搜索接口（真太阳时用）
router.get('/cities', requiredAuth, admin, (req, res) => {
  const { keyword, province } = req.query;
  if (province) {
    return res.json({ code: 200, data: getCitiesByProvince(province) });
  }
  if (keyword) {
    return res.json({ code: 200, data: searchCities(keyword) });
  }
  // 无参数时返回省份列表 + 热门城市
  res.json({
    code: 200,
    data: {
      provinces: getProvinces(),
      hotCities: searchCities(''),
    },
  });
});

router.get('/meihua', requiredAuth, admin, checkPermission('meihua'), (req, res) => {
  res.json({ code: 200, msg: '梅花解析接口开发中' });
});

router.get('/liuyao', requiredAuth, admin, checkPermission('liuyao'), (req, res) => {
  res.json({ code: 200, msg: '六爻解析接口开发中' });
});

// 风水堪舆
router.post('/fengshui/upload', requiredAuth, admin, checkPermission('fengshui'), fengshuiUpload.single('image'), fengshuiService.uploadFengshuiImage);
router.post('/fengshui/analyze', requiredAuth, admin, checkPermission('fengshui'), fengshuiService.analyzeFengshui);
router.post('/fengshui/followup/:id', requiredAuth, admin, checkPermission('fengshui'), fengshuiService.fengshuiFollowup);
router.get('/fengshui/history', requiredAuth, admin, checkPermission('fengshui'), fengshuiService.getFengshuiHistory);
router.get('/fengshui/history/:id', requiredAuth, admin, checkPermission('fengshui'), fengshuiService.getFengshuiHistoryDetail);
router.delete('/fengshui/history/:id', requiredAuth, admin, checkPermission('fengshui'), fengshuiService.deleteFengshuiHistory);

module.exports = router;
