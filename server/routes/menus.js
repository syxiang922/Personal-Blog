const router = require('express').Router();
const menuCtrl = require('../controllers/menuController');
const auth = require('../middleware/auth');
const admin = require('../middleware/admin');

router.get('/', menuCtrl.list);
router.get('/admin/list', auth, admin, menuCtrl.adminList);
router.post('/', auth, admin, menuCtrl.create);
router.put('/:id', auth, admin, menuCtrl.update);
router.delete('/:id', auth, admin, menuCtrl.remove);

module.exports = router;
