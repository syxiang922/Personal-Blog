const router = require('express').Router();
const accountCtrl = require('../controllers/accountController');
const auth = require('../middleware/auth');
const admin = require('../middleware/admin');
const { checkPermission } = require('../middleware/permission');

router.get('/', auth, admin, checkPermission('account'), accountCtrl.list);
router.get('/:id', auth, admin, checkPermission('account'), accountCtrl.detail);
router.post('/', auth, admin, checkPermission('account'), accountCtrl.create);
router.put('/:id', auth, admin, checkPermission('account'), accountCtrl.update);
router.put('/reset-password/:id', auth, admin, checkPermission('account'), accountCtrl.resetPassword);
router.delete('/:id', auth, admin, checkPermission('account'), accountCtrl.remove);

module.exports = router;
