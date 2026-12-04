const express = require('express');
const router = express.Router();

const { updateProfile, uploadProfilePicture } = require('../controller/userController');
const authMiddleware = require('../middlewares/authMiddleware');
const upload = require('../middlewares/upload');

router.put('/update-profile', authMiddleware, updateProfile);
router.post('/upload-profile-picture', authMiddleware, upload.single('profilePicture'), uploadProfilePicture);

module.exports = router;