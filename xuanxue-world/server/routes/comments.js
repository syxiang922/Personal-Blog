const router = require('express').Router();
const commentCtrl = require('../controllers/commentController');
const auth = require('../middleware/auth');
const admin = require('../middleware/admin');

router.get('/', commentCtrl.list);
router.post('/', auth, commentCtrl.create);
router.post('/reply/:id', auth, commentCtrl.reply);
router.delete('/:id', auth, admin, commentCtrl.remove);
router.get('/admin/list', auth, admin, commentCtrl.adminList);

module.exports = router;
