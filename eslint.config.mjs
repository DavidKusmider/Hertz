import next from "eslint-config-next/core-web-vitals";

const config = [
  // Only our own folders: not a build, nor a second copy of the project.
  { ignores: ["*/", "!src/", "!tests/", "!tools/", "next-env.d.ts"] },
  ...next,
  {
    rules: {
      // These prepare the code for the React Compiler, which this project does not use.
      "react-hooks/immutability": "off",
      "react-hooks/purity": "off",
      "react-hooks/refs": "off",
      "react-hooks/set-state-in-effect": "off",
      // A sign-out reloads the page on purpose: nothing may stay in memory.
      "@next/next/no-location-assign-relative-destination": "off",
    },
  },
];
export default config;
