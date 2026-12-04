import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Flame,
  Star,
  Calendar,
  Dumbbell,
  Heart,
  ChevronLeft,
  CheckCircle,
} from 'lucide-react';

const Achievements: React.FC = () => {
  const navigate = useNavigate();
  const [selectedCategory, setSelectedCategory] = useState('All');

  const categories = ['All', 'Workouts', 'Streaks'];
  const achievements = [
    {
      id: 1,
      title: 'First Step',
      description: 'Complete your first workout',
      icon: Dumbbell,
      category: 'Workouts',
      points: 50,
      unlocked: true,
    },
    {
      id: 2,
      title: 'Week Warrior',
      description: 'Maintain a 7-day workout streak',
      icon: Flame,
      category: 'Streaks',
      points: 200,
      unlocked: true,
    },
    {
      id: 3,
      title: 'Early Bird',
      description: 'Complete 5 morning workouts',
      icon: Star,
      category: 'Workouts',
      points: 150,
      unlocked: true,
    },
    {
      id: 4,
      title: 'Cardio King',
      description: 'Complete 10 cardio sessions',
      icon: Heart,
      category: 'Workouts',
      points: 200,
      unlocked: false,
    },
    {
      id: 5,
      title: 'Consistency Champion',
      description: 'Log workouts for 30 days',
      icon: Calendar,
      category: 'Streaks',
      points: 500,
      unlocked: false,
    },
  ];

  const filtered =
    selectedCategory === 'All'
      ? achievements
      : achievements.filter((a) => a.category === selectedCategory);

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-[#121212] pb-24 max-w-md mx-auto">
      <div className="bg-[#1A1F2B] dark:bg-[#0D1117] text-white pt-8 px-6 pb-6">
        <div className="flex items-center gap-4 mb-4">
          <button
            onClick={() => navigate(-1)}
            className="p-2 -ml-2 rounded-full hover:bg-white/10"
          >
            <ChevronLeft size={24} />
          </button>
          <h1 className="text-xl font-bold">Achievements</h1>
        </div>
        <div className="flex gap-2">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-4 py-1.5 rounded-full text-xs font-bold ${
                selectedCategory === cat
                  ? 'bg-emerald-500 text-white'
                  : 'bg-white/10 text-gray-300'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="p-5 space-y-3">
        {filtered.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.id}
              className="bg-white dark:bg-[#1A1F2B] p-4 rounded-2xl border border-gray-100 dark:border-gray-800 flex items-center gap-4"
            >
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
                <Icon size={22} />
              </div>
              <div className="flex-1">
                <h3 className="font-bold text-gray-900 dark:text-white text-sm">
                  {item.title}
                </h3>
                <p className="text-xs text-gray-500">{item.description}</p>
              </div>
              {item.unlocked && (
                <CheckCircle size={20} className="text-emerald-500" />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default Achievements;
