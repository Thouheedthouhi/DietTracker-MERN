import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import fc from 'fast-check';
import { dispatchDataUpdate, dispatchUserUpdate, addEventListener, removeEventListener } from '../utils/events';

describe('Property 24: Real-time data updates', () => {
  // Feature: diet-tracker, Property 24: Real-time data updates
  beforeEach(() => {
    // Clear any existing event listeners
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should dispatch and handle global events correctly', () => {
    fc.assert(
      fc.property(
        fc.record({
          eventType: fc.constantFrom('dataUpdated', 'userUpdated', 'fastingUpdated'),
          callbackCount: fc.integer({ min: 1, max: 5 }),
          dispatchCount: fc.integer({ min: 1, max: 10 })
        }),
        (testData) => {
          const { eventType, callbackCount, dispatchCount } = testData;
          
          // Create mock callbacks
          const callbacks = Array.from({ length: callbackCount }, () => vi.fn());
          
          // Add event listeners
          const unsubscribers = callbacks.map(callback => 
            addEventListener(eventType, callback)
          );

          // Dispatch events multiple times
          for (let i = 0; i < dispatchCount; i++) {
            switch (eventType) {
              case 'dataUpdated':
                dispatchDataUpdate();
                break;
              case 'userUpdated':
                dispatchUserUpdate();
                break;
              case 'fastingUpdated':
                // Simulate fasting update dispatch
                window.dispatchEvent(new CustomEvent('fastingUpdated'));
                break;
            }
          }

          // Verify all callbacks were called the correct number of times
          callbacks.forEach(callback => {
            expect(callback).toHaveBeenCalledTimes(dispatchCount);
          });

          // Clean up event listeners
          unsubscribers.forEach(unsubscribe => unsubscribe());

          // Dispatch again to verify cleanup
          dispatchDataUpdate();
          
          // Callbacks should not be called after cleanup
          callbacks.forEach(callback => {
            expect(callback).toHaveBeenCalledTimes(dispatchCount); // Still the same count
          });
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should handle event listener cleanup correctly', () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.constantFrom('dataUpdated', 'userUpdated', 'fastingUpdated'),
          { minLength: 1, maxLength: 10 }
        ),
        (eventTypes) => {
          const callbacks = new Map();
          const unsubscribers = [];

          // Add listeners for each event type
          eventTypes.forEach((eventType, index) => {
            const callback = vi.fn();
            callbacks.set(`${eventType}_${index}`, callback);
            
            const unsubscribe = addEventListener(eventType, callback);
            unsubscribers.push({ unsubscribe, callback, eventType });
          });

          // Dispatch all event types
          dispatchDataUpdate();
          dispatchUserUpdate();
          window.dispatchEvent(new CustomEvent('fastingUpdated'));

          // Verify callbacks were called appropriately
          unsubscribers.forEach(({ callback, eventType }) => {
            const expectedCalls = eventType === 'dataUpdated' ? 1 : 
                                 eventType === 'userUpdated' ? 1 : 
                                 eventType === 'fastingUpdated' ? 1 : 0;
            expect(callback).toHaveBeenCalledTimes(expectedCalls);
          });

          // Clean up half the listeners
          const halfPoint = Math.floor(unsubscribers.length / 2);
          const toCleanup = unsubscribers.slice(0, halfPoint);
          const remaining = unsubscribers.slice(halfPoint);

          toCleanup.forEach(({ unsubscribe }) => unsubscribe());

          // Reset call counts for verification
          unsubscribers.forEach(({ callback }) => callback.mockClear());

          // Dispatch events again
          dispatchDataUpdate();
          dispatchUserUpdate();
          window.dispatchEvent(new CustomEvent('fastingUpdated'));

          // Verify cleaned up callbacks are not called
          toCleanup.forEach(({ callback }) => {
            expect(callback).not.toHaveBeenCalled();
          });

          // Verify remaining callbacks are still called
          remaining.forEach(({ callback, eventType }) => {
            const expectedCalls = eventType === 'dataUpdated' ? 1 : 
                                 eventType === 'userUpdated' ? 1 : 
                                 eventType === 'fastingUpdated' ? 1 : 0;
            expect(callback).toHaveBeenCalledTimes(expectedCalls);
          });

          // Clean up remaining listeners
          remaining.forEach(({ unsubscribe }) => unsubscribe());
        }
      ),
      { numRuns: 50 }
    );
  });

  it('should handle multiple listeners for the same event', () => {
    fc.assert(
      fc.property(
        fc.record({
          listenerCount: fc.integer({ min: 2, max: 8 }),
          eventType: fc.constantFrom('dataUpdated', 'userUpdated'),
          dispatchTimes: fc.integer({ min: 1, max: 5 })
        }),
        (testData) => {
          const { listenerCount, eventType, dispatchTimes } = testData;
          
          // Create multiple listeners for the same event
          const listeners = Array.from({ length: listenerCount }, () => ({
            callback: vi.fn(),
            callCount: 0
          }));

          // Add all listeners
          const unsubscribers = listeners.map(listener => 
            addEventListener(eventType, listener.callback)
          );

          // Dispatch the event multiple times
          for (let i = 0; i < dispatchTimes; i++) {
            if (eventType === 'dataUpdated') {
              dispatchDataUpdate();
            } else {
              dispatchUserUpdate();
            }
          }

          // Verify all listeners were called the correct number of times
          listeners.forEach(listener => {
            expect(listener.callback).toHaveBeenCalledTimes(dispatchTimes);
          });

          // Clean up
          unsubscribers.forEach(unsubscribe => unsubscribe());
        }
      ),
      { numRuns: 75 }
    );
  });
});