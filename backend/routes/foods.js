import express from 'express';
import { protect as auth } from '../middleware/auth.js';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const router = express.Router();
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load foods database
let foodsDatabase = [];
try {
  const foodsPath = join(__dirname, '../data/foods.json');
  const foodsData = readFileSync(foodsPath, 'utf8');
  foodsDatabase = JSON.parse(foodsData);
} catch (error) {
  console.error('Error loading foods database:', error);
}

// @desc    Search foods
// @route   GET /api/foods/search?q=query
// @access  Private
router.get('/search', auth, async (req, res) => {
  try {
    const { q } = req.query;
    
    if (!q || q.trim().length < 2) {
      return res.json({
        success: true,
        data: []
      });
    }
    
    const query = q.toLowerCase().trim();
    
    // Search foods by name (case-insensitive)
    const matchedFoods = foodsDatabase
      .filter(food => 
        food.name.toLowerCase().includes(query) ||
        food.category.toLowerCase().includes(query)
      )
      .sort((a, b) => {
        // Prioritize exact matches and name starts
        const aName = a.name.toLowerCase();
        const bName = b.name.toLowerCase();
        
        if (aName === query) return -1;
        if (bName === query) return 1;
        if (aName.startsWith(query)) return -1;
        if (bName.startsWith(query)) return 1;
        
        return aName.localeCompare(bName);
      })
      .slice(0, 15); // Return top 15 matches
    
    res.json({
      success: true,
      data: matchedFoods
    });
    
  } catch (error) {
    console.error('Food search error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error during food search'
    });
  }
});

// @desc    Get all food categories
// @route   GET /api/foods/categories
// @access  Private
router.get('/categories', auth, async (req, res) => {
  try {
    const categories = [...new Set(foodsDatabase.map(food => food.category))].sort();
    
    res.json({
      success: true,
      data: categories
    });
    
  } catch (error) {
    console.error('Get categories error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error getting categories'
    });
  }
});

// @desc    Get foods by category
// @route   GET /api/foods/category/:category
// @access  Private
router.get('/category/:category', auth, async (req, res) => {
  try {
    const { category } = req.params;
    
    const foods = foodsDatabase
      .filter(food => food.category.toLowerCase() === category.toLowerCase())
      .sort((a, b) => a.name.localeCompare(b.name));
    
    res.json({
      success: true,
      data: foods
    });
    
  } catch (error) {
    console.error('Get foods by category error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error getting foods by category'
    });
  }
});

export default router;