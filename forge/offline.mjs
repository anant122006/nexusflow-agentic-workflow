import { build } from 'vite';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const result = await build({
  build: {
    write: false,
    cssCodeSplit: false,
    rollupOptions: { output: { inlineDynamicImports: true } }
  },
  define: { 'import.meta.env.DEV': 'true' }
});
const output = result.output;
const css = output.find((x) => x.fileName.endsWith('.css')).source;
const js = output.find((x) => x.type === 'chunk' && x.isEntry).code;
const html = readFileSync('index.html', 'utf8').replace(
  '<script type="module" src="/main.tsx"></script>',
  () =>
    '<style>' +
    css +
    '</style><script type="module">' +
    js.replace(/<\/script/gi, '<\\/script') +
    '</script>'
);
mkdirSync('offline', { recursive: true });
writeFileSync('offline/NexusFlow.html', html);
