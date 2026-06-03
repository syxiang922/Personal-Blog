const router = require('express').Router();
const baziService = require('../services/baziService');
const ziweiService = require('../services/ziweiService');
const { requiredAuth } = require('../middleware/auth');
const admin = require('../middleware/admin');
const { checkPermission } = require('../middleware/permission');

router.post('/bazi/calculate', requiredAuth, admin, checkPermission('bazi'), baziService.calculate);
router.post('/bazi/structure', requiredAuth, admin, checkPermission('bazi'), baziService.structure);
router.get('/bazi/history', requiredAuth, admin, checkPermission('bazi'), baziService.getHistory);
router.get('/bazi/history/:id', requiredAuth, admin, checkPermission('bazi'), baziService.getHistoryDetail);
router.put('/bazi/history/:id/session', requiredAuth, admin, checkPermission('bazi'), baziService.saveSession);
router.delete('/bazi/history/:id', requiredAuth, admin, checkPermission('bazi'), baziService.deleteHistory);

router.post('/ziwei/calculate', requiredAuth, admin, checkPermission('ziwei'), ziweiService.ziweiCalculate);

router.get('/meihua', requiredAuth, admin, checkPermission('meihua'), (req, res) => {
  res.json({ code: 200, msg: '梅花解析接口开发中' });
});

router.get('/liuyao', requiredAuth, admin, checkPermission('liuyao'), (req, res) => {
  res.json({ code: 200, msg: '六爻解析接口开发中' });
});

module.exports = router;
