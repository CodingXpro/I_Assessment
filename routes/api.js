const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const controllers = require('../controllers/apiController');

const upload = multer({ dest: path.join(__dirname, '..', 'uploads/') });

router.post('/upload', upload.single('file'), controllers.uploadFile);
router.get('/policies/user/:username', controllers.getPoliciesByUser);
router.get('/policies/aggregate/by-user', controllers.getAggregateByUser);
router.post('/schedule-message', controllers.scheduleMessage);

module.exports = router;
