import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ChevronLeft,
  Scale,
  LogOut,
  Moon,
  Image as ImageIcon,
  ChevronRight,
  Trash2,
} from 'lucide-react';
import { useTheme } from '../../../context/ThemeContext';
import { memberApi } from '../api/memberApi';

const Settings: React.FC = () => {
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const isDarkMode = theme === 'dark';

  const [units, setUnits] = useState<'Metric' | 'Imperial'>('Metric');
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDeleteAccount = async () => {
    if (
      !window.confirm(
        'Are you SURE you want to delete your account? This action is PERMANENT.',
      )
    ) {
      return;
    }
    setIsDeleting(true);
    try {
      await memberApi.deleteAccount();
      await memberApi.logout();
      navigate('/member/login');
    } catch (error: any) {
      alert(error.response?.data?.message || 'Failed to delete account');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-gray-50 dark:bg-[#121212] min-h-screen transition-colors duration-300">
      <div className="bg-white dark:bg-[#1A1F2B] pt-8 px-6 pb-6 shadow-sm sticky top-0 z-10 flex items-center justify-between transition-colors duration-300">
        <button
          onClick={() => navigate('/member/profile')}
          className="p-2 -ml-2 rounded-full hover:bg-gray-100 transition-colors"
        >
          <ChevronLeft size={24} className="text-gray-900 dark:text-white" />
        </button>
        <h1 className="text-xl font-bold text-gray-900 dark:text-white absolute left-1/2 -translate-x-1/2">
          Settings
        </h1>
        <div className="w-8" />
      </div>

      <div className="p-6 space-y-6 pb-24">
        <div>
          <h2 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3 ml-2">
            Preferences
          </h2>
          <div className="bg-white dark:bg-[#1A1F2B] rounded-[1.5rem] shadow-sm border border-gray-100 dark:border-gray-800 overflow-hidden">
            <div className="flex items-center justify-between p-4 border-b border-gray-50 dark:border-gray-800">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-orange-100 flex items-center justify-center text-orange-600">
                  <Scale size={16} />
                </div>
                <span className="font-bold text-gray-700 dark:text-gray-200 text-sm">
                  Units
                </span>
              </div>
              <button
                onClick={() =>
                  setUnits(units === 'Metric' ? 'Imperial' : 'Metric')
                }
                className="bg-gray-100 dark:bg-gray-800 px-3 py-1.5 rounded-lg text-xs font-bold text-gray-600 dark:text-gray-300"
              >
                {units}
              </button>
            </div>

            <button
              onClick={toggleTheme}
              className="w-full flex items-center justify-between p-4 border-b border-gray-50 dark:border-gray-800"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-purple-100 flex items-center justify-center text-purple-600">
                  <Moon size={16} />
                </div>
                <span className="font-bold text-gray-700 dark:text-gray-200 text-sm">
                  Dark Mode
                </span>
              </div>
              <div
                className={`w-11 h-6 rounded-full p-1 transition-colors duration-300 ${
                  isDarkMode ? 'bg-emerald-500' : 'bg-gray-200'
                }`}
              >
                <div
                  className={`w-4 h-4 rounded-full bg-white shadow transform transition-transform ${
                    isDarkMode ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </div>
            </button>

            <button
              onClick={() => navigate('/member/stories')}
              className="w-full flex items-center justify-between p-4"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600">
                  <ImageIcon size={16} />
                </div>
                <span className="font-bold text-gray-700 dark:text-gray-200 text-sm">
                  Transformation Stories
                </span>
              </div>
              <ChevronRight size={18} className="text-gray-400" />
            </button>
          </div>
        </div>

        <div>
          <h2 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3 ml-2">
            Account
          </h2>
          <div className="bg-white dark:bg-[#1A1F2B] rounded-[1.5rem] shadow-sm border border-gray-100 dark:border-gray-800 overflow-hidden">
            <button
              onClick={async () => {
                await memberApi.logout();
                navigate('/member/login');
              }}
              className="w-full flex items-center justify-between p-4 border-b border-gray-50 dark:border-gray-800 text-red-500"
            >
              <div className="flex items-center gap-3">
                <LogOut size={18} />
                <span className="font-bold text-sm">Log Out</span>
              </div>
              <ChevronRight size={18} />
            </button>

            <button
              onClick={handleDeleteAccount}
              disabled={isDeleting}
              className="w-full flex items-center justify-between p-4 text-red-600"
            >
              <div className="flex items-center gap-3">
                <Trash2 size={18} />
                <span className="font-bold text-sm">
                  {isDeleting ? 'Deleting...' : 'Delete Account'}
                </span>
              </div>
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Settings;
