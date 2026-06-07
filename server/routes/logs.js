const router = require('express').Router();
const logCtrl = require('../controllers/logController');
const auth = require('../middleware/auth');
const admin = require('../middleware/admin');

router.get('/', auth, admin, logCtrl.list);
router.get('/stats', auth, admin, logCtrl.stats);
router.get('/xuanxue/history/:id', auth, admin, logCtrl.getXuanxueDetail);
router.get('/:type', auth, admin, logCtrl.listByType);
router.get('/:type/stats', auth, admin, logCtrl.statsByType);

module.exports = router;
