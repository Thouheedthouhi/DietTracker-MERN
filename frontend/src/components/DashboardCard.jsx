import { useState, useEffect } from 'react';

export default function DashboardCard({ 
  title, 
  value, 
  unit, 
  target, 
  icon, 
  gradient, 
  progress, 
  trend,
  trendIcon,
  loading = false,
  children 
}) {
  const [animatedValue, setAnimatedValue] = useState(0);
  const [animatedProgress, setAnimatedProgress] = useState(0);

  useEffect(() => {
    if (!loading && value !== undefined) {
      const timer = setTimeout(() => {
        setAnimatedValue(value);
        setAnimatedProgress(progress || 0);
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [value, progress, loading]);

  if (loading) {
    return (
      <div className="bg-white/10 backdrop-blur-lg border border-white/20 rounded-2xl p-6 animate-pulse">
        <div className="flex items-center justify-between mb-4">
          <div className="w-12 h-12 bg-white/10 rounded-xl"></div>
          <div className="w-8 h-4 bg-white/10 rounded"></div>
        </div>
        <div className="space-y-2">
          <div className="w-20 h-8 bg-white/10 rounded"></div>
          <div className="w-32 h-4 bg-white/10 rounded"></div>
        </div>
        <div className="mt-4 w-full h-2 bg-white/10 rounded-full"></div>
      </div>
    );
  }

  return (
    <div className="bg-white/10 backdrop-blur-lg border border-white/20 rounded-2xl p-6 hover:bg-white/15 transition-all duration-300 hover:scale-105 hover:shadow-2xl hover:shadow-white/10 group">
      <div className="flex items-center justify-between mb-4">
        <div className={`w-12 h-12 ${gradient} rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform duration-300`}>
          {icon}
        </div>
        <div className="flex items-center space-x-2">
          {trendIcon && (
            <div className="transition-transform duration-300 group-hover:scale-110">
              {trendIcon}
            </div>
          )}
          {progress !== undefined && (
            <span className="text-xs text-slate-400 font-medium">
              {Math.round(animatedProgress)}%
            </span>
          )}
        </div>
      </div>
      
      <div className="space-y-1">
        <div className="flex items-baseline space-x-2">
          <p className="text-3xl font-bold text-white transition-all duration-500">
            {typeof animatedValue === 'number' ? 
              animatedValue.toLocaleString() : 
              animatedValue
            }
            {unit && <span className="text-lg text-slate-300 ml-1">{unit}</span>}
          </p>
        </div>
        <p className="text-sm text-slate-400">
          {target ? `of ${target.toLocaleString()}${unit ? ` ${unit}` : ''} ${title.toLowerCase()}` : title}
        </p>
      </div>
      
      {progress !== undefined && (
        <div className="mt-4 w-full bg-white/10 rounded-full h-2 overflow-hidden">
          <div 
            className={`h-2 rounded-full transition-all duration-1000 ease-out ${gradient.replace('bg-gradient-to-br', 'bg-gradient-to-r')}`}
            style={{ width: `${Math.min(animatedProgress, 100)}%` }}
          />
        </div>
      )}
      
      {children && (
        <div className="mt-4">
          {children}
        </div>
      )}
    </div>
  );
}