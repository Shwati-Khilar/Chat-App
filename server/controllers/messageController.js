import User from "../models/User.js";
import Message from "../models/Message.js";
import cloudinary from "../lib/cloudinary.js";
import { io, userSocketMap } from "../server.js";
import { uploadImg } from "../lib/utils.js";

export const getUsersForSidebar = async (req, res) => {
    try {
        console.log('Fetching users for sidebar...');
        
        if (!req.user || !req.user._id) {
            console.error('User not authenticated or user ID missing');
            return res.status(401).json({ success: false, message: 'Authentication required' });
        }

        const userId = req.user._id;
        console.log(`Fetching users for user ID: ${userId}`);
        
        // Get all users except the current one
        const filteredUsers = await User.find({ _id: { $ne: userId } }).select("-password");
        console.log(`Found ${filteredUsers.length} users`);

        // Get unread message counts for each user
        const unseenMessages = {};
        const promises = filteredUsers.map(async (user) => {
            try {
                const messages = await Message.find({ 
                    senderId: user._id, 
                    receiverId: userId, 
                    seen: false 
                });

                if (messages && messages.length > 0) {
                    unseenMessages[user._id] = messages.length;
                }
            } catch (error) {
                console.error(`Error processing messages for user ${user._id}:`, error);
            }
        });

        await Promise.all(promises);
        
        console.log('Successfully fetched users and unread counts');
        res.status(200).json({ 
            success: true, 
            users: filteredUsers, 
            unseenMessages 
        });
        
    } catch (error) {
        console.error('Error in getUsersForSidebar:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Failed to fetch users',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
}

export const getMessages = async (req, res) => {
    try {
        const { id: selectedUserId } = req.params;
        const myId = req.user._id;

        const messages = await Message.find({
            $or: [
                { senderId: myId, receiverId: selectedUserId },
                { senderId: selectedUserId, receiverId: myId },
            ]
        })
        await Message.updateMany({ senderId: selectedUserId, receiverId: myId }, { seen: true });

        res.status(200).json({ success: true, messages })

    } catch (error) {
        // console.log(error.message);
        console.error(error);
        res.statuc(500).json({ success: false, message: error.message })
    }
}

export const markMessageAsSeen = async (req, res) => {
    try {
        const { id } = req.params;
        await Message.findByIdAndUpdate(id, { seen: true })
        res.status(200).json({ success: true })
    } catch (error) {
        console.log(error.message);
        res.status(500).json({ success: false, message: error.message })
    }
}

export const sendMessage = async (req, res) => {
    try {
        const { text, image } = req.body;
        const receiverId = req.params.id;
        const senderId = req.user._id;

        let imageUrl;

        if (image) {
            // const uploadResponse = await cloudinary.uploader.upload(image);
            // imageUrl = uploadResponse.secure_url;
            imageUrl = await uploadImg(image);
        }

        const newMessage = await Message.create({
            senderId,
            receiverId,
            text,
            image: imageUrl,
        });

        const receiverSocketId = userSocketMap[receiverId];

        if (receiverSocketId) {
            io.to(receiverSocketId).emit("newMessage", newMessage)
        }

        res.status(201).json({ success: true, newMessage });
    } catch (error) {
        console.log(error.message);
        res.status(500).json({ success: false, message: error.message })
    }
}