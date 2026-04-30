const router = require('express').Router();
const apiCtrl = require('../controllers/apiController');
const auth = require('../middleware/auth');
const admin = require('../middleware/admin');
const { checkPermission } = require('../middleware/permission');

router.get('/', apiCtrl.list);
router.get('/detail/:id', apiCtrl.detail);
router.post('/', auth, admin, checkPermission('api'), apiCtrl.create);
router.put('/:id', auth, admin, checkPermission('api'), apiCtrl.update);
router.delete('/:id', auth, admin, checkPermission('api'), apiCtrl.remove);
router.get('/admin/list', auth, admin, checkPermission('api'), apiCtrl.adminList);
router.put('/toggle-active/:id', auth, admin, checkPermission('api'), apiCtrl.toggleActive);
router.put('/toggle-publish/:id', auth, admin, checkPermission('api'), apiCtrl.togglePublish);

module.exports = router;
