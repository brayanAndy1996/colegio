import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { MARCA } from '../src/marca.ts'

const leer = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8')

test('El ícono y el título de la página usan la misma marca que las pantallas', () => {
  const icono = leer('public/favicon.svg')
  assert.ok(icono.includes(`d="${MARCA.trazo}"`))
  assert.ok(icono.includes(`stroke-width="${MARCA.grosor}"`))
  assert.ok(icono.includes(`rx="${MARCA.radio}" fill="${MARCA.color}"`))
  assert.match(leer('index.html'), new RegExp(`<title>${MARCA.nombre} `))
})
