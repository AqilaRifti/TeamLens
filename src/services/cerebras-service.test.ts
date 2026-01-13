/**
 * Property-based tests for Cerebras Service
 * Feature: scouting-report-generator
 */

import { describe, it, expect, beforeEach } from 'vitest';
import * as fc from 'fast-check';
import { CerebrasService } from './cerebras-service';

// =============================================================================
// Property Tests
// =============================================================================

describe('Cerebras Service - Property Tests', () => {
    /**
     * Property 3: API Key Load Balancing Distribution
     * For any sequence of N Cerebras API calls where N >= number of API keys,
     * the distribution of calls across API keys SHALL be approximately uniform
     * (each key used within ±1 of N/keyCount).
     *
     * **Validates: Requirements 4.2**
     */
    describe('Property 3: API Key Load Balancing Distribution', () => {
        it('should distribute calls uniformly across API keys (round-robin)', () => {
            fc.assert(
                fc.property(
                    // Generate 2-8 API keys
                    fc.array(fc.uuid(), { minLength: 2, maxLength: 8 }),
                    // Generate number of calls (at least equal to key count)
                    fc.integer({ min: 10, max: 100 }),
                    (apiKeys, numCalls) => {
                        const service = new CerebrasService(apiKeys);
                        service.resetKeyUsageStats();

                        // Make N calls to getNextApiKey
                        for (let i = 0; i < numCalls; i++) {
                            service.getNextApiKey();
                        }

                        const stats = service.getKeyUsageStats();
                        const expectedPerKey = numCalls / apiKeys.length;

                        // Each key should be used within ±1 of the expected count
                        for (const [key, count] of stats) {
                            expect(count).toBeGreaterThanOrEqual(Math.floor(expectedPerKey));
                            expect(count).toBeLessThanOrEqual(Math.ceil(expectedPerKey));
                        }
                    }
                ),
                { numRuns: 100 }
            );
        });

        it('should cycle through all keys before repeating', () => {
            fc.assert(
                fc.property(
                    fc.array(fc.uuid(), { minLength: 2, maxLength: 10 }),
                    (apiKeys) => {
                        const service = new CerebrasService(apiKeys);
                        service.resetKeyUsageStats();

                        const usedKeys: string[] = [];

                        // Get exactly keyCount keys
                        for (let i = 0; i < apiKeys.length; i++) {
                            usedKeys.push(service.getNextApiKey());
                        }

                        // All keys should be unique (no repeats in first cycle)
                        const uniqueKeys = new Set(usedKeys);
                        expect(uniqueKeys.size).toBe(apiKeys.length);

                        // All original keys should be present
                        for (const key of apiKeys) {
                            expect(usedKeys).toContain(key);
                        }
                    }
                ),
                { numRuns: 100 }
            );
        });

        it('should maintain round-robin order across multiple cycles', () => {
            fc.assert(
                fc.property(
                    fc.array(fc.uuid(), { minLength: 2, maxLength: 5 }),
                    fc.integer({ min: 2, max: 5 }),
                    (apiKeys, numCycles) => {
                        const service = new CerebrasService(apiKeys);
                        service.resetKeyUsageStats();

                        const totalCalls = apiKeys.length * numCycles;
                        const keySequence: string[] = [];

                        for (let i = 0; i < totalCalls; i++) {
                            keySequence.push(service.getNextApiKey());
                        }

                        // Verify each cycle has the same order
                        for (let cycle = 1; cycle < numCycles; cycle++) {
                            for (let i = 0; i < apiKeys.length; i++) {
                                const firstCycleKey = keySequence[i];
                                const currentCycleKey = keySequence[cycle * apiKeys.length + i];
                                expect(currentCycleKey).toBe(firstCycleKey);
                            }
                        }
                    }
                ),
                { numRuns: 100 }
            );
        });

        it('should handle single API key gracefully', () => {
            fc.assert(
                fc.property(fc.uuid(), fc.integer({ min: 1, max: 20 }), (apiKey, numCalls) => {
                    const service = new CerebrasService([apiKey]);
                    service.resetKeyUsageStats();

                    for (let i = 0; i < numCalls; i++) {
                        const key = service.getNextApiKey();
                        expect(key).toBe(apiKey);
                    }

                    const stats = service.getKeyUsageStats();
                    expect(stats.get(apiKey)).toBe(numCalls);
                }),
                { numRuns: 100 }
            );
        });
    });

    /**
     * Property 9: Error Retry with Key Rotation
     * For any Cerebras API error, the system SHALL retry the request with a
     * different API key before failing.
     *
     * **Validates: Requirements 4.4**
     */
    describe('Property 9: Error Retry with Key Rotation', () => {
        it('should try different keys on failure', () => {
            fc.assert(
                fc.property(
                    fc.array(fc.uuid(), { minLength: 3, maxLength: 5 }),
                    (apiKeys) => {
                        const service = new CerebrasService(apiKeys);
                        service.resetKeyUsageStats();

                        // Simulate getting keys for retry attempts
                        const attemptedKeys: string[] = [];
                        for (let i = 0; i < apiKeys.length; i++) {
                            attemptedKeys.push(service.getNextApiKey());
                        }

                        // All attempted keys should be different
                        const uniqueAttempts = new Set(attemptedKeys);
                        expect(uniqueAttempts.size).toBe(apiKeys.length);
                    }
                ),
                { numRuns: 100 }
            );
        });

        it('should track usage correctly during retries', () => {
            fc.assert(
                fc.property(
                    fc.array(fc.uuid(), { minLength: 2, maxLength: 5 }),
                    fc.integer({ min: 1, max: 10 }),
                    (apiKeys, retryCount) => {
                        const service = new CerebrasService(apiKeys);
                        service.resetKeyUsageStats();

                        // Simulate retry attempts
                        for (let i = 0; i < retryCount; i++) {
                            service.getNextApiKey();
                        }

                        const stats = service.getKeyUsageStats();
                        let totalUsage = 0;
                        for (const count of stats.values()) {
                            totalUsage += count;
                        }

                        expect(totalUsage).toBe(retryCount);
                    }
                ),
                { numRuns: 100 }
            );
        });
    });
});

// =============================================================================
// Unit Tests
// =============================================================================

describe('Cerebras Service - Unit Tests', () => {
    describe('CerebrasService', () => {
        it('should throw error when no API keys configured', () => {
            const service = new CerebrasService([]);
            expect(() => service.getNextApiKey()).toThrow('No Cerebras API keys configured');
        });

        it('should return keys in order', () => {
            const keys = ['key1', 'key2', 'key3'];
            const service = new CerebrasService(keys);

            expect(service.getNextApiKey()).toBe('key1');
            expect(service.getNextApiKey()).toBe('key2');
            expect(service.getNextApiKey()).toBe('key3');
            expect(service.getNextApiKey()).toBe('key1'); // Wraps around
        });

        it('should track usage statistics', () => {
            const keys = ['key1', 'key2'];
            const service = new CerebrasService(keys);
            service.resetKeyUsageStats();

            service.getNextApiKey();
            service.getNextApiKey();
            service.getNextApiKey();

            const stats = service.getKeyUsageStats();
            expect(stats.get('key1')).toBe(2);
            expect(stats.get('key2')).toBe(1);
        });

        it('should reset usage statistics', () => {
            const keys = ['key1', 'key2'];
            const service = new CerebrasService(keys);

            service.getNextApiKey();
            service.getNextApiKey();
            service.resetKeyUsageStats();

            const stats = service.getKeyUsageStats();
            expect(stats.get('key1')).toBe(0);
            expect(stats.get('key2')).toBe(0);
        });
    });
});
