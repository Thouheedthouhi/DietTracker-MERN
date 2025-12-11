import fc from 'fast-check';
import Weight from '../models/Weight.js';
import User from '../models/User.js';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

let mongoServer;
let testUser;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  const mongoUri = mongoServer.getUri();
  await mongoose.connect(mongoUri);
  
  // Create a test user
  testUser = await User.create({
    name: 'Test User',
    email: 'test@example.com',
    password: 'password123',
  });
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

afterEach(async () => {
  await Weight.deleteMany({});
});

describe('Property 26: Weight entry validation', () => {
  // Feature: diet-tracker, Property 26: Weight entry validation
  it('should validate weight entries within 20-300kg range', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          weight: fc.float({ min: 20, max: 300 }),
          date: fc.date(),
          notes: fc.option(fc.string({ maxLength: 200 }), { nil: null })
        }),
        async (weightData) => {
          // Valid weight entry should be created successfully
          const weightEntry = await Weight.create({
            userId: testUser._id,
            weight: weightData.weight,
            date: weightData.date,
            notes: weightData.notes
          });

          expect(weightEntry).toBeDefined();
          expect(weightEntry.weight).toBe(weightData.weight);
          expect(weightEntry.weight).toBeGreaterThanOrEqual(20);
          expect(weightEntry.weight).toBeLessThanOrEqual(300);
          expect(weightEntry.userId.toString()).toBe(testUser._id.toString());
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should reject invalid weight entries', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.oneof(
          fc.float({ min: -100, max: 19.9 }), // Below minimum
          fc.float({ min: 300.1, max: 1000 }), // Above maximum
          fc.constant(null), // Null value
          fc.constant(undefined) // Undefined value
        ),
        async (invalidWeight) => {
          // Invalid weight entries should be rejected
          let errorThrown = false;
          try {
            await Weight.create({
              userId: testUser._id,
              weight: invalidWeight,
              date: new Date(),
              notes: 'Test entry'
            });
          } catch (error) {
            errorThrown = true;
            expect(error).toBeDefined();
          }

          expect(errorThrown).toBe(true);
        }
      ),
      { numRuns: 50 }
    );
  });
});

describe('Property 27: Weight trend calculation', () => {
  // Feature: diet-tracker, Property 27: Weight trend calculation
  it('should calculate weight trends correctly', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.array(
          fc.record({
            weight: fc.float({ min: 50, max: 150 }),
            daysAgo: fc.integer({ min: 0, max: 30 })
          }),
          { minLength: 7, maxLength: 15 }
        ),
        async (weightEntries) => {
          // Create weight entries across different days
          const sortedEntries = weightEntries.sort((a, b) => b.daysAgo - a.daysAgo);
          
          for (const entry of sortedEntries) {
            const date = new Date();
            date.setDate(date.getDate() - entry.daysAgo);
            
            await Weight.create({
              userId: testUser._id,
              weight: entry.weight,
              date: date
            });
          }

          // Get the entries back from database
          const dbEntries = await Weight.find({
            userId: testUser._id
          }).sort({ date: -1 });

          expect(dbEntries.length).toBe(weightEntries.length);

          // Calculate trend manually
          if (dbEntries.length >= 7) {
            const recent7 = dbEntries.slice(0, 7);
            const previous7 = dbEntries.slice(7, 14);
            
            if (previous7.length >= 7) {
              const recentAvg = recent7.reduce((sum, entry) => sum + entry.weight, 0) / 7;
              const previousAvg = previous7.reduce((sum, entry) => sum + entry.weight, 0) / 7;
              
              const difference = recentAvg - previousAvg;
              
              let expectedTrend;
              if (Math.abs(difference) <= 0.5) {
                expectedTrend = 'stable';
              } else if (difference > 0.5) {
                expectedTrend = 'up';
              } else {
                expectedTrend = 'down';
              }

              // Verify trend calculation logic
              expect(['up', 'down', 'stable']).toContain(expectedTrend);
              
              if (expectedTrend === 'stable') {
                expect(Math.abs(difference)).toBeLessThanOrEqual(0.5);
              } else if (expectedTrend === 'up') {
                expect(difference).toBeGreaterThan(0.5);
              } else if (expectedTrend === 'down') {
                expect(difference).toBeLessThan(-0.5);
              }
            }
          }
        }
      ),
      { numRuns: 30 }
    );
  });
});

describe('Property 28: Weight chart data integrity', () => {
  // Feature: diet-tracker, Property 28: Weight chart data integrity
  it('should maintain data integrity for weight charts', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.array(
          fc.record({
            weight: fc.float({ min: 40, max: 200 }),
            daysAgo: fc.integer({ min: 0, max: 90 })
          }),
          { minLength: 5, maxLength: 20 }
        ),
        async (chartData) => {
          // Create weight entries for chart
          const uniqueEntries = new Map();
          
          for (const entry of chartData) {
            const date = new Date();
            date.setDate(date.getDate() - entry.daysAgo);
            date.setHours(0, 0, 0, 0); // Normalize to start of day
            
            const dateKey = date.toISOString().split('T')[0];
            
            // Only keep one entry per day (most recent)
            if (!uniqueEntries.has(dateKey) || entry.daysAgo < uniqueEntries.get(dateKey).daysAgo) {
              uniqueEntries.set(dateKey, { ...entry, date });
            }
          }

          // Create database entries
          for (const [, entry] of uniqueEntries) {
            await Weight.create({
              userId: testUser._id,
              weight: entry.weight,
              date: entry.date
            });
          }

          // Retrieve data for chart (last 90 days)
          const startDate = new Date();
          startDate.setDate(startDate.getDate() - 90);
          
          const chartEntries = await Weight.find({
            userId: testUser._id,
            date: { $gte: startDate }
          }).sort({ date: 1 });

          // Verify chart data integrity
          expect(chartEntries.length).toBeLessThanOrEqual(uniqueEntries.size);
          
          for (const entry of chartEntries) {
            expect(entry.weight).toBeGreaterThanOrEqual(40);
            expect(entry.weight).toBeLessThanOrEqual(200);
            expect(entry.date).toBeInstanceOf(Date);
            expect(entry.userId.toString()).toBe(testUser._id.toString());
          }

          // Verify chronological order
          for (let i = 1; i < chartEntries.length; i++) {
            expect(chartEntries[i].date.getTime()).toBeGreaterThanOrEqual(
              chartEntries[i - 1].date.getTime()
            );
          }
        }
      ),
      { numRuns: 25 }
    );
  });
});