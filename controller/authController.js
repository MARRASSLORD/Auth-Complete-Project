const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../model/userModel');
const sendEmail = require('../utils/sendMail');
const { registerValidation, verifyOtpValidation } = require('../validations/authValidation');

const OTP_EXPIRES_MINUTES = 5;

const generateOtp = () => {
    return Math.floor(100000 + Math.random() * 900000).toString();
};

//  REGISTER
exports.register = async (req, res) => {
    try {
        const { error } = registerValidation.validate(req.body);
        if (error) {
            return res.status(400).json({ message: error.details[0].message });
        }

        const { fullName, email, password } = req.body;

        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(400).json({ message: 'User already exists' });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const otp = generateOtp();

        const newUser = new User({
            fullName,
            email,
            password: hashedPassword,
            otp: otp,
            otpExpires: new Date(Date.now() + OTP_EXPIRES_MINUTES * 60 * 1000)
        });

        await newUser.save();

        await sendEmail({
            name: fullName,
            email: email,
            subject: 'Verify Your Email - OTP Code',
            htmlContent: `<p>Hello ${fullName},</p><p>Your OTP is <b>${otp}</b>. It will expire in 5 minutes.</p>`
        });

        return res.status(201).json({ message: 'User registered. OTP sent to email' });

    } catch (error) {
        return res.status(500).json({ message: error.message });
    }
};

//  VERIFY OTP
exports.verifyOtp = async (req, res) => {
    try {
        const { error } = verifyOtpValidation.validate(req.body);
        if (error) {
            return res.status(400).json({ message: error.details[0].message });
        }

        const { email, otp } = req.body;

        const user = await User.findOne({ email });
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        if (user.isVerified) {
            return res.status(400).json({ message: 'User already verified' });
        }

        if (user.otp !== otp) {
            return res.status(400).json({ message: 'Invalid OTP' });
        }

        if (user.otpExpires < new Date()) {
            return res.status(400).json({ message: 'OTP has expired' });
        }

        user.isVerified = true;
        user.otp = null;
        user.otpExpires = null;
        await user.save();

        return res.status(200).json({ message: 'Email verified successfully' });

    } catch (error) {
        return res.status(500).json({ message: error.message });
    }
};

//  LOGIN
exports.login = async (req, res) => {
    try {
        const { email, password } = req.body;

        const user = await User.findOne({ email });
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        if (!user.isVerified) {
            return res.status(400).json({ message: 'Please verify your email first' });
        }

        const isPasswordCorrect = await bcrypt.compare(password, user.password);
        if (!isPasswordCorrect) {
            return res.status(400).json({ message: 'Invalid password' });
        }

        const token = jwt.sign(
            { id: user._id, email: user.email },
            process.env.JWT_SECRET,
            { expiresIn: '1d' }
        );

        return res.status(200).json({
            message: 'Login successful',
            token: token,
            user: {
                fullName: user.fullName,
                email: user.email
            }
        });

    } catch (error) {
        return res.status(500).json({ message: error.message });
    }
};

//  FORGOT PASSWORD 
exports.forgotPassword = async (req, res) => {
    try {
        const { email } = req.body;

        const user = await User.findOne({ email });
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        const otp = generateOtp();

        user.otp = otp;
        user.otpExpires = new Date(Date.now() + OTP_EXPIRES_MINUTES * 60 * 1000);
        await user.save();

        await sendEmail({
            name: user.fullName,
            email: email,
            subject: 'Reset Your Password - OTP Code',
            htmlContent: `<p>Hello ${user.fullName},</p><p>Your reset OTP is <b>${otp}</b>. It will expire in 5 minutes.</p>`
        });

        return res.status(200).json({ message: 'Reset OTP sent to email' });

    } catch (error) {
        return res.status(500).json({ message: error.message });
    }
};

//  RESET PASSWORD
exports.resetPassword = async (req, res) => {
    try {
        const { email, otp, newPassword } = req.body;

        const user = await User.findOne({ email });
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        if (user.otp !== otp) {
            return res.status(400).json({ message: 'Invalid OTP' });
        }

        if (user.otpExpires < new Date()) {
            return res.status(400).json({ message: 'OTP has expired' });
        }

        const hashedPassword = await bcrypt.hash(newPassword, 10);

        user.password = hashedPassword;
        user.otp = null;
        user.otpExpires = null;
        await user.save();

        return res.status(200).json({ message: 'Password reset successful' });

    } catch (error) {
        return res.status(500).json({ message: error.message });
    }
};

//  CHANGE PASSWORD
exports.changePassword = async (req, res) => {
    try {
        const { email, oldPassword, newPassword } = req.body;

        const user = await User.findOne({ email });
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        const isOldPasswordCorrect = await bcrypt.compare(oldPassword, user.password);
        if (!isOldPasswordCorrect) {
            return res.status(400).json({ message: 'Old password is wrong' });
        }

        const hashedPassword = await bcrypt.hash(newPassword, 10);
        user.password = hashedPassword;
        await user.save();

        return res.status(200).json({ message: 'Password changed successfully' });

    } catch (error) {
        return res.status(500).json({ message: error.message });
    }
};


// GET PROFILE

exports.getProfile = async (req, res) => {
    try {
        const user = await User.findById(req.user.id).select('-password -otp -otpExpires');
        if (!user) return res.status(404).json({ message: 'User not found' });
        res.status(200).json({ message: 'Profile fetched', user });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};