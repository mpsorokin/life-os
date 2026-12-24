// Tests only: each one starts with empty storage and an empty page.
import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach } from 'vitest';

if (typeof window !== 'undefined') {
  beforeEach(() => localStorage.clear());
  afterEach(cleanup);
}
