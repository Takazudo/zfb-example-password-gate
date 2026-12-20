// TypeScript 7 reports TS2882 for side-effect CSS imports unless a module
// declaration exists. zfb still bundles `layouts/default.tsx`'s
// `import "../styles/global.css"`; this file only satisfies the checker.
declare module "*.css";
