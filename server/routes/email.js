const router = require('express').Router();
const emailCtrl = require('../controllers/emailConfigController');
const auth = require('../middleware/auth');
const admin = require('../middleware/admin');
const { checkPermission } = require('../middleware/permission');

router.post('/send-code', emailCtrl.sendCode);
router.get('/config', auth, admin, checkPermission('config'), emailCtrl.getEmailConfig);
router.post('/config', auth, admin, checkPermission('config'), emailCtrl.setEmailConfig);
router.post('/test', auth, admin, checkPermission('config'), emailCtrl.testEmailConfig);

module.exports = router;