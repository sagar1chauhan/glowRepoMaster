import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Flame, User, Trophy } from 'lucide-react';
import ProgressCard from '../components/ProgressCard';
import SuccessStoryCard from '../components/SuccessStoryCard';
import WaterTracker from '../components/WaterTracker';
import DietPlanSection from '../components/DietPlanSection';
import BMICalculator from '../components/BMICalculator';
import Logo from '../components/Logo';
import {
  memberApi,
  getMemberToken,
  getStoredMember,
  MEMBER_USER_KEY,
} from '../api/memberApi';
import type {
  MemberProfile,
  MemberStats,
  TrainerStory,
} from '../types/member.types';

const Home: React.FC = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState<MemberStats>({
    totalMembers: 0,
    activeMembers: 0,
    todayAttendance: 0,
    activeInGym: 0,
    activeTrainers: 0,
    userStatus: { isPresent: false, type: null },
  });
  const [stories, setStories] = useState<TrainerStory[]>([]);
  const [userData, setUserData] = useState<MemberProfile | null>(() =>
    getStoredMember(),
  );

  const userName = userData
    ? `${userData.firstName} ${userData.lastName}`.trim()
    : 'Guest';

  const isProfileIncomplete = Boolean(
    userData && (!userData.weight || !userData.height || !userData.age),
  );

  useEffect(() => {
    if (!getMemberToken()) return;

    const loadAll = async () => {
      try {
        const [profileRes, statsRes, storiesRes] = await Promise.allSettled([
          memberApi.getProfile(),
          memberApi.getStats(),
          memberApi.getTrainerStories(),
        ]);

        if (profileRes.status === 'fulfilled') {
          setUserData(profileRes.value);
          localStorage.setItem(MEMBER_USER_KEY, JSON.stringify(profileRes.value));
        }
        if (statsRes.status === 'fulfilled') {
          setStats(statsRes.value);
        }
        if (storiesRes.status === 'fulfilled') {
          setStories(storiesRes.value);
        }
      } catch (err) {
        console.error('Error loading member home:', err);
      }
    };

    loadAll();
  }, []);

  return (
    <div className="flex flex-col">
      {isProfileIncomplete && (
        <div className="mx-4 mt-4 mb-2 bg-gradient-to-r from-orange-500/20 to-red-500/20 border border-orange-500/50 rounded-2xl p-4 flex items-start gap-3">
          <div className="w-10 h-10 rounded-full bg-orange-500/20 flex items-center justify-center flex-shrink-0">
            <User size={20} className="text-orange-400" />
          </div>
          <div className="flex-1">
            <h4 className="text-white font-bold text-sm mb-1">
              Complete Your Profile
            </h4>
            <p className="text-gray-300 text-xs mb-2">
              Add your weight, height &amp; age to unlock personalized features
            </p>
            <button
              onClick={() => navigate('/member/profile')}
              className="text-xs font-bold text-orange-400 hover:text-orange-300 transition-colors"
            >
              Complete Now →
            </button>
          </div>
        </div>
      )}

      <div className="bg-[#1A1F2B] dark:bg-[#0D1117] text-white pt-8 px-6 pb-24 rounded-b-[2.5rem] relative transition-colors duration-300">
        <div className="flex justify-between items-center mb-4">
          <div className="w-14 h-14 rounded-full border-2 border-white/20 overflow-hidden bg-white flex items-center justify-center p-1">
            <Logo className="w-10 h-10" />
          </div>

          <button
            onClick={() => navigate('/member/profile')}
            className="w-10 h-10 rounded-full overflow-hidden border border-white/20 bg-white/5 flex items-center justify-center"
          >
            {userData?.photo ? (
              <img
                src={userData.photo}
                alt="User"
                className="w-full h-full object-cover"
              />
            ) : (
              <User size={20} className="text-emerald-400" />
            )}
          </button>
        </div>

        <div className="mb-5 flex justify-between items-end">
          <div>
            <h3 className="text-gray-400 text-xs font-medium opacity-80 mb-0.5">
              Welcome back
            </h3>
            <h1 className="text-2xl font-bold tracking-tight text-white">
              {userName}
            </h1>
          </div>
          {stats.userStatus.isPresent && (
            <div
              className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest border ${
                stats.userStatus.isSessionActive
                  ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-400'
                  : 'bg-blue-500/20 border-blue-500/50 text-blue-400'
              }`}
            >
              {stats.userStatus.isSessionActive
                ? '• Active Session'
                : '• Session Done'}
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide pb-2 w-full max-w-full">
          <div className="flex-shrink-0 flex items-center gap-1.5 bg-[#252A36] px-3 py-2 rounded-xl border border-white/5 shadow-sm">
            <Flame size={10} className="text-orange-500 fill-orange-500 animate-pulse" />
            <span className="text-[9px] text-gray-300 font-bold uppercase tracking-wider whitespace-nowrap">
              Active in Gym:{' '}
              <span className="text-white">{stats.activeInGym}</span>
            </span>
          </div>

          {stats.activeTrainers > 0 && (
            <div className="flex-shrink-0 flex items-center gap-1.5 bg-[#252A36] px-3 py-2 rounded-xl border border-white/5 shadow-sm">
              <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-[9px] text-gray-300 font-bold uppercase tracking-wider whitespace-nowrap">
                Trainers Active:{' '}
                <span className="text-white">{stats.activeTrainers}</span>
              </span>
            </div>
          )}
        </div>
      </div>

      <div className="px-5 -mt-16 mb-6">
        <ProgressCard />
      </div>

      <div className="px-5">
        <BMICalculator />
      </div>

      {stories.length > 0 && (
        <div className="px-5 mt-6 mb-8">
          <div className="flex items-center justify-between mb-5 px-1">
            <h2 className="text-xl font-black text-gray-900 dark:text-white transition-colors duration-300 flex items-center gap-2">
              <Trophy size={20} className="text-amber-500" />
              Transformation Lab
            </h2>
            <div className="flex items-center gap-2 bg-emerald-500/10 px-3 py-1 rounded-full border border-emerald-500/20">
              <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-[10px] font-black text-emerald-600 dark:text-emerald-400 uppercase tracking-widest">
                Live News
              </span>
            </div>
          </div>

          <div className="flex gap-4 overflow-x-auto pb-4 -mx-5 px-5 scrollbar-hide snap-x snap-mandatory">
            {stories.map((story) => (
              <div key={story._id} className="w-[88%] flex-shrink-0 snap-center">
                <SuccessStoryCard story={story} />
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="px-5">
        <DietPlanSection />
        <div className="mt-6">
          <WaterTracker />
        </div>
      </div>
    </div>
  );
};

export default Home;
