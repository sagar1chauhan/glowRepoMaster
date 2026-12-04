import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Grid, Clock, Crown, ArrowRight } from 'lucide-react';
import { memberApi } from '../api/memberApi';
import type { WorkoutStatsResponse } from '../types/member.types';

const ProgressCard: React.FC = () => {
  const navigate = useNavigate();
  const [progress, setProgress] = useState(0);
  const [stats, setStats] = useState<WorkoutStatsResponse>({
    progress: 0,
    completions: 0,
    target: 5,
    todayType: 'Cardio',
    activeWorkoutId: null,
  });

  const fetchStats = async () => {
    try {
      const data = await memberApi.getWorkoutStats();
      setStats(data);
      setProgress(data.progress);
    } catch (err) {
      console.error('Error fetching progress:', err);
    }
  };

  useEffect(() => {
    fetchStats();
    const handleCompletion = () => fetchStats();
    window.addEventListener('workoutCompleted', handleCompletion);
    return () => window.removeEventListener('workoutCompleted', handleCompletion);
  }, []);

  return (
    <div className="bg-white dark:bg-[#1A1F2B] rounded-[2rem] p-4 shadow-xl relative overflow-hidden transition-colors duration-300">
      <div className="flex justify-between items-start mb-2">
        <div className="flex flex-col">
          <div className="flex items-center gap-2 mb-1">
            <h2 className="text-sm font-bold text-gray-800 dark:text-white">
              Progress
            </h2>
            <div className="p-1 bg-gray-100 dark:bg-gray-800 rounded-md transition-colors duration-300">
              <Grid size={12} className="text-gray-500" />
            </div>
          </div>
          <span className="bg-[#10B981] text-white px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wide w-fit mb-1 shadow-sm">
            {stats.todayType}
          </span>
          <h3 className="text-xl font-extrabold text-gray-900 dark:text-white mb-2 leading-tight">
            Weekly
            <br />
            Goal
          </h3>

          <div className="flex items-center gap-3 text-gray-500 text-xs">
            <div className="flex items-center gap-1 font-medium">
              <Clock size={12} />
              <span>
                {stats.completions} of {stats.target}
              </span>
            </div>
            <div className="flex items-center gap-1 font-medium">
              <Crown size={12} />
              <span>Done</span>
            </div>
          </div>
        </div>

        <div className="relative w-20 h-20 flex items-center justify-center">
          <div className="absolute inset-0 bg-emerald-400 opacity-20 rounded-2xl -rotate-12 translate-x-1" />
          <div className="relative z-10 w-full h-full bg-emerald-400 rounded-2xl flex items-center justify-center overflow-hidden">
            <svg className="w-16 h-16 transform -rotate-90">
              <circle
                cx="32"
                cy="32"
                r="28"
                stroke="rgba(0,0,0,0.1)"
                strokeWidth="6"
                fill="transparent"
              />
              <circle
                cx="32"
                cy="32"
                r="28"
                stroke="currentColor"
                strokeWidth="6"
                fill="transparent"
                strokeDasharray={2 * Math.PI * 28}
                strokeDashoffset={2 * Math.PI * 28 * (1 - progress / 100)}
                strokeLinecap="round"
                className="text-[#FFBCB0] transition-all duration-1000 ease-out"
              />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center flex-col">
              <span className="text-base font-bold text-gray-900">
                {Math.round(progress)}%
              </span>
            </div>
          </div>
        </div>
      </div>

      <button
        onClick={() => {
          if (stats.activeWorkoutId) {
            navigate(`/member/workout-details/${stats.activeWorkoutId}`);
          } else {
            navigate('/member/workouts');
          }
        }}
        className="w-full py-2 px-3 bg-gray-50 dark:bg-white/5 hover:bg-gray-100 dark:hover:bg-white/10 rounded-xl flex items-center justify-between text-xs font-bold text-gray-700 dark:text-gray-300 transition-colors"
      >
        <span>View Today&apos;s Routine</span>
        <ArrowRight size={14} className="text-emerald-500" />
      </button>
    </div>
  );
};

export default ProgressCard;
