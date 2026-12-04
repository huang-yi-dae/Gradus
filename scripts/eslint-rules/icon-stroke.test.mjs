import { RuleTester } from "eslint";

import iconStroke from "./icon-stroke.mjs";

const ruleTester = new RuleTester({
  languageOptions: {
    ecmaVersion: "latest",
    sourceType: "module",
    parserOptions: {
      ecmaFeatures: {
        jsx: true,
      },
    },
  },
});

ruleTester.run("gradus/icon-stroke", iconStroke, {
  valid: [
    "<Check strokeWidth={2} />",
    "<Check strokeWidth=\"2\" />",
    "<Circle strokeWidth={stroke} />",
    "<svg strokeWidth={1.5} />",
  ],
  invalid: [
    {
      code: "<Check strokeWidth={1.5} />",
      errors: [{ message: /strokeWidth=\{2\}/ }],
    },
    {
      code: "<Plus strokeWidth={2.2} />",
      errors: [{ message: /strokeWidth=\{2\}/ }],
    },
  ],
});
