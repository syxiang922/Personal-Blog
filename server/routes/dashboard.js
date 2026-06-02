const router = require('express').Router();
const dashboardCtrl = require('../controllers/dashboardController');
const auth = require('../middleware/auth');
const admin = require('../middleware/admin');

router.get('/stats', auth, admin, dashboardCtrl.stats);

module.exports = router;
