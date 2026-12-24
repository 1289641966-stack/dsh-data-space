import { executable } from './environment.js'
import { spawn as nodeSpawn } from 'node:child_process'
import path from 'node:path'

/**
 * Build a small best-effort desktop integration that highlights one stored
 * file in the host file manager. Delivery only; errors resolve false rather
 * than crashing the Host process.
 */
export function makeRevealer({ platform = process.platform, spawn = nodeSpawn } = {}) {
  return function revealFile(filePath) {
    return new Promise((resolve) => {
      let command
      let args
      if (platform === 'win32') {
        command = 'explorer.exe'
        args = ['/select,', filePath]
      } else if (platform === 'darwin') {
        command = 'open'
        args = ['-R', filePath]
      } else {
        command = 'xdg-open'
        args = [path.dirname(filePath)]
        if (spawn === nodeSpawn && !executable(command) && executable('gio')) {
          command = executable('gio')
          args.unshift('open')
        }
      }
      let settled = false
      const finish = (value) => {
        if (settled) return
        settled = true
        resolve(value)
      }
      try {
        const child = spawn(command, args, { detached: true, stdio: 'ignore', windowsHide: false })
        child.once?.('error', () => finish(false))
        child.once?.('spawn', () => {
          try { child.unref?.() } catch { /* no-op */ }
          finish(true)
        })
      } catch {
        finish(false)
      }
    })
  }
}
