import { execSync } from 'node:child_process'

const deviceName = process.argv[2]

if (!deviceName) {
  console.error('❌ Please provide device name, e.g. "iPhone 16 Pro"')
  process.exit(1)
}

const output = execSync('xcrun simctl list devices available', {
  encoding: 'utf8'
})

const line = output
  .split('\n')
  .find(l => l.includes(deviceName) && l.includes('(') && l.includes(')'))

if (!line) {
  console.error(`❌ Device not found: ${deviceName}`)
  process.exit(1)
}

const match = line.match(/\(([A-F0-9-]+)\)/)

if (!match) {
  console.error('❌ Failed to parse device UUID')
  process.exit(1)
}

console.log(match[1])