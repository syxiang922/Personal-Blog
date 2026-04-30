const router = require('express').Router();
const baziService = require('../services/baziService');
const ziweiService = require('../services/ziweiService');

router.post('/bazi/calculate', baziService.calculate);
router.get('/bazi/history', baziService.getHistory);
router.get('/bazi/history/:id', baziService.getHistoryDetail);
router.delete('/bazi/history/:id', baziService.deleteHistory);

router.post('/ziwei/calculate', ziweiService.ziweiCalculate);

router.get('/meihua', (req, res) => res.json({ code: 200, msg: '梅花解析接口开发中' }));
router.get('/liuyao', (req, res) => res.json({ code: 200, msg: '六爻解析接口开发中' }));

module.exports = router;
