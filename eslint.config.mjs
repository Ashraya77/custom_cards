import js from "@eslint/js";
import ts from "typescript-eslint";

export default [
  { ignores: ["**/dist/**", "**/src/generated/**", "**/.next/**"] },
  js.configs.recommended,
  ...ts.configs.recommended,
];
