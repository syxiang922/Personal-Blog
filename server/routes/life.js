const router = require('express').Router();
const lifeCtrl = require('../controllers/lifeController');
const auth = require('../middleware/auth');

router.post('/draw-talents', lifeCtrl.drawTalents);
router.post('/reset-talents', lifeCtrl.resetTalents);
router.post('/create', lifeCtrl.createGame);
router.post('/init-story', lifeCtrl.initStory);
router.post('/choose', lifeCtrl.choose);
router.post('/finish', lifeCtrl.finish);
router.post('/restart', lifeCtrl.restart);
router.get('/history', auth, lifeCtrl.getHistory);
router.get('/history/:id', auth, lifeCtrl.getHistoryDetail);
router.delete('/history/:id', auth, lifeCtrl.deleteHistory);

module.exports = router;
