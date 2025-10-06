import {useEffect, useState } from "react";
import { createContext } from "react";
import axios from "axios";
import toast from "react-hot-toast";
import {io} from "socket.io-client";
const backendUrl = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000';

axios.defaults.baseURL = backendUrl;
axios.defaults.timeout = 10000;

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
    const [token, setToken] = useState(localStorage.getItem("token"));
    const [authUser, setAuthUser] = useState(null);
    const [onlineUsers, setOnlineUsers] = useState([]);
    const [socket, setSocket] = useState(null);

    const clearToken = () => {
        localStorage.removeItem('token');
        setToken(null);
        setAuthUser(null);
        setOnlineUsers([]);
        // Clear all authentication headers
        delete axios.defaults.headers.common['Authorization'];
        delete axios.defaults.headers.common['token'];
        if (socket) {
            socket.off("getOnlineUsers");
            socket.disconnect();
            setSocket(null);
        }
    };

    const connectSocket = (userData) => {
        if (!userData?._id || socket?.connected) return;
        try {
            const newSocket = io(backendUrl, {
                query: { userId: userData._id },
                reconnectionAttempts: 3,
                reconnectionDelay: 1000
            });
            newSocket.on("connect_error", (err) => {
                console.error("Socket error:", err);
                toast.error("Realtime connection failed");
            });
            newSocket.on("getOnlineUsers", (userIds) => {
                setOnlineUsers(userIds);
            });
            setSocket(newSocket);
        } catch (error) {
            console.error("Socket init failed:", error);
        }
    };

    const checkAuth = async() => {
        try {
            const token = localStorage.getItem('token');
            if (!token) {
                clearToken();
                return;
            }
            
            // Ensure token is set in axios defaults
            axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
            axios.defaults.headers.common['token'] = token;
            
            const { data } = await axios.get("/api/auth/check");
            
            if (!data?.success) {
                clearToken();
                throw new Error(data?.message || 'Session expired');
            }
            
            setAuthUser(data.user);
            connectSocket(data.user);
        } catch (error) {
            if (error.response?.status === 401 || 
                error.message.includes('expired') || 
                error.message.includes('invalid')) {
                clearToken();
                toast.error('Session expired. Please log in again.');
            } else {
                console.error('Auth check error:', error);
                toast.error(error.response?.data?.message || 'Authentication error');
            }
        }
    };

    const login = async(state, credentials) => {
        try {
            const { data } = await axios.post(`/api/auth/${state}`, credentials);
            if (data?.success) {
                localStorage.setItem("token", data.token);
                setToken(data.token);
                // Set the token in axios defaults for all future requests
                axios.defaults.headers.common['Authorization'] = `Bearer ${data.token}`;
                axios.defaults.headers.common['token'] = data.token;
                await checkAuth();
                toast.success(data.message || 'Login successful');
            }
        } catch (error) {
            clearToken();
            toast.error(error.response?.data?.message || 'Login failed');
        }
    };

    const logout = () => {
        clearToken();
        toast.success("Logged out successfully");
    };

    const updateProfile = async(body) => {
        try {
            const { data } = await axios.put("/api/auth/update-profile", body);
            if (data?.success) {
                setAuthUser(data.user);
                toast.success(data.message || 'Profile updated');
            }
        } catch (error) {
            toast.error(error.response?.data?.message || 'Update failed');
        }
    };

    useEffect(() => {
        const initializeAuth = async () => {
            if (token) await checkAuth();
        };
        initializeAuth();
        return () => {
            if (socket) socket.off("getOnlineUsers");
        };
    }, []);

    const deleteAccount = async () => {
        try {
            const { data } = await axios.delete("/api/auth/delete-account");
            if (data?.success) {
                clearToken();
                toast.success(data.message || 'Account deleted successfully');
                return true;
            }
        } catch (error) {
            toast.error(error.response?.data?.message || 'Failed to delete account');
            return false;
        }
    };

    const value = {
        axios,
        authUser,
        onlineUsers,
        socket,
        login,
        logout,
        updateProfile,
        deleteAccount,
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
};