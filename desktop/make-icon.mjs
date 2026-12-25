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
const androidRes = path.join(__dirname, '..', 'frontend', 'android', 'app', 'src', 'main', 'res')

await sharp(svg).resize(256, 256).png().toFile(png)
fs.writeFileSync(ico, await pngToIco(png))

const densities = [
  ['mdpi', 48, 108],
  ['hdpi', 72, 162],
  ['xhdpi', 96, 216],
  ['xxhdpi', 144, 324],
  ['xxxhdpi', 192, 432],
]
for (const [density, legacy, foreground] of densities) {
  const folder = path.join(androidRes, `mipmap-${density}`)
  const full = await sharp(svg).resize(legacy, legacy).png().toBuffer()
  fs.writeFileSync(path.join(folder, 'ic_launcher.png'), full)
  fs.writeFileSync(path.join(folder, 'ic_launcher_round.png'), full)
  const scaled = Math.round(foreground * 0.68)
  const art = await sharp(svg).resize(scaled, scaled).png().toBuffer()
  await sharp({ create: { width: foreground, height: foreground, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite([{ input: art, gravity: 'center' }])
    .png()
    .toFile(path.join(folder, 'ic_launcher_foreground.png'))
}

console.log('icon.ico e iconos Android generados')
