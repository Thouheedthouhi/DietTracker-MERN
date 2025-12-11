import { Droplets } from 'lucide-react';

export default function WaterGlasses({ totalGlasses = 0, goal = 8, onGlassClick }) {
  const glasses = Array.from({ length: goal }, (_, i) => i);

  return (
    <div className="flex flex-col items-center">
      <div className="grid grid-cols-4 gap-3 mb-4">
        {glasses.map((glassIndex) => (
          <button
            key={glassIndex}
            onClick={() => onGlassClick && onGlassClick(glassIndex + 1)}
            className={`w-12 h-12 rounded-lg flex items-center justify-center transition-all duration-300 ${
              glassIndex < totalGlasses
                ? 'bg-blue-500 text-white shadow-lg transform scale-105'
                : 'bg-gray-200 dark:bg-gray-700 text-gray-400 hover:bg-gray-300 dark:hover:bg-gray-600'
            }`}
            aria-label={`Glass ${glassIndex + 1}`}
          >
            <Droplets className="w-6 h-6" />
          </button>
        ))}
      </div>
      <p className="text-lg font-semibold text-gray-700 dark:text-gray-300">
        {totalGlasses} of {goal} glasses
      </p>
    </div>
  );
}