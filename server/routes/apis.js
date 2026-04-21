const router = require('express').Router();
const apiCtrl = require('../controllers/apiController');
const auth = require('../middleware/auth');
const admin = require('../middleware/admin');

router.get('/', apiCtrl.list);
router.get('/detail/:id', apiCtrl.detail);
router.post('/', auth, admin, apiCtrl.create);
router.put('/:id', auth, admin, apiCtrl.update);
router.delete('/:id', auth, admin, apiCtrl.remove);
router.get('/admin/list', auth, admin, apiCtrl.adminList);
router.put('/toggle-active/:id', auth, admin, apiCtrl.toggleActive);
router.put('/toggle-publish/:id', auth, admin, apiCtrl.togglePublish);

module.exports = router;
