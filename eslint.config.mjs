import js from "@eslint/js";
import globals from "globals";

export default [
  { ignores: ["build/**", "node_modules/**"] },
  js.configs.recommended,
  {
    files: ["docs/**/*.js"],
    languageOptions: { globals: globals.browser },
    rules: {
      eqeqeq: ["error", "always"],
      "no-alert": "error",
      "no-console": "error",
      "no-control-regex": "off",
    },
  },
  {
    files: ["server/**/*.mjs", "eslint.config.mjs"],
    languageOptions: { globals: globals.node },
    rules: { eqeqeq: ["error", "always"] },
  },
];
