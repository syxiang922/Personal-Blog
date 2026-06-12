const router = require('express').Router();
const siteCtrl = require('../controllers/siteConfigController');
const auth = require('../middleware/auth');
const admin = require('../middleware/admin');

router.get('/:key', siteCtrl.get);
router.get('/', siteCtrl.getAll);
router.post('/', auth, admin, siteCtrl.set);

module.exports = router;
