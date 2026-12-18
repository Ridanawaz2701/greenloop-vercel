import '@testing-library/jest-dom/vitest';

// React Router 6 prints v7 migration notices for every <MemoryRouter>; they are not test failures.
const warn = console.warn;
console.warn = (...args) => { if (String(args[0]).includes('React Router Future Flag')) return; warn(...args); };
