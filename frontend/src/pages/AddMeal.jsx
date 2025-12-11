import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import toast from 'react-hot-toast';
import { foodCategories, searchFoods } from '../data/indianFoods';

export default function AddMeal() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [mealType, setMealType] = useState('breakfast');
  const [foods, setFoods] = useState([]);
  const [currentFood, setCurrentFood] = useState({
    foodName: '',
    calories: '',
    protein: '',
    carbs: '',
    fat: '',
    quantity: 1,
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [showDropdown, setShowDropdown] = useState(false);
  const [isManualEntry, setIsManualEntry] = useState(false);

  const filteredFoods = searchFoods(searchQuery, selectedCategory);

  const handleCurrentFoodChange = (e) => {
    const { name, value } = e.target;
    setCurrentFood(prev => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSearchChange = (e) => {
    const value = e.target.value;
    setSearchQuery(value);
    setCurrentFood(prev => ({ ...prev, foodName: value }));
    setShowDropdown(true);
    setIsManualEntry(true);
  };

  const selectFood = (food) => {
    setCurrentFood({
      ...currentFood,
      foodName: food.name,
      calories: food.calories,
      protein: food.protein,
      carbs: food.carbs,
      fat: food.fat,
    });
    setSearchQuery(food.name);
    setShowDropdown(false);
    setIsManualEntry(false);
    toast.success(`${food.name} selected!`);
  };

  const addFoodToMeal = () => {
    // Validation
    if (!currentFood.foodName.trim()) {
      toast.error('Food name is required');
      return;
    }

    if (!currentFood.calories || currentFood.calories < 0) {
      toast.error('Valid calories are required');
      return;
    }

    if (!currentFood.protein || currentFood.protein < 0) {
      toast.error('Valid protein is required');
      return;
    }

    if (!currentFood.carbs || currentFood.carbs < 0) {
      toast.error('Valid carbs are required');
      return;
    }

    if (!currentFood.fat || currentFood.fat < 0) {
      toast.error('Valid fat is required');
      return;
    }

    if (!currentFood.quantity || currentFood.quantity < 0.1) {
      toast.error('Valid quantity is required');
      return;
    }

    const quantity = parseFloat(currentFood.quantity);
    const foodToAdd = {
      id: Date.now(),
      foodName: currentFood.foodName,
      calories: Math.round(parseFloat(currentFood.calories) * quantity),
      protein: Math.round(parseFloat(currentFood.protein) * quantity * 10) / 10,
      carbs: Math.round(parseFloat(currentFood.carbs) * quantity * 10) / 10,
      fat: Math.round(parseFloat(currentFood.fat) * quantity * 10) / 10,
      quantity: quantity,
      baseCalories: parseFloat(currentFood.calories),
      baseProtein: parseFloat(currentFood.protein),
      baseCarbs: parseFloat(currentFood.carbs),
      baseFat: parseFloat(currentFood.fat),
    };

    setFoods(prev => [...prev, foodToAdd]);
    
    // Reset current food form
    setCurrentFood({
      foodName: '',
      calories: '',
      protein: '',
      carbs: '',
      fat: '',
      quantity: 1,
    });
    setSearchQuery('');
    setIsManualEntry(false);
    
    toast.success(`${foodToAdd.foodName} added to meal!`);
  };

  const removeFoodFromMeal = (foodId) => {
    setFoods(prev => prev.filter(food => food.id !== foodId));
    toast.success('Food removed from meal');
  };

  const getTotalNutrition = () => {
    return foods.reduce((total, food) => ({
      calories: total.calories + food.calories,
      protein: Math.round((total.protein + food.protein) * 10) / 10,
      carbs: Math.round((total.carbs + food.carbs) * 10) / 10,
      fat: Math.round((total.fat + food.fat) * 10) / 10,
    }), { calories: 0, protein: 0, carbs: 0, fat: 0 });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (foods.length === 0) {
      toast.error('Please add at least one food item to the meal');
      return;
    }

    try {
      setLoading(true);
      const totalNutrition = getTotalNutrition();
      const foodNames = foods.map(food => 
        food.quantity === 1 ? food.foodName : `${food.foodName} (${food.quantity}x)`
      ).join(', ');

      await api.post('/meals', {
        mealType: mealType,
        foodName: foodNames,
        calories: totalNutrition.calories,
        protein: totalNutrition.protein,
        carbs: totalNutrition.carbs,
        fat: totalNutrition.fat,
        foods: foods, // Store individual foods for detailed tracking
      });

      toast.success('Meal added successfully! 🎉');
      
      // Trigger dashboard refresh by dispatching custom event
      window.dispatchEvent(new Event('mealAdded'));
      
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add meal');
    } finally {
      setLoading(false);
    }
  };

  const totalNutrition = getTotalNutrition();

  return (
    <div style={{ 
      minHeight: '100vh',
      background: 'var(--gradient-sunset)',
      padding: '2rem 1rem'
    }}>
      <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
        {/* Header */}
        <div style={{ marginBottom: '2rem' }}>
          <button
            onClick={() => navigate('/dashboard')}
            style={{
              background: 'none',
              border: 'none',
              color: 'var(--white)',
              fontSize: '1rem',
              fontWeight: '600',
              marginBottom: '1rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              transition: 'opacity 0.2s ease'
            }}
            onMouseOver={(e) => e.target.style.opacity = '0.8'}
            onMouseOut={(e) => e.target.style.opacity = '1'}
          >
            ← Back to Dashboard
          </button>
          <h1 style={{ 
            fontSize: '3rem', 
            fontWeight: '700', 
            color: 'var(--white)',
            marginBottom: '0.5rem',
            textShadow: '0 2px 4px rgba(0,0,0,0.1)'
          }}>
            Add Meal 🍽️
          </h1>
          <p style={{ color: 'rgba(255,255,255,0.9)', fontSize: '1.1rem' }}>
            Build your meal by adding multiple foods
          </p>
        </div>

        <div style={{ 
          display: 'grid', 
          gridTemplateColumns: window.innerWidth < 768 ? '1fr' : '1fr 1fr',
          gap: '2rem'
        }}>
          {/* Add Food Form */}
          <div className="glass-card">
            <h2 style={{ 
              fontSize: '1.5rem', 
              fontWeight: '700', 
              color: 'var(--gray-800)', 
              marginBottom: '1.5rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem'
            }}>
              🥘 Add Food to Meal
            </h2>

            {/* Meal Type */}
            <div style={{ marginBottom: '1.5rem' }}>
              <label className="label">Meal Type</label>
              <select
                value={mealType}
                onChange={(e) => setMealType(e.target.value)}
                className="select"
              >
                <option value="breakfast">🌅 Breakfast</option>
                <option value="lunch">🍽️ Lunch</option>
                <option value="dinner">🌙 Dinner</option>
                <option value="snack">🍎 Snack</option>
              </select>
            </div>

            {/* Category Filter */}
            <div style={{ marginBottom: '1.5rem' }}>
              <label className="label">Food Category</label>
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                {foodCategories.map(category => (
                  <button
                    key={category}
                    type="button"
                    onClick={() => setSelectedCategory(category)}
                    className="btn btn-sm"
                    style={{
                      background: selectedCategory === category 
                        ? 'var(--primary-color)' 
                        : 'var(--gray-200)',
                      color: selectedCategory === category 
                        ? 'var(--white)' 
                        : 'var(--gray-700)',
                      fontSize: '0.75rem',
                      padding: '0.5rem 0.75rem'
                    }}
                  >
                    {category}
                  </button>
                ))}
              </div>
            </div>

            {/* Food Search */}
            <div style={{ position: 'relative', marginBottom: '1.5rem' }}>
              <label className="label">Search Indian Food</label>
              <div style={{ position: 'relative' }}>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={handleSearchChange}
                  onFocus={() => setShowDropdown(true)}
                  placeholder="Search for Roti, Biryani, Dal, etc..."
                  className="input"
                />
                <span style={{
                  position: 'absolute',
                  right: '1rem',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--gray-400)'
                }}>
                  🔍
                </span>
              </div>

              {/* Dropdown */}
              {showDropdown && filteredFoods.length > 0 && (
                <div style={{
                  position: 'absolute',
                  zIndex: 10,
                  width: '100%',
                  marginTop: '0.5rem',
                  background: 'var(--white)',
                  border: '2px solid var(--gray-200)',
                  borderRadius: 'var(--radius-xl)',
                  boxShadow: 'var(--shadow-xl)',
                  maxHeight: '300px',
                  overflowY: 'auto'
                }}>
                  {filteredFoods.slice(0, 10).map((food, index) => (
                    <button
                      key={index}
                      type="button"
                      onClick={() => selectFood(food)}
                      style={{
                        width: '100%',
                        padding: '0.75rem 1rem',
                        textAlign: 'left',
                        background: 'none',
                        border: 'none',
                        borderBottom: index < filteredFoods.slice(0, 10).length - 1 ? '1px solid var(--gray-100)' : 'none',
                        cursor: 'pointer',
                        transition: 'background 0.2s ease'
                      }}
                      onMouseOver={(e) => e.target.style.background = 'var(--gray-50)'}
                      onMouseOut={(e) => e.target.style.background = 'none'}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}>
                        <div>
                          <p style={{ fontWeight: '600', color: 'var(--gray-800)', marginBottom: '0.25rem' }}>
                            {food.name}
                          </p>
                          <p style={{ fontSize: '0.75rem', color: 'var(--gray-500)' }}>
                            {food.category}
                          </p>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                          <p style={{ fontSize: '0.875rem', fontWeight: '700', color: 'var(--primary-color)' }}>
                            {food.calories} cal
                          </p>
                          <p style={{ fontSize: '0.75rem', color: 'var(--gray-500)' }}>
                            P:{food.protein}g C:{food.carbs}g F:{food.fat}g
                          </p>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Manual Entry Hint */}
            {isManualEntry && (
              <div style={{
                background: 'rgba(59, 130, 246, 0.1)',
                borderLeft: '4px solid var(--info-color)',
                padding: '1rem',
                borderRadius: 'var(--radius-lg)',
                marginBottom: '1.5rem'
              }}>
                <p style={{ fontSize: '0.875rem', color: 'var(--info-color)' }}>
                  💡 <strong>Tip:</strong> You can manually enter nutritional values below or select from our Indian food database above.
                </p>
              </div>
            )}

            {/* Nutritional Info */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '1rem', marginBottom: '1.5rem' }}>
              <div>
                <label className="label">Calories *</label>
                <input
                  type="number"
                  name="calories"
                  value={currentFood.calories}
                  onChange={handleCurrentFoodChange}
                  placeholder="0"
                  min="0"
                  step="1"
                  className="input"
                />
              </div>

              <div>
                <label className="label">Quantity</label>
                <input
                  type="number"
                  name="quantity"
                  value={currentFood.quantity}
                  onChange={handleCurrentFoodChange}
                  placeholder="1"
                  min="0.1"
                  step="0.1"
                  className="input"
                />
              </div>

              <div>
                <label className="label">Protein (g) *</label>
                <input
                  type="number"
                  name="protein"
                  value={currentFood.protein}
                  onChange={handleCurrentFoodChange}
                  placeholder="0"
                  min="0"
                  step="0.1"
                  className="input"
                />
              </div>

              <div>
                <label className="label">Carbs (g) *</label>
                <input
                  type="number"
                  name="carbs"
                  value={currentFood.carbs}
                  onChange={handleCurrentFoodChange}
                  placeholder="0"
                  min="0"
                  step="0.1"
                  className="input"
                />
              </div>

              <div style={{ gridColumn: 'span 2' }}>
                <label className="label">Fat (g) *</label>
                <input
                  type="number"
                  name="fat"
                  value={currentFood.fat}
                  onChange={handleCurrentFoodChange}
                  placeholder="0"
                  min="0"
                  step="0.1"
                  className="input"
                />
              </div>
            </div>

            {/* Add Food Button */}
            <button
              type="button"
              onClick={addFoodToMeal}
              className="btn btn-primary"
              style={{
                width: '100%',
                padding: '0.75rem 1.5rem',
                fontSize: '1rem',
                background: 'var(--gradient-success)',
                marginBottom: '1rem'
              }}
            >
              ➕ Add to Meal
            </button>
          </div>

          {/* Meal Summary */}
          <div className="glass-card">
            <h2 style={{ 
              fontSize: '1.5rem', 
              fontWeight: '700', 
              color: 'var(--gray-800)', 
              marginBottom: '1.5rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem'
            }}>
              📋 Meal Summary
            </h2>

            {/* Meal Type Display */}
            <div style={{
              background: 'rgba(99, 102, 241, 0.1)',
              borderRadius: 'var(--radius-lg)',
              padding: '1rem',
              marginBottom: '1.5rem',
              textAlign: 'center'
            }}>
              <p style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>
                {mealType === 'breakfast' && '🌅'}
                {mealType === 'lunch' && '🍽️'}
                {mealType === 'dinner' && '🌙'}
                {mealType === 'snack' && '🍎'}
              </p>
              <p style={{ fontSize: '1.1rem', fontWeight: '600', color: 'var(--gray-800)', textTransform: 'capitalize' }}>
                {mealType}
              </p>
            </div>

            {/* Foods List */}
            {foods.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '2rem 1rem' }}>
                <p style={{ fontSize: '2rem', marginBottom: '1rem' }}>🍽️</p>
                <p style={{ color: 'var(--gray-600)', fontSize: '1rem' }}>
                  No foods added yet
                </p>
                <p style={{ color: 'var(--gray-500)', fontSize: '0.875rem' }}>
                  Add foods using the form on the left
                </p>
              </div>
            ) : (
              <div style={{ marginBottom: '1.5rem' }}>
                <h3 style={{ fontSize: '1rem', fontWeight: '600', color: 'var(--gray-800)', marginBottom: '1rem' }}>
                  Foods in this meal:
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {foods.map((food) => (
                    <div
                      key={food.id}
                      style={{
                        background: 'rgba(255, 255, 255, 0.7)',
                        borderRadius: 'var(--radius-lg)',
                        padding: '0.75rem',
                        border: '1px solid rgba(255, 255, 255, 0.3)',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center'
                      }}
                    >
                      <div style={{ flex: 1 }}>
                        <p style={{ fontWeight: '600', color: 'var(--gray-800)', marginBottom: '0.25rem' }}>
                          {food.foodName} {food.quantity !== 1 && `(${food.quantity}x)`}
                        </p>
                        <p style={{ fontSize: '0.75rem', color: 'var(--gray-600)' }}>
                          {food.calories} cal • P:{food.protein}g • C:{food.carbs}g • F:{food.fat}g
                        </p>
                      </div>
                      <button
                        onClick={() => removeFoodFromMeal(food.id)}
                        style={{
                          background: 'var(--error-color)',
                          border: 'none',
                          borderRadius: 'var(--radius-md)',
                          color: 'var(--white)',
                          padding: '0.5rem',
                          cursor: 'pointer',
                          fontSize: '0.75rem',
                          transition: 'all 0.2s ease'
                        }}
                        onMouseOver={(e) => e.target.style.background = '#dc2626'}
                        onMouseOut={(e) => e.target.style.background = 'var(--error-color)'}
                      >
                        🗑️
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Total Nutrition */}
            {foods.length > 0 && (
              <div style={{
                background: 'rgba(16, 185, 129, 0.1)',
                borderRadius: 'var(--radius-lg)',
                padding: '1.5rem',
                marginBottom: '1.5rem'
              }}>
                <h3 style={{ fontSize: '1.1rem', fontWeight: '600', color: 'var(--gray-800)', marginBottom: '1rem' }}>
                  🎯 Total Nutrition
                </h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '1rem' }}>
                  <div style={{ textAlign: 'center' }}>
                    <p style={{ fontSize: '1.5rem', fontWeight: '700', color: 'var(--primary-color)' }}>
                      {totalNutrition.calories}
                    </p>
                    <p style={{ fontSize: '0.875rem', color: 'var(--gray-600)' }}>Calories</p>
                  </div>
                  <div style={{ textAlign: 'center' }}>
                    <p style={{ fontSize: '1.5rem', fontWeight: '700', color: '#ea580c' }}>
                      {totalNutrition.protein}g
                    </p>
                    <p style={{ fontSize: '0.875rem', color: 'var(--gray-600)' }}>Protein</p>
                  </div>
                  <div style={{ textAlign: 'center' }}>
                    <p style={{ fontSize: '1.5rem', fontWeight: '700', color: '#ca8a04' }}>
                      {totalNutrition.carbs}g
                    </p>
                    <p style={{ fontSize: '0.875rem', color: 'var(--gray-600)' }}>Carbs</p>
                  </div>
                  <div style={{ textAlign: 'center' }}>
                    <p style={{ fontSize: '1.5rem', fontWeight: '700', color: '#dc2626' }}>
                      {totalNutrition.fat}g
                    </p>
                    <p style={{ fontSize: '0.875rem', color: 'var(--gray-600)' }}>Fat</p>
                  </div>
                </div>
              </div>
            )}

            {/* Submit Buttons */}
            <div style={{ display: 'flex', gap: '1rem' }}>
              <button
                type="button"
                onClick={() => navigate('/dashboard')}
                className="btn btn-secondary"
                style={{ flex: 1, padding: '0.75rem 1.5rem' }}
              >
                Cancel
              </button>
              <button
                onClick={handleSubmit}
                disabled={loading || foods.length === 0}
                className="btn btn-primary"
                style={{
                  flex: 1,
                  padding: '0.75rem 1.5rem',
                  background: loading ? 'var(--gray-400)' : 'var(--gradient-success)',
                  opacity: foods.length === 0 ? 0.5 : 1,
                  cursor: foods.length === 0 ? 'not-allowed' : 'pointer'
                }}
              >
                {loading ? (
                  <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
                    <div className="spinner spinner-sm" />
                    Adding Meal...
                  </span>
                ) : (
                  '🍽️ Add Meal'
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
