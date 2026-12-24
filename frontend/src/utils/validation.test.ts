import { describe, expect, it } from 'vitest';
import {
  isValidEmail,
  isValidEgyptPhone,
  isValidEmailOrPhone,
  validatePassword,
  getInventoryStatus,
} from './validation';

describe('validation utilities', () => {
  it('validates email addresses correctly', () => {
    expect(isValidEmail('member@winhub.eg')).toBe(true);
    expect(isValidEmail('admin@winhub.eg')).toBe(true);
    expect(isValidEmail('bad-email')).toBe(false);
    expect(isValidEmail('missing@domain')).toBe(false);
  });

  it('validates Egyptian mobile numbers across 010/011/012/015 prefixes', () => {
    expect(isValidEgyptPhone('01012345678')).toBe(true);
    expect(isValidEgyptPhone('01122334455')).toBe(true);
    expect(isValidEgyptPhone('+20 12 3456 7890')).toBe(true);
    expect(isValidEgyptPhone('01544332211')).toBe(true);
    expect(isValidEgyptPhone('01912345678')).toBe(false);
    expect(isValidEgyptPhone('12345')).toBe(false);
  });

  it('accepts either email or Egyptian phone as login identifier', () => {
    expect(isValidEmailOrPhone('01112223334')).toBe(true);
    expect(isValidEmailOrPhone('staff@winhub.eg')).toBe(true);
    expect(isValidEmailOrPhone('invalid')).toBe(false);
  });

  it('enforces minimum password length of 6 characters', () => {
    expect(validatePassword('123456')).toBe(true);
    expect(validatePassword('12345')).toBe(false);
    expect(validatePassword('   ')).toBe(false);
  });

  it('computes inventory stock status accurately', () => {
    expect(getInventoryStatus(0, 5)).toBe('OUT_OF_STOCK');
    expect(getInventoryStatus(-1, 5)).toBe('OUT_OF_STOCK');
    expect(getInventoryStatus(3, 5)).toBe('LOW_STOCK');
    expect(getInventoryStatus(5, 5)).toBe('LOW_STOCK');
    expect(getInventoryStatus(6, 5)).toBe('IN_STOCK');
  });
});
