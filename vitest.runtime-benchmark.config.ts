import {defineConfig} from 'vitest/config';

// Explicit synthetic benchmark; excluded from the ordinary correctness suite.
export default defineConfig({test:{include:['test/performance/**/*.test.ts']}});
