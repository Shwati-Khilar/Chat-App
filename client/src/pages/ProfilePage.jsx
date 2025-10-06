import React, { useState, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import assets from '../assets/assets';
import { AuthContext } from '../../context/AuthContext';

const ProfilePage = () => {
  const { authUser, updateProfile, deleteAccount } = useContext(AuthContext);
  const navigate = useNavigate();

  const [selectedImg, setSelectedImg] = useState(null);
  const [name, setName] = useState(authUser.fullName);
  const [bio, setBio] = useState(authUser.bio);

  const handleSubmit=async(e)=>{
    e.preventDefault();
    if(!selectedImg){
      await updateProfile({fullName:name,bio});
      navigate('/');
      return;
    }

    const reader=new FileReader();
    reader.readAsDataURL(selectedImg);
    reader.onload=async()=>{
      const base64Image=reader.result;

      await updateProfile({profilePic:base64Image,fullName:name,bio});

      navigate('/');
    }
    
  }

  return (
    <div className='min-h-screen bg-cover bg-no-repeat flex items-center justify-center'>
      <div className='w-5/6 max-w-2xl backdrop-blur-2xl text-gray-300 border-2 border-gray-600 flex items-center justify-between max-sm:flex-col-reverse rounded-lg'>
        <form onSubmit={handleSubmit} className='flex flex-col gap-5 p-10 flex-1'>
          <h3 className='text-lg'>Profile details</h3>
          <label htmlFor="avatar" className='flex items-center gap-3 cursor-pointer'>
            <input 
              onChange={(e) => setSelectedImg(e.target.files[0])} 
              type="file" 
              id='avatar' 
              accept='.png, .jpg, .jpeg' 
              hidden 
            />
            <div className='relative'>
              <img 
                className='w-20 h-20 rounded-full object-cover border-2 border-violet-500'
                src={selectedImg 
                  ? URL.createObjectURL(selectedImg) 
                  : authUser?.profilePic || assets.avatar_icon} 
                alt="Profile" 
              />
              <div className='absolute -bottom-1 -right-1 bg-violet-600 p-1 rounded-full'>
                <img src={assets.upload_icon} alt="Upload" className='w-5 h-5' />
              </div>
            </div>
            <span className='text-sm'>Click to change photo</span>
          </label>
          
          <div className='flex flex-col gap-4'>
            <div>
              <label htmlFor='fullName' className='block text-sm font-medium mb-1'>Full Name</label>
              <input
                id='fullName'
                type='text'
                value={name}
                onChange={(e) => setName(e.target.value)}
                className='w-full bg-gray-700 bg-opacity-50 border border-gray-600 rounded-md p-2 text-white focus:outline-none focus:ring-2 focus:ring-violet-500'
                required
              />
            </div>
            
            <div>
              <label htmlFor='bio' className='block text-sm font-medium mb-1'>Bio</label>
              <textarea
                id='bio'
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className='w-full bg-gray-700 bg-opacity-50 border border-gray-600 rounded-md p-2 text-white focus:outline-none focus:ring-2 focus:ring-violet-500 min-h-[100px]'
                rows='3'
              />
            </div>
            
            <div className='flex flex-col gap-3 mt-4'>
              <button 
                type='submit' 
                className='bg-gradient-to-r from-purple-500 to-violet-600 text-white py-2 px-4 rounded-md hover:opacity-90 transition-all w-full font-medium'
              >
                Save Changes
              </button>
              
              <div className='border-t border-gray-600 my-2'></div>
              
              <div className='text-center'>
                <button 
                  type='button' 
                  onClick={async () => {
                    if (window.confirm('Are you sure you want to delete your account? This action is permanent and cannot be undone.')) {
                      const success = await deleteAccount();
                      if (success) {
                        navigate('/login');
                      }
                    }
                  }}
                  className='bg-red-600 text-white py-2 px-4 rounded-md hover:bg-red-700 transition-all w-full text-sm font-medium'
                >
                  Delete My Account
                </button>
                <p className='text-red-400 text-xs mt-2'>
                  Warning: This will permanently delete your account and all associated data.
                </p>
              </div>
            </div>
          </div>
        </form>
        <div className='relative mx-10 max-sm:mt-10'>
          <img 
            className='w-44 h-44 rounded-full object-cover border-4 border-violet-500' 
            src={selectedImg 
              ? URL.createObjectURL(selectedImg) 
              : authUser?.profilePic || assets.avatar_icon} 
            alt='Profile Preview' 
          />
          {!selectedImg && !authUser?.profilePic && (
            <div className='absolute inset-0 flex items-center justify-center bg-gray-800 bg-opacity-60 rounded-full'>
              <img src={assets.avatar_icon} alt='' className='w-20 h-20 opacity-50' />
            </div>
          )}
        </div>
      </div>

    </div>
  )
}

export default ProfilePage

