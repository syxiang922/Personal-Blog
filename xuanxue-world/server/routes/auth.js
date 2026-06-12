const router = require('express').Router();
const authCtrl = require('../controllers/authController');
const auth = require('../middleware/auth');
const admin = require('../middleware/admin');
const { checkPermission } = require('../middleware/permission');
const { getQuotaSnapshot } = require('../services/xuanxueQuotaService');

router.post('/register', authCtrl.register);
router.post('/login', authCtrl.login);
router.post('/reset-password-by-code', authCtrl.resetPasswordByCode);
router.get('/profile', auth, authCtrl.getProfile);
router.put('/profile', auth, authCtrl.updateProfile);
router.put('/change-password', auth, authCtrl.changePassword);
router.get('/invite-info', auth, authCtrl.getInviteInfo);
router.get('/invite-stats', auth, admin, checkPermission('member'), authCtrl.getInviteStats);
router.get('/my-quota', auth, async (req, res) => {
  try {
    const user = await require('../models').User.findByPk(req.user.id);
    const quota = await getQuotaSnapshot(req.user.id, user);
    res.json({ code: 200, data: quota });
  } catch (e) {
    res.json({ code: 500, msg: e.message });
  }
});

module.exports = router;
