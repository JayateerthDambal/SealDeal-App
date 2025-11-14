import tseslint from "typescript-eslint";
import globals from "globals";

export default tseslint.config(
  // Ignore compiled + deps
  {
    ignores: ["lib/", "node_modules/"],
  },

  // Use recommended configs
  ...tseslint.configs.recommended,

  {
    languageOptions: {
      globals: {
        ...globals.node,
      },
    },
    rules: {
      "no-unused-vars": "off",
      "@typescript-eslint/no-unused-vars": ["warn", { argsIgnorePattern: "^_" }],
      "@typescript-eslint/no-explicit-any": "warn",
      quotes: ["warn", "double"],
      indent: ["warn", 2],
    },
  }
);
