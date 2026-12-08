#!/usr/bin/env node
/**
 * Generates the PWA icons with no image dependencies.
 * Draws a gradient tile with a white card holding three "attention" rows.
 * Output: public/icons/*.png (RGBA, anti-aliased via 3x supersampling).
 */
import { deflateSync } from 'node:zlib'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const outDir = join(here, '..', 'public', 'icons')
mkdirSync(outDir, { recursive: true })

const CRC_TABLE = (() => {
  const table = new Uint32Array(256)
  for (let n = 0; n < 256; n++) {
    let c = n
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    table[n] = c >>> 0
  }
  return table
})()

function crc32(buf) {
  let c = 0xffffffff
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

function chunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii')
  const body = Buffer.concat([typeBuf, data])
  const out = Buffer.alloc(body.length + 8)
  out.writeUInt32BE(data.length, 0)
  body.copy(out, 4)
  out.writeUInt32BE(crc32(body), body.length + 4)
  return out
}

function encodePng(width, height, rgba) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(width, 0)
  ihdr.writeUInt32BE(height, 4)
  ihdr[8] = 8 // bit depth
  ihdr[9] = 6 // RGBA
  ihdr[10] = 0
  ihdr[11] = 0
  ihdr[12] = 0

  const stride = width * 4
  const raw = Buffer.alloc((stride + 1) * height)
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride)
  }
  const idat = deflateSync(raw, { level: 9 })
  return Buffer.concat([
    signature,
    chunk('IHDR', ihdr),
    chunk('IDAT', idat),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

function mix(a, b, t) {
  return [
    Math.round(a[0] + (b[0] - a[0]) * t),
    Math.round(a[1] + (b[1] - a[1]) * t),
    Math.round(a[2] + (b[2] - a[2]) * t),
  ]
}

function inRoundedRect(x, y, x0, y0, x1, y1, r) {
  if (x < x0 || x > x1 || y < y0 || y > y1) return false
  const dx = Math.max(x0 + r - x, 0, x - (x1 - r))
  const dy = Math.max(y0 + r - y, 0, y - (y1 - r))
  return dx * dx + dy * dy <= r * r
}

function inCircle(x, y, cx, cy, r) {
  const dx = x - cx
  const dy = y - cy
  return dx * dx + dy * dy <= r * r
}

function sample(x, y, size, insetRatio) {
  // Background: indigo gradient with a soft top highlight.
  let color = mix([99, 102, 241], [43, 40, 120], y / size)
  const glow = Math.max(0, 1 - Math.hypot(x - size * 0.25, y - size * 0.1) / (size * 0.75))
  color = mix(color, [129, 140, 248], glow * 0.35)

  // White card.
  const inset = size * insetRatio
  const cardX0 = inset
  const cardY0 = inset
  const cardX1 = size - inset
  const cardY1 = size - inset
  const cardR = size * 0.115
  if (inRoundedRect(x, y, cardX0, cardY0, cardX1, cardY1, cardR)) {
    color = [250, 250, 253]
    const cs = cardX1 - cardX0
    const rowYs = [0.315, 0.5, 0.685].map((f) => cardY0 + cs * f)
    const dotX = cardX0 + cs * 0.165
    const dotR = cs * 0.072
    const colors = [
      [245, 158, 11],
      [6, 182, 212],
      [16, 185, 129],
    ]
    const barX = cardX0 + cs * 0.305
    const widths = [0.55, 0.42, 0.49]
    const barH = cs * 0.082
    const barR = barH / 2

    for (let i = 0; i < 3; i++) {
      if (inCircle(x, y, dotX, rowYs[i], dotR)) {
        color = colors[i]
      }
      const bx1 = barX + cs * widths[i]
      if (inRoundedRect(x, y, barX, rowYs[i] - barH / 2, bx1, rowYs[i] + barH / 2, barR)) {
        color = [49, 46, 129]
      }
    }
  }

  return color
}

function render(size, insetRatio, samples = 3) {
  const rgba = Buffer.alloc(size * size * 4)
  let offset = 0
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let r = 0
      let g = 0
      let b = 0
      for (let sy = 0; sy < samples; sy++) {
        for (let sx = 0; sx < samples; sx++) {
          const px = x + (sx + 0.5) / samples
          const py = y + (sy + 0.5) / samples
          const [cr, cg, cb] = sample(px, py, size, insetRatio)
          r += cr
          g += cg
          b += cb
        }
      }
      const n = samples * samples
      rgba[offset++] = Math.round(r / n)
      rgba[offset++] = Math.round(g / n)
      rgba[offset++] = Math.round(b / n)
      rgba[offset++] = 255
    }
  }
  return rgba
}

const targets = [
  { file: 'icon-192.png', size: 192, inset: 0.1875 },
  { file: 'icon-512.png', size: 512, inset: 0.1875 },
  { file: 'icon-maskable-512.png', size: 512, inset: 0.215 },
  { file: 'apple-touch-icon-180.png', size: 180, inset: 0.1875 },
]

for (const target of targets) {
  const rgba = render(target.size, target.inset)
  writeFileSync(join(outDir, target.file), encodePng(target.size, target.size, rgba))
  console.log(`wrote public/icons/${target.file} (${target.size}x${target.size})`)
}
