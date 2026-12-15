// Retained source harnesses still use these contracts; production runs through src/app.
declare module '*?raw' {
  const source: string;
  export default source;
}

declare module '*?inline' {
  const source: string;
  export default source;
}

