import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import api from '../api/axios';

export default function AddMealModal({ isOpen, onClose, onMealAdded }) {
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [selectedFood, setSelectedFood] = useState(null);
  const [mealData, setMealData] = useState({
    mealType: 'breakfast',
    quantity: 1,
    calories: '',
    protein: '',
    carbs: '',
    fat: ''
  });
  const [isCustomEntry, setIsCustomEntry] = useState(false);

  useEffect(() => {
    if (searchQuery.length >= 2) {
      const timeoutId = setTimeout(() => {
        searchFoods();
      }, 300);
      return () => clearTimeout(timeoutId);
    } else {
      setSearchResults([]);
    }
  }, [searchQuery]);

  const searchFoods = async () => {
    try {
      setSearchLoading(true);
      const response = await api.get(`/foods/search?q=${encodeURIComponent(searchQuery)}`);
      setSearchResults(response.data.data || []);
    } catch (error) {
      console.error('Food search error:', error);
      setSearchResults([]);
    } finally {
      setSearchLoading(false);
    }
  };

  const selectFood = (food) => {
    setSelectedFood(food);
    setSearchQuery(food.name);
    setMealData(prev => ({
      ...prev,
      calories: food.calories,
      protein: food.protein,
      carbs: food.carbs,
      fat: food.fat
    }));
    setSearchResults([]);
    setIsCustomEntry(false);
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setMealData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSearchChange = (e) => {
    const value = e.target.value;
    setSearchQuery(value);
    setIsCustomEntry(true);
    setSelectedFood(null);
  };

  const calculateNutrition = () => {
    if (!selectedFood) return mealData;
    
    const quantity = parseFloat(mealData.quantity) || 1;
    return {
      calories: Math.round(selectedFood.calories * quantity),
      protein: Math.round(selectedFood.protein * quantity * 10) / 10,
      carbs: Math.round(selectedFood.carbs * quantity * 10) / 10,
      fat: Math.round(selectedFood.fat * quantity * 10) / 10
    };
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!searchQuery.trim()) {
      toast.error('Please enter a food name');
      return;
    }

    const nutrition = calculateNutrition();
    
    if (!nutrition.calories || nutrition.calories <= 0) {
      toast.error('Please enter valid nutrition information');
      return;
    }

    try {
      setLoading(true);
      
      await api.post('/meals', {
        mealType: mealData.mealType,
        foodName: searchQuery,
        calories: nutrition.calories,
        protein: nutrition.protein,
        carbs: nutrition.carbs,
        fat: nutrition.fat
      });

      toast.success('Meal added successfully');
      
      // Reset form
      setSearchQuery('');
      setSelectedFood(null);
      setMealData({
        mealType: 'breakfast',
        quantity: 1,
        calories: '',
        protein: '',
        carbs: '',
        fat: ''
      });
      setIsCustomEntry(false);
      
      // Notify parent and close modal
      if (onMealAdded) onMealAdded();
      onClose();
      
      // Dispatch global update event
      window.dispatchEvent(new CustomEvent('dataUpdated'));
      
    } catch (error) {
      console.error('Add meal error:', error);
      toast.error('Failed to add meal');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  const nutrition = calculateNutrition();

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <div className="bg-slate-900/95 backdrop-blur-lg border border-white/20 rounded-2xl p-6 max-w-md w-full max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-bold text-white">Add Meal</h2>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white hover:bg-white/10 rounded-lg transition-colors duration-200"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Meal Type */}
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">
              Meal Type
            </label>
            <select
              name="mealType"
              value={mealData.mealType}
              onChange={handleInputChange}
              className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="breakfast">Breakfast</option>
              <option value="lunch">Lunch</option>
              <option value="dinner">Dinner</option>
              <option value="snack">Snack</option>
            </select>
          </div>

          {/* Food Search */}
          <div className="relative">
            <label className="block text-sm font-medium text-slate-300 mb-2">
              Search Food
            </label>
            <input
              type="text"
              value={searchQuery}
              onChange={handleSearchChange}
              placeholder="Search for chicken, rice, apple..."
              className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            
            {/* Search Results Dropdown */}
            {searchResults.length > 0 && (
              <div className="absolute z-10 w-full mt-1 bg-slate-800/95 backdrop-blur-lg border border-white/20 rounded-lg shadow-lg max-h-60 overflow-y-auto">
                {searchLoading ? (
                  <div className="p-4 text-center">
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin mx-auto" />
                  </div>
                ) : (
                  searchResults.map((food, index) => (
                    <button
                      key={index}
                      type="button"
                      onClick={() => selectFood(food)}
                      className="w-full p-3 text-left hover:bg-white/10 transition-colors duration-200 border-b border-white/10 last:border-b-0"
                    >
                      <div className="flex justify-between items-start">
                        <div>
                          <div className="font-medium text-white">{food.name}</div>
                          <div className="text-sm text-slate-400">{food.category}</div>
                        </div>
                        <div className="text-right">
                          <div className="text-sm font-medium text-blue-400">{food.calories} cal</div>
                          <div className="text-xs text-slate-400">{food.serving}</div>
                        </div>
                      </div>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>

          {/* Quantity */}
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">
              Quantity
            </label>
            <input
              type="number"
              name="quantity"
              value={mealData.quantity}
              onChange={handleInputChange}
              step="0.1"
              min="0.1"
              className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          {/* Custom Nutrition (when no food selected or custom entry) */}
          {(isCustomEntry || !selectedFood) && (
            <div className="space-y-4">
              <div className="text-sm text-slate-400 mb-2">
                Or enter nutrition information manually:
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    Calories
                  </label>
                  <input
                    type="number"
                    name="calories"
                    value={mealData.calories}
                    onChange={handleInputChange}
                    step="0.1"
                    min="0"
                    className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    Protein (g)
                  </label>
                  <input
                    type="number"
                    name="protein"
                    value={mealData.protein}
                    onChange={handleInputChange}
                    step="0.1"
                    min="0"
                    className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    Carbs (g)
                  </label>
                  <input
                    type="number"
                    name="carbs"
                    value={mealData.carbs}
                    onChange={handleInputChange}
                    step="0.1"
                    min="0"
                    className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    Fat (g)
                  </label>
                  <input
                    type="number"
                    name="fat"
                    value={mealData.fat}
                    onChange={handleInputChange}
                    step="0.1"
                    min="0"
                    className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Nutrition Preview */}
          {selectedFood && (
            <div className="p-4 bg-blue-500/20 border border-blue-500/30 rounded-lg">
              <div className="text-sm font-medium text-blue-400 mb-2">Nutrition Preview</div>
              <div className="grid grid-cols-4 gap-4 text-center">
                <div>
                  <div className="text-lg font-bold text-white">{nutrition.calories}</div>
                  <div className="text-xs text-slate-400">Calories</div>
                </div>
                <div>
                  <div className="text-lg font-bold text-white">{nutrition.protein}g</div>
                  <div className="text-xs text-slate-400">Protein</div>
                </div>
                <div>
                  <div className="text-lg font-bold text-white">{nutrition.carbs}g</div>
                  <div className="text-xs text-slate-400">Carbs</div>
                </div>
                <div>
                  <div className="text-lg font-bold text-white">{nutrition.fat}g</div>
                  <div className="text-xs text-slate-400">Fat</div>
                </div>
              </div>
            </div>
          )}

          {/* Submit Buttons */}
          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-3 px-4 bg-white/10 hover:bg-white/20 text-white font-medium rounded-lg transition-colors duration-200"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 py-3 px-4 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-600/50 text-white font-medium rounded-lg transition-colors duration-200 flex items-center justify-center"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                'Add Meal'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}