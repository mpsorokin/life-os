// Только для тестов: каждый начинается с пустой памяти и пустой страницы.
import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach } from 'vitest';

if (typeof window !== 'undefined') {
  beforeEach(() => localStorage.clear());
  afterEach(cleanup);
}
