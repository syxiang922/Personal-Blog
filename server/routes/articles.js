const router = require('express').Router();
const articleCtrl = require('../controllers/articleController');
const auth = require('../middleware/auth');
const admin = require('../middleware/admin');

router.get('/', articleCtrl.list);
router.get('/:id', articleCtrl.detail);
router.post('/', auth, admin, articleCtrl.create);
router.put('/:id', auth, admin, articleCtrl.update);
router.delete('/:id', auth, admin, articleCtrl.remove);
router.get('/admin/list', auth, admin, articleCtrl.adminList);

module.exports = router;
