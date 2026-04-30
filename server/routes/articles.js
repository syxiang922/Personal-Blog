const router = require('express').Router();
const articleCtrl = require('../controllers/articleController');
const auth = require('../middleware/auth');
const admin = require('../middleware/admin');
const { checkPermission } = require('../middleware/permission');

router.get('/', articleCtrl.list);
router.get('/:id', articleCtrl.detail);
router.post('/', auth, admin, checkPermission('article'), articleCtrl.create);
router.put('/:id', auth, admin, checkPermission('article'), articleCtrl.update);
router.delete('/:id', auth, admin, checkPermission('article'), articleCtrl.remove);
router.get('/admin/list', auth, admin, checkPermission('article'), articleCtrl.adminList);

module.exports = router;
