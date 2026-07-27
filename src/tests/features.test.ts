/**
 * Tests for feature flags and subscription access
 */
import { describe, it, expect } from 'vitest';
import { FEATURES, hasFeatureAccess } from '@/config/features';

describe('FEATURES', () => {
  it('has all premium features defined', () => {
    expect(FEATURES.PREMIUM.GENERATE_ADDITIONAL_PLANS).toBeTruthy();
    expect(FEATURES.PREMIUM.VIEW_WORKOUT_DETAILS).toBeTruthy();
    expect(FEATURES.PREMIUM.START_WORKOUT_PLAYER).toBeTruthy();
  });

  it('has all free features defined', () => {
    expect(FEATURES.FREE.VIEW_CALENDAR).toBeTruthy();
    expect(FEATURES.FREE.VIEW_WORKOUTS).toBeTruthy();
    expect(FEATURES.FREE.VIEW_PLANS).toBeTruthy();
    expect(FEATURES.FREE.GENERATE_INITIAL_PLAN).toBeTruthy();
  });

  it('premium features are distinct from free features', () => {
    const premiumValues = Object.values(FEATURES.PREMIUM);
    const freeValues = Object.values(FEATURES.FREE);
    premiumValues.forEach((v) => {
      expect(freeValues).not.toContain(v);
    });
  });
});

describe('hasFeatureAccess', () => {
  it('allows free features without subscription', () => {
    expect(hasFeatureAccess(FEATURES.FREE.VIEW_WORKOUTS, false)).toBe(true);
    expect(hasFeatureAccess(FEATURES.FREE.VIEW_PLANS, false)).toBe(true);
    expect(hasFeatureAccess(FEATURES.FREE.VIEW_CALENDAR, false)).toBe(true);
    expect(hasFeatureAccess(FEATURES.FREE.GENERATE_INITIAL_PLAN, false)).toBe(true);
  });

  it('denies premium features without subscription', () => {
    expect(hasFeatureAccess(FEATURES.PREMIUM.GENERATE_ADDITIONAL_PLANS, false)).toBe(false);
    expect(hasFeatureAccess(FEATURES.PREMIUM.VIEW_WORKOUT_DETAILS, false)).toBe(false);
    expect(hasFeatureAccess(FEATURES.PREMIUM.START_WORKOUT_PLAYER, false)).toBe(false);
  });

  it('allows premium features with subscription', () => {
    expect(hasFeatureAccess(FEATURES.PREMIUM.GENERATE_ADDITIONAL_PLANS, true)).toBe(true);
    expect(hasFeatureAccess(FEATURES.PREMIUM.VIEW_WORKOUT_DETAILS, true)).toBe(true);
    expect(hasFeatureAccess(FEATURES.PREMIUM.START_WORKOUT_PLAYER, true)).toBe(true);
  });

  it('allows free features with subscription', () => {
    expect(hasFeatureAccess(FEATURES.FREE.VIEW_WORKOUTS, true)).toBe(true);
    expect(hasFeatureAccess(FEATURES.FREE.VIEW_PLANS, true)).toBe(true);
  });
});