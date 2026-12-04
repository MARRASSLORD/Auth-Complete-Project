const express = require('express');
const router = express.Router();
const { register, verifyOtp, login, forgotPassword, resetPassword, changePassword, getProfile } = require('../controller/authController');
const authMiddleware = require('../middlewares/authMiddleware');
const validate = require('../middlewares/validate');
const { registerValidation, verifyOtpValidation, loginValidation, forgotPasswordValidation, resetPasswordValidation, changePasswordValidation } = require('../validations/authValidation');

router.post('/register', validate(registerValidation), register);
router.post('/verify-otp', validate(verifyOtpValidation), verifyOtp);
router.post('/login', validate(loginValidation), login);
router.post('/forgot-password', validate(forgotPasswordValidation), forgotPassword);
router.post('/reset-password', validate(resetPasswordValidation), resetPassword);
router.post('/change-password', validate(changePasswordValidation), changePassword);
router.get('/profile', authMiddleware, getProfile);

module.exports = router;