const router = require('express').Router();
const roleCtrl = require('../controllers/roleController');
const auth = require('../middleware/auth');
const admin = require('../middleware/admin');
const { checkPermission } = require('../middleware/permission');

router.get('/', auth, admin, checkPermission('role'), roleCtrl.list);
router.get('/:id', auth, admin, checkPermission('role'), roleCtrl.detail);
router.post('/', auth, admin, checkPermission('role'), roleCtrl.create);
router.put('/:id', auth, admin, checkPermission('role'), roleCtrl.update);
router.delete('/:id', auth, admin, checkPermission('role'), roleCtrl.remove);

module.exports = router;
