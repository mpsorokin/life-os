// Feature-Sliced Design checks (npm run lint:fsd): layer order, slice public APIs,
// cross-imports between entities only through @x.
import { defineConfig } from 'steiger';
import fsd from '@feature-sliced/steiger-plugin';

export default defineConfig([
  // The plugin's package.json lists "types" after "import" in "exports", so TypeScript
  // resolves the .js file and sees no types.
  // oxlint-disable-next-line typescript/no-unsafe-assignment
  ...fsd.configs.recommended,
  { ignores: ['**/*.test.ts', '**/*.test.tsx'] },
]);
