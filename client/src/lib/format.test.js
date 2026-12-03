import { describe, expect, test } from 'vitest';
import { newLabel, oldLabel } from './format';
import { errorMessage } from './api';

describe('labels', () => {
  test('normal mapping', () => {
    const s = { oldCode: 'IPC', oldSection: '420', newCode: 'BNS', newSection: '318(4)' };
    expect(oldLabel(s)).toBe('IPC 420');
    expect(newLabel(s)).toBe('BNS 318(4)');
  });
  test('repealed and brand-new sections', () => {
    expect(newLabel({ newCode: 'BNS', newSection: null })).toBe('Repealed');
    expect(oldLabel({ oldCode: 'IPC', oldSection: null })).toBe('IPC —');
  });
});

describe('errorMessage', () => {
  test('joins zod validation details', () => {
    const err = { response: { data: { error: 'Validation failed', details: [{ message: 'A' }, { message: 'B' }] } } };
    expect(errorMessage(err)).toBe('A. B');
  });
  test('uses the server error text', () => {
    expect(errorMessage({ response: { data: { error: 'Deck not found' } } })).toBe('Deck not found');
  });
  test('explains network failures', () => {
    expect(errorMessage({ request: {}, message: 'Network Error' })).toMatch(/Cannot reach the server/);
  });
});
