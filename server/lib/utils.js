import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";

import cloudinary from "../lib/cloudinary.js";
export const generateToken = (userId) => {
    const jwtSecret = process.env.JWT_SECRET || 'fallback-secret-for-development-only';
    if (!process.env.JWT_SECRET) {
        console.warn('WARNING: Using fallback JWT secret. Please set JWT_SECRET in .env file for production!');
    }
    const token = jwt.sign({ userId }, jwtSecret, { expiresIn: '7d' });
    return token;
}

export const verifyToken = (token) => {
    const jwtSecret = process.env.JWT_SECRET || 'fallback-secret-for-development-only';
    if (!process.env.JWT_SECRET) {
        console.warn('WARNING: Using fallback JWT secret. Please set JWT_SECRET in .env file for production!');
    }
    if (!token) {
        throw new Error('No token provided');
    }
    const decoded = jwt.verify(token, jwtSecret);
    if (!decoded || !decoded.userId) {
        throw new Error('Invalid token');
    }
    return decoded;
};

/* ------ Functions Password ------ */
export const hashPassword = async (password) => {
  try {
    const salt = await bcrypt.genSalt(10);

    const hashedPassword = await bcrypt.hash(password, salt);

    return hashedPassword;
  } catch (error) {
    console.error(error);
  }
};

export const comparePassword = async (password, hashedPassword) => {
  try {
    const isPasswordCorrect = await bcrypt.compare(password, hashedPassword);

    return isPasswordCorrect;
  } catch (error) {
    console.error(error);
  }
};

export const uploadImg = async (image) => {
  try {
    const upload = await cloudinary.uploader.upload(image);

    const urlSecureUpload = upload.secure_url;

    return urlSecureUpload;
  } catch (error) {
    console.error(error);
  }
};