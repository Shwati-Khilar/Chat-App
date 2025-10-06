import { generateToken, hashPassword, comparePassword, uploadImg } from "../lib/utils.js";
import User from "../models/User.js";
import bcrypt from "bcryptjs"
import cloudinary from "../lib/cloudinary.js";

export const signup = async (req, res) => {
    const { fullName, email, password, bio } = req.body;

    try {
        if (!fullName || !email || !password || !bio) {
            return res.status(400).json({ success: false, message: "Missing Details" })

        }
        const user = await User.findOne({ email });

        if (user) {
            return res.status(400).json({ success: false, message: "Account already exists" })
        }
        // const salt = await bcrypt.genSalt(10);
        // const hashedPassword = await bcrypt.hash(password, salt);
        const hashedPassword = await hashPassword(password);

        const newUser = await User.create({
            fullName, email, password: hashedPassword, bio
        });

        const token = generateToken(newUser._id);
        res.status(201).json({ success: true, userData: newUser, token, message: "Account created succesfully" })


    } catch (error) {
        console.log(error.message);
        res.status(500).json({ success: false, message: error.message })

    }
}


export const login = async (req, res) => {
    try {
        const { email, password } = req.body;
        
        // Validate input
        if (!email || !password) {
            return res.status(400).json({ 
                success: false, 
                message: "Email and password are required" 
            });
        }

        // Find user with error handling
        const user = await User.findOne({ email }).select('+password');
        if (!user) {
            return res.status(404).json({ 
                success: false, 
                message: "User not found" 
            });
        }

        // Compare passwords
        const isPasswordCorrect = await comparePassword(password, user.password);
        if (!isPasswordCorrect) {
            return res.status(401).json({ 
                success: false, 
                message: "Invalid credentials" 
            });
        }

        // Generate token
        const token = generateToken(user._id);

        // Return success without password
        const userWithoutPassword = user.toObject();
        delete userWithoutPassword.password;

        res.status(200).json({
            success: true,
            message: "User logged in successfully",
            userData: userWithoutPassword,
            token
        });

    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ 
            success: false, 
            message: "Login failed",
            error: error.message 
        });
    }
};




export const checkAuth = (req, res) => {
    try {
        console.log('CheckAuth called - Headers received:', {
            token: req.headers.token ? 'Token exists' : 'No token',
            authorization: req.headers.authorization ? 'Auth header exists' : 'No auth header'
        });

        if (!req.user) {
            console.error('No user found in request - this means auth middleware failed');
            return res.status(401).json({
                success: false,
                message: 'Not authenticated - no user in request',
                debug: {
                    hasToken: !!req.headers.token,
                    hasAuthHeader: !!req.headers.authorization
                }
            });
        }

        // Select only necessary user fields to send back
        const { _id, fullName, email, profilePic, bio } = req.user;

        res.status(200).json({
            success: true,
            user: { _id, fullName, email, profilePic, bio }
        });
    } catch (error) {
        console.error('Error in checkAuth:', error);
        res.status(500).json({
            success: false,
            message: 'Error checking authentication status',
            error: error.message
        });
    }
}

export const deleteUser = async (req, res) => {
    try {
        const userId = req.user._id;
        
        // Delete the user
        await User.findByIdAndDelete(userId);
        
        // In a real app, you might want to:
        // 1. Delete user's messages
        // 2. Remove user from conversations
        // 3. Clean up any other user-related data
        
        res.status(200).json({ 
            success: true, 
            message: 'Account deleted successfully' 
        });
    } catch (error) {
        console.error('Error deleting user:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Error deleting account',
            error: error.message 
        });
    }
};

export const updateProfile = async (req, res) => {
    try {
        const { profilePic, bio, fullName } = req.body;
        const io = req.app.get('io'); // Get socket.io instance
        const userId = req.user._id;
        let updatedUser;

        if (!profilePic) {
            updatedUser = await User.findByIdAndUpdate(userId, { bio, fullName }, { new: true });
        }
        else {
            const urlUpload = await uploadImg(profilePic);
            updatedUser = await User.findByIdAndUpdate(
                userId,
                {
                    profilePic: urlUpload,
                    bio,
                    fullName,
                },
                { new: true }
            );
        }

        // Emit profile update to all connected clients
        if (io) {
            // Get user data without sensitive information
            const userData = {
                _id: updatedUser._id,
                fullName: updatedUser.fullName,
                email: updatedUser.email,
                profilePic: updatedUser.profilePic,
                bio: updatedUser.bio
            };
            io.emit('profileUpdated', userData);
        }

        res.status(200).json({ 
            success: true, 
            message: "Profile updated successfully", 
            user: updatedUser 
        })
    } catch (error) {
        console.log(error.message);
        res.status(500).json({ success: false, message: error.message })
    }
}
