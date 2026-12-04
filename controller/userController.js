const userModel = require('../model/userModel');
const cloudinary = require('cloudinary').v2;

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

// UPDATE PROFILE
exports.updateProfile = async (req, res) => {
  try {
    const { fullName } = req.body;

    const user = await userModel.findByIdAndUpdate(
      req.user.id,
      { fullName },
      { new: true }
    ).select('-password -otp -otpExpires -resetOtp -resetOtpExpires');

    if (!user) return res.status(404).json({ message: "User not found" });

    return res.status(200).json({ message: "Profile updated", user });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// UPLOAD PROFILE PICTURE
exports.uploadProfilePicture = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ message: "No file uploaded" });

    const user = await userModel.findById(req.user.id);
    if (!user) return res.status(404).json({ message: "User not found" });

 
    if (user.profilePicturePublicId) {
      await cloudinary.uploader.destroy(user.profilePicturePublicId);
    }


    const result = await cloudinary.uploader.upload(req.file.path, {
      folder: "profile_pictures"
    });

    user.profilePicture = result.secure_url;
    user.profilePicturePublicId = result.public_id;
    await user.save();

    return res.status(200).json({
      message: "Profile picture uploaded",
      profilePicture: user.profilePicture
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};