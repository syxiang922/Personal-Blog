const router = require('express').Router();
const cardCtrl = require('../controllers/cardKeyController');
const auth = require('../middleware/auth');
const admin = require('../middleware/admin');
const { checkPermission } = require('../middleware/permission');

router.post('/generate', auth, admin, checkPermission('card_key'), cardCtrl.generate);
router.get('/unused', auth, admin, checkPermission('card_key'), cardCtrl.listUnused);
router.get('/used', auth, admin, checkPermission('card_key'), cardCtrl.listUsed);
router.put('/copied', auth, admin, checkPermission('card_key'), cardCtrl.markCopied);
router.delete('/unused', auth, admin, checkPermission('card_key'), cardCtrl.deleteUnused);
router.post('/redeem', auth, cardCtrl.redeem);

module.exports = router;