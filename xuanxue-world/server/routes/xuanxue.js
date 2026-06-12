const router = require('express').Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const baziService = require('../services/baziService');
const ziweiService = require('../services/ziweiService');
const fengshuiService = require('../services/fengshuiService');
const divinationService = require('../services/divinationService');
const { searchCities, getCitiesByProvince, getProvinces } = require('../services/trueSolarTimeService');
const { requiredAuth } = require('../middleware/auth');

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
    return cb(new Error('Only jpg/jpeg/png/webp files are allowed'));
  },
});

router.post('/bazi/calculate', requiredAuth, baziService.calculate);
router.post('/bazi/structure', requiredAuth, baziService.structure);
router.post('/bazi/infer-shichen', requiredAuth, baziService.inferShichen);
router.get('/bazi/history', requiredAuth, baziService.getHistory);
router.get('/bazi/history/:id', requiredAuth, baziService.getHistoryDetail);
router.put('/bazi/history/:id/session', requiredAuth, baziService.saveSession);
router.delete('/bazi/history/:id', requiredAuth, baziService.deleteHistory);

router.post('/ziwei/calculate', requiredAuth, ziweiService.ziweiCalculate);
router.get('/ziwei/history', requiredAuth, ziweiService.getZiweiHistory);
router.get('/ziwei/history/:id', requiredAuth, ziweiService.getZiweiHistoryDetail);
router.put('/ziwei/history/:id/session', requiredAuth, ziweiService.saveZiweiSession);
router.delete('/ziwei/history/:id', requiredAuth, ziweiService.deleteZiweiHistory);

router.get('/cities', requiredAuth, (req, res) => {
  const { keyword, province } = req.query;
  if (province) return res.json({ code: 200, data: getCitiesByProvince(province) });
  if (keyword) return res.json({ code: 200, data: searchCities(keyword) });
  return res.json({
    code: 200,
    data: {
      provinces: getProvinces(),
      hotCities: searchCities(''),
    },
  });
});

router.post('/meihua/calculate', requiredAuth, divinationService.calculateMeihua);
router.post('/liuyao/calculate', requiredAuth, divinationService.calculateLiuyao);

router.post('/fengshui/upload', requiredAuth, fengshuiUpload.single('image'), fengshuiService.uploadFengshuiImage);
router.post('/fengshui/analyze', requiredAuth, fengshuiService.analyzeFengshui);
router.post('/fengshui/followup/:id', requiredAuth, fengshuiService.fengshuiFollowup);
router.get('/fengshui/history', requiredAuth, fengshuiService.getFengshuiHistory);
router.get('/fengshui/history/:id', requiredAuth, fengshuiService.getFengshuiHistoryDetail);
router.delete('/fengshui/history/:id', requiredAuth, fengshuiService.deleteFengshuiHistory);

module.exports = router;
