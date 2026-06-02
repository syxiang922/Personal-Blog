const router = require('express').Router();
const menuCtrl = require('../controllers/menuController');
const auth = require('../middleware/auth');
const admin = require('../middleware/admin');
const { checkPermission } = require('../middleware/permission');

router.get('/', menuCtrl.list);
router.get('/admin/nav', auth, admin, menuCtrl.adminNav);
router.get('/admin/list', auth, admin, checkPermission('menu'), menuCtrl.adminList);
router.post('/', auth, admin, checkPermission('menu'), menuCtrl.create);
router.put('/:id', auth, admin, checkPermission('menu'), menuCtrl.update);
router.delete('/:id', auth, admin, checkPermission('menu'), menuCtrl.remove);

module.exports = router;
