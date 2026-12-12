// Copie le moteur OCR (local, WASM) et les données françaises dans public/ocr avant le build.
// Rien n'est envoyé : tout est servi par l'app et chargé seulement quand on scanne un paquet.
import { cpSync, mkdirSync, existsSync } from 'node:fs';
const out = 'public/ocr';
mkdirSync(out, { recursive: true });
const core = 'node_modules/tesseract.js-core';
const files = [
  ['node_modules/tesseract.js/dist/worker.min.js', 'worker.min.js'],
  [`${core}/tesseract-core-lstm.wasm.js`, 'tesseract-core-lstm.wasm.js'],
  [`${core}/tesseract-core-simd-lstm.wasm.js`, 'tesseract-core-simd-lstm.wasm.js'],
  [`${core}/tesseract-core-relaxedsimd-lstm.wasm.js`, 'tesseract-core-relaxedsimd-lstm.wasm.js'],
  ['node_modules/@tesseract.js-data/fra/4.0.0_best_int/fra.traineddata.gz', 'fra.traineddata.gz']
];
for (const [from, to] of files) {
  if (!existsSync(from)) { console.error('OCR : fichier manquant', from); process.exit(1); }
  cpSync(from, `${out}/${to}`);
}
console.log('OCR : moteur et langue copiés dans', out);
