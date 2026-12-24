import type { CodegenConfig } from '@graphql-codegen/cli';

const config: CodegenConfig = {
  schema: '../pers-api/api/schema.graphql',
  documents: ['src/graphQL/**/*.{ts,tsx}'],
  generates: {
    './src/generated/graphql.ts': {
      plugins: [
        'typescript-operations',
      ],
      config: {
        withHooks: true,
        withComponent: false,
        withHOC: false,
        avoidOptionals: true,
        enumsAsTypes: true,
        nonOptionalTypename: true,
        onlyOperationTypes: true,
      },
    },
  },
};

export default config;
