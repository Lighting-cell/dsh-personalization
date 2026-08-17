// Build dsh-personalization: the browser-half client bundle (the
// window.__ModuleLoader__.load handoff format consumed by the DSH client
// module system) plus the plain-ESM host half. esbuild is resolved from the
// harness checkout's store when it is not installed next to this package.
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'

const HERE = dirname(fileURLToPath(import.meta.url))

// The shell's frozen module table (packages/client/web/src/platform.ts).
const PLATFORM_MODULES = [
  'react', 'react/jsx-runtime', 'react-dom', 'react-dom/client', '@deepseek-ai/cordis',
  '@deepseek-ai/dsh-client-ui-slots',
  '@deepseek-ai/dsh-client-web-react',
  '@deepseek-ai/dsh-client-ui-primitives',
  '@deepseek-ai/dsh-client-ui-attachment',
  '@deepseek-ai/dsh-client-schema-form',
]

const define = {
  'process.env.NODE_ENV': JSON.stringify(process.env.NODE_ENV ?? 'production'),
  'import.meta.env.MODE': JSON.stringify(process.env.NODE_ENV ?? 'production'),
  'import.meta.env': JSON.stringify({ MODE: process.env.NODE_ENV ?? 'production' }),
}

await build({
  entryPoints: [join(HERE, 'src', 'client', 'index.ts')],
  bundle: true,
  format: 'cjs',
  platform: 'browser',
  target: 'es2020',
  jsx: 'automatic',
  outfile: join(HERE, 'lib', 'client.js'),
  external: [...PLATFORM_MODULES, '@deepseek-ai/dsh-client-runtime/client'],
  define,
  sourcemap: true,
  banner: {
    js: 'window.__ModuleLoader__.load({ id: "dsh-personalization", factory: (require) => {\n'
      + 'var module = { exports: {} }; var exports = module.exports;',
  },
  footer: { js: 'return module.exports; } });' },
})

await build({
  entryPoints: [join(HERE, 'src', 'index.ts')],
  bundle: false,
  format: 'esm',
  platform: 'node',
  target: 'es2022',
  outfile: join(HERE, 'lib', 'index.js'),
  sourcemap: false,
})

console.log('dsh-personalization: built lib/client.js and lib/index.js')
