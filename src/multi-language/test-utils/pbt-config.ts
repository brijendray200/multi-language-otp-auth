/**
 * Property-based testing configuration
 * 
 * This file contains shared configuration for property-based tests
 * using fast-check library.
 */

import * as fc from 'fast-check';

/**
 * Default configuration for property-based tests
 * Minimum 100 iterations as specified in the design document
 */
export const PBT_CONFIG: fc.Parameters<unknown> = {
  numRuns: 100,
  verbose: true,
  seed: Date.now(), // Use current time as seed for reproducibility
};

/**
 * Extended configuration for more thorough testing
 */
export const PBT_CONFIG_EXTENDED: fc.Parameters<unknown> = {
  numRuns: 1000,
  verbose: true,
  seed: Date.now(),
};

/**
 * Configuration for quick smoke tests during development
 */
export const PBT_CONFIG_QUICK: fc.Parameters<unknown> = {
  numRuns: 10,
  verbose: false,
  seed: Date.now(),
};
