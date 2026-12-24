// Takes the sharing picture from the built first page. Needs `npm start`. Run build again afterwards.
import { writeFile } from 'node:fs/promises';
import { open } from './chrome.mjs';
const c = await open(); await c.size(1200, 630, 1); await c.go('http://localhost:4175/');
await c.run(`document.querySelector('.home footer').remove()`);
await writeFile(new URL('../src/og.png', import.meta.url), await c.shot()); await c.close();
