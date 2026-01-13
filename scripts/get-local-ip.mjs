import os from 'os'

function getLocalIP() {
  const nets = os.networkInterfaces()

  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      if (net.family === 'IPv4' && !net.internal) {
        return net.address
      }
    }
  }

  return '127.0.0.1'
}

const ip = getLocalIP()
const port = process.env.VITE_PORT || 5173

console.log(`http://${ip}:${port}`)