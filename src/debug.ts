/**
 * QA hooks (`window.__cc`): always on in dev; in a production build only when built with VITE_QA=1
 * (`npm run build:qa`), so frame times can be measured on real production React and three.js.
 * A normal `npm run build` tree-shakes them out.
 */
export const QA_HOOKS = import.meta.env.DEV || import.meta.env.VITE_QA === '1';
