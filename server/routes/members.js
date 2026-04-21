const router = require('express').Router();
const memberCtrl = require('../controllers/memberController');
const auth = require('../middleware/auth');
const admin = require('../middleware/admin');

router.get('/', auth, admin, memberCtrl.list);
router.post('/', auth, admin, memberCtrl.create);
router.put('/:id', auth, admin, memberCtrl.update);
router.delete('/:id', auth, admin, memberCtrl.remove);

module.exports = router;
