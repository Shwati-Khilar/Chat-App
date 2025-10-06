import User from "../models/User.js";
import { verifyToken } from "../lib/utils.js";

/**
 * Middleware to protect routes that require authentication
 * Verifies the JWT token and attaches the user to the request object
 */
export const protectRoute = async (req, res, next) => {
    try {
        // Get token from headers
        const token = req.headers.authorization?.split(' ')[1] || req.headers.token;
        
        console.log('Auth middleware - Token received:', token ? 'Token exists' : 'No token');

        if (!token) {
            console.warn('Access denied: No token provided');
            return res.status(401).json({ 
                success: false, 
                message: "Access denied. No authentication token provided." 
            });
        }

        // Verify token
        let decoded;
        try {
            decoded = verifyToken(token);
            console.log('Token decoded successfully:', { userId: decoded?.userId });
        } catch (tokenError) {
            console.error('Token verification failed:', tokenError.message);
            console.error('Token received:', token);
            return res.status(401).json({
                success: false,
                message: "Invalid or expired token. Please log in again.",
                error: tokenError.message
            });
        }

        // Find user by ID from token
        const user = await User.findById(decoded.userId).select("-password");
        if (!user) {
            console.warn(`User not found with ID: ${decoded.userId}`);
            return res.status(404).json({ 
                success: false, 
                message: "User not found. The account may have been deleted." 
            });
        }

        // Attach user to request object
        req.user = user;
        console.log(`User authenticated: ${user._id} (${user.email || user.username})`);
        
        // Continue to the next middleware/route handler
        next();
    } catch (error) {
        console.error('Authentication error:', error);
        return res.status(500).json({ 
            success: false, 
            message: "Authentication failed. Please try again later.",
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
}
