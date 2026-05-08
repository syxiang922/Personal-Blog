const router = require('express').Router();
const lifeCtrl = require('../controllers/lifeController');
const auth = require('../middleware/auth');
const { optionalAuth } = auth;

router.post('/draw-talents', optionalAuth, lifeCtrl.drawTalents);
router.post('/refresh-talent', optionalAuth, lifeCtrl.refreshTalent);
router.post('/mid-game-draw', optionalAuth, lifeCtrl.midGameDraw);
router.post('/mid-game-select', optionalAuth, lifeCtrl.midGameSelect);
router.post('/create', optionalAuth, lifeCtrl.createGame);
router.post('/init-story', optionalAuth, lifeCtrl.initStory);
router.post('/choose', optionalAuth, lifeCtrl.choose);
router.post('/finish', optionalAuth, lifeCtrl.finish);
router.post('/restart', optionalAuth, lifeCtrl.restart);
router.get('/history', auth, lifeCtrl.getHistory);
router.get('/history/:id', auth, lifeCtrl.getHistoryDetail);
router.delete('/history/:id', auth, lifeCtrl.deleteHistory);

module.exports = router;
