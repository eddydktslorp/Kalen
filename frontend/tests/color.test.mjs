import assert from 'node:assert/strict'
import { hexToHsl, hslToHex, isHexColor, normalizeHexColor } from '../src/lib/color.ts'

assert.equal(normalizeHexColor('#ABC'), '#aabbcc')
assert.equal(normalizeHexColor('abc123'), '#abc123')
assert.equal(normalizeHexColor('#abcd'), null)
assert.equal(normalizeHexColor('rojo'), null)
assert.equal(isHexColor('#aabbcc'), true)
assert.equal(isHexColor('#abc'), false)

assert.deepEqual(hexToHsl('#ff0000'), { h: 0, s: 100, l: 50 })
assert.equal(Math.round(hexToHsl('#00ff00').h), 120)
assert.equal(Math.round(hexToHsl('#0000ff').h), 240)
assert.equal(hexToHsl('#808080').s, 0)

assert.equal(hslToHex(0, 100, 50), '#ff0000')
assert.equal(hslToHex(120, 100, 50), '#00ff00')
assert.equal(hslToHex(240, 100, 50), '#0000ff')
assert.equal(hslToHex(-60, 50, 40), hslToHex(300, 50, 40))
const color = hslToHex(212, 64, 47)
assert.ok(isHexColor(color))
assert.ok(Math.abs(hexToHsl(color).h - 212) < 1)

console.log('color: 3 pruebas correctas')
