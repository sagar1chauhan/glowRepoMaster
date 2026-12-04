import React, { useState, useEffect } from 'react';
import { Ruler, Weight as WeightIcon, Activity } from 'lucide-react';
import { getStoredMember } from '../api/memberApi';

const BMICalculator: React.FC = () => {
  const parsedData = getStoredMember();

  const [weight, setWeight] = useState<string>(
    parsedData?.weight ? String(parsedData.weight) : '',
  );
  const [height, setHeight] = useState<string>(
    parsedData?.height ? String(parsedData.height) : '',
  );
  const [bmi, setBmi] = useState<string | null>(null);
  const [category, setCategory] = useState<{
    label: string;
    color: string;
    bg: string;
  } | null>(null);

  const calculate = (wVal: string, hVal: string) => {
    const w = parseFloat(wVal);
    const h = parseFloat(hVal);
    if (h > 0 && w > 0) {
      const hMeter = h / 100;
      const val = w / (hMeter * hMeter);
      setBmi(val.toFixed(1));

      if (val < 18.5)
        setCategory({ label: 'Underweight', color: '#3b82f6', bg: 'bg-blue-500/10' });
      else if (val < 25)
        setCategory({ label: 'Healthy', color: '#10b981', bg: 'bg-emerald-500/10' });
      else if (val < 30)
        setCategory({ label: 'Overweight', color: '#f59e0b', bg: 'bg-orange-500/10' });
      else setCategory({ label: 'Obese', color: '#ef4444', bg: 'bg-red-500/10' });
    } else {
      setBmi(null);
      setCategory(null);
    }
  };

  useEffect(() => {
    if (weight && height) {
      calculate(weight, height);
    } else {
      setBmi(null);
      setCategory(null);
    }
  }, [weight, height]);

  const getIndicatorPosition = () => {
    if (!bmi) return 0;
    const val = parseFloat(bmi);
    const min = 15;
    const max = 40;
    const pos = ((val - min) / (max - min)) * 100;
    return Math.min(Math.max(pos, 0), 100);
  };

  return (
    <div className="bg-white dark:bg-[#1A1F2B] rounded-[2rem] p-6 shadow-xl border border-gray-100 dark:border-gray-800 transition-all duration-300 mb-6 group">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-2xl bg-emerald-500/10 text-emerald-500 group-hover:scale-110 transition-transform">
            <Activity size={24} />
          </div>
          <div>
            <h3 className="text-lg font-black text-gray-900 dark:text-white leading-none mb-1 uppercase tracking-tight">
              BMI Calculator
            </h3>
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">
              Track your fitness index
            </p>
          </div>
        </div>
        {bmi && category && (
          <div className={`px-4 py-2 rounded-2xl ${category.bg} flex flex-col items-end`}>
            <span className="text-2xl font-black" style={{ color: category.color }}>
              {bmi}
            </span>
            <span
              className="text-[9px] font-black uppercase tracking-tighter"
              style={{ color: category.color }}
            >
              {category.label}
            </span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-4 mb-6">
        <div className="space-y-2">
          <div className="flex items-center justify-between px-1">
            <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">
              Weight (kg)
            </label>
            <WeightIcon size={12} className="text-gray-300" />
          </div>
          <input
            type="number"
            value={weight}
            onChange={(e) => setWeight(e.target.value)}
            placeholder="75"
            className="w-full bg-gray-50/50 dark:bg-white/5 border border-gray-100 dark:border-white/10 rounded-2xl px-5 py-3.5 text-sm font-black text-gray-900 dark:text-white outline-none focus:border-emerald-500 transition-all"
          />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between px-1">
            <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">
              Height (cm)
            </label>
            <Ruler size={12} className="text-gray-300" />
          </div>
          <input
            type="number"
            value={height}
            onChange={(e) => setHeight(e.target.value)}
            placeholder="178"
            className="w-full bg-gray-50/50 dark:bg-white/5 border border-gray-100 dark:border-white/10 rounded-2xl px-5 py-3.5 text-sm font-black text-gray-900 dark:text-white outline-none focus:border-emerald-500 transition-all"
          />
        </div>
      </div>

      <div className="space-y-3">
        <div className="relative h-2.5 w-full bg-gradient-to-r from-blue-500 via-emerald-500 via-orange-500 to-red-500 rounded-full overflow-visible">
          {bmi && (
            <div
              className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-5 h-5 bg-white dark:bg-[#1A1F2B] rounded-full border-4 border-gray-900 dark:border-white shadow-lg transition-all duration-500 z-10"
              style={{ left: `${getIndicatorPosition()}%` }}
            />
          )}
        </div>
        <div className="flex justify-between text-[8px] font-black text-gray-400 uppercase tracking-widest px-1">
          <span>Underweight (&lt;18.5)</span>
          <span>Normal (18.5-25)</span>
          <span>Overweight (&gt;25)</span>
        </div>
      </div>
    </div>
  );
};

export default BMICalculator;
