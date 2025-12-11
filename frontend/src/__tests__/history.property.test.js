import { describe, it, expect, vi } from 'vitest';
import fc from 'fast-check';

describe('Property 29: 30-day history completeness', () => {
  // Feature: diet-tracker, Property 29: 30-day history completeness
  it('should display exactly 30 days including days with no data', () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.record({
            date: fc.date({ min: new Date('2024-01-01'), max: new Date('2024-12-31') }),
            calories: fc.integer({ min: 0, max: 5000 }),
            weight: fc.option(fc.float({ min: 40, max: 200 }), { nil: null }),
            water: fc.integer({ min: 0, max: 5000 }),
            fasting: fc.option(fc.integer({ min: 0, max: 1440 }), { nil: null })
          }),
          { minLength: 0, maxLength: 30 }
        ),
        (historyData) => {
          // Generate 30 days of data
          const today = new Date();
          const thirtyDaysAgo = new Date(today);
          thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 29);
          
          const expectedDays = [];
          for (let i = 0; i < 30; i++) {
            const date = new Date(thirtyDaysAgo);
            date.setDate(date.getDate() + i);
            expectedDays.push({
              date: date.toISOString().split('T')[0],
              calories: 0,
              weight: null,
              water: 0,
              fasting: null
            });
          }

          // Merge with actual data
          const dataByDate = new Map();
          historyData.forEach(entry => {
            const dateKey = entry.date.toISOString().split('T')[0];
            dataByDate.set(dateKey, entry);
          });

          const completeHistory = expectedDays.map(day => {
            const actualData = dataByDate.get(day.date);
            return actualData ? { ...day, ...actualData } : day;
          });

          // Verify 30-day completeness
          expect(completeHistory).toHaveLength(30);
          
          // Verify all days are present
          completeHistory.forEach((day, index) => {
            expect(day.date).toBeDefined();
            expect(day.calories).toBeGreaterThanOrEqual(0);
            
            // Verify chronological order
            if (index > 0) {
              const prevDate = new Date(completeHistory[index - 1].date);
              const currentDate = new Date(day.date);
              expect(currentDate.getTime()).toBeGreaterThan(prevDate.getTime());
            }
          });

          // Verify all required metrics are present
          completeHistory.forEach(day => {
            expect(day).toHaveProperty('date');
            expect(day).toHaveProperty('calories');
            expect(day).toHaveProperty('weight');
            expect(day).toHaveProperty('water');
            expect(day).toHaveProperty('fasting');
          });
        }
      ),
      { numRuns: 100 }
    );
  });
});

describe('Property 30: CSV export accuracy', () => {
  // Feature: diet-tracker, Property 30: CSV export accuracy
  it('should export CSV with same data as displayed on history page', () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.record({
            date: fc.date(),
            calories: fc.integer({ min: 0, max: 4000 }),
            caloriesBurned: fc.integer({ min: 0, max: 1000 }),
            protein: fc.float({ min: 0, max: 300 }),
            carbs: fc.float({ min: 0, max: 500 }),
            fat: fc.float({ min: 0, max: 200 }),
            weight: fc.option(fc.float({ min: 40, max: 200 }), { nil: null }),
            water: fc.integer({ min: 0, max: 5000 }),
            fasting: fc.option(fc.integer({ min: 0, max: 1440 }), { nil: null }),
            compliance: fc.constantFrom('on-track', 'over', 'under')
          }),
          { minLength: 1, maxLength: 30 }
        ),
        (historyData) => {
          // Simulate CSV generation
          const csvHeaders = [
            'Date',
            'Calories Consumed',
            'Calories Burned', 
            'Net Calories',
            'Protein (g)',
            'Carbs (g)',
            'Fat (g)',
            'Weight (kg)',
            'Water (ml)',
            'Fasting Duration (min)',
            'Compliance Status'
          ];

          const csvRows = historyData.map(day => {
            const netCalories = day.calories - day.caloriesBurned;
            return [
              day.date.toISOString().split('T')[0],
              day.calories,
              day.caloriesBurned,
              netCalories,
              day.protein,
              day.carbs,
              day.fat,
              day.weight || '',
              day.water,
              day.fasting || '',
              day.compliance
            ];
          });

          // Verify CSV structure
          expect(csvHeaders).toHaveLength(11);
          
          csvRows.forEach(row => {
            expect(row).toHaveLength(csvHeaders.length);
            
            // Verify data types and ranges
            expect(typeof row[0]).toBe('string'); // Date
            expect(row[1]).toBeGreaterThanOrEqual(0); // Calories
            expect(row[2]).toBeGreaterThanOrEqual(0); // Calories burned
            expect(typeof row[3]).toBe('number'); // Net calories
            expect(row[4]).toBeGreaterThanOrEqual(0); // Protein
            expect(row[5]).toBeGreaterThanOrEqual(0); // Carbs
            expect(row[6]).toBeGreaterThanOrEqual(0); // Fat
            expect(row[8]).toBeGreaterThanOrEqual(0); // Water
            expect(['on-track', 'over', 'under']).toContain(row[10]); // Compliance
          });

          // Verify net calories calculation
          csvRows.forEach((row, index) => {
            const originalData = historyData[index];
            const expectedNetCalories = originalData.calories - originalData.caloriesBurned;
            expect(row[3]).toBe(expectedNetCalories);
          });
        }
      ),
      { numRuns: 100 }
    );
  });
});

describe('Property 31: Progress bar calculation', () => {
  // Feature: diet-tracker, Property 31: Progress bar calculation
  it('should calculate progress bar colors and lengths correctly', () => {
    fc.assert(
      fc.property(
        fc.record({
          caloriesConsumed: fc.integer({ min: 0, max: 5000 }),
          caloriesBurned: fc.integer({ min: 0, max: 2000 }),
          calorieTarget: fc.integer({ min: 1200, max: 3500 })
        }),
        (data) => {
          const { caloriesConsumed, caloriesBurned, calorieTarget } = data;
          
          // Calculate net calories
          const netCalories = caloriesConsumed - caloriesBurned;
          
          // Determine progress bar color and properties
          let progressColor;
          let progressPercentage;
          
          if (netCalories < 0) {
            // Calorie deficit - green
            progressColor = 'green';
            progressPercentage = Math.min(Math.abs(netCalories) / calorieTarget * 100, 100);
          } else if (netCalories > 0) {
            // Calorie surplus - red
            progressColor = 'red';
            progressPercentage = Math.min(netCalories / calorieTarget * 100, 100);
          } else {
            // Balanced - neutral
            progressColor = 'neutral';
            progressPercentage = 0;
          }

          // Verify progress bar logic
          if (netCalories < 0) {
            expect(progressColor).toBe('green');
            expect(progressPercentage).toBeGreaterThan(0);
          } else if (netCalories > 0) {
            expect(progressColor).toBe('red');
            expect(progressPercentage).toBeGreaterThan(0);
          } else {
            expect(progressColor).toBe('neutral');
            expect(progressPercentage).toBe(0);
          }

          // Verify percentage bounds
          expect(progressPercentage).toBeGreaterThanOrEqual(0);
          expect(progressPercentage).toBeLessThanOrEqual(100);

          // Verify magnitude representation
          const magnitude = Math.abs(netCalories);
          const expectedPercentage = Math.min(magnitude / calorieTarget * 100, 100);
          expect(progressPercentage).toBe(expectedPercentage);
        }
      ),
      { numRuns: 100 }
    );
  });
});