import { spawnSync } from 'node:child_process'
import { copyFileSync, existsSync, mkdirSync } from 'node:fs'
import { homedir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const cargoBin = path.join(process.env.USERPROFILE || homedir(), '.cargo', 'bin')
const cargo = process.platform === 'win32' ? 'cargo.exe' : 'cargo'
const env = { ...process.env, PATH: `${cargoBin}${path.delimiter}${process.env.PATH || ''}` }
const result = spawnSync(cargo, ['build', '--release', '--manifest-path', path.join(here, 'native', 'Cargo.toml')], {
  stdio: 'inherit',
  env,
  cwd: here,
})
if (result.error) {
  console.error(result.error.message)
  process.exit(1)
}
if (result.status !== 0) process.exit(result.status ?? 1)
const binary = path.join(here, 'native', 'target', 'release', process.platform === 'win32' ? 'kalen-launcher.exe' : 'kalen-launcher')
const launcherDir = path.join(here, 'launcher')
if (!existsSync(launcherDir)) mkdirSync(launcherDir, { recursive: true })
const destination = path.join(launcherDir, process.platform === 'win32' ? 'Kalen.exe' : 'Kalen')
copyFileSync(binary, destination)
console.log('Lanzador nativo actualizado en', destination)
