// Genera desktop/icon.ico desde ../frontend/public/icon.svg
// Requiere: npm install --save-dev sharp png-to-ico
import sharp from 'sharp'
import pngToIco from 'png-to-ico'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const svg = path.join(__dirname, '..', 'frontend', 'public', 'icon.svg')
const png = path.join(__dirname, 'icon-256.png')
const ico = path.join(__dirname, 'icon.ico')

await sharp(svg).resize(256, 256).png().toFile(png)
fs.writeFileSync(ico, await pngToIco(png))
console.log('icon.ico generado en', ico)
