const fs = require("fs")
const { spawn } = require("child_process")

const command = process.argv[2]
if (command !== "dev" && command !== "start") {
  console.error('Usage: node scripts/next-with-port.js <dev|start>')
  process.exit(1)
}

let port = 3000
if (fs.existsSync(".env")) {
  const match = fs.readFileSync(".env", "utf8").match(/^PORT=(\d+)/m)
  if (match) port = match[1]
}

const child = spawn("next", [command, "-p", String(port)], {
  stdio: "inherit",
  shell: true,
})

child.on("exit", (code, signal) => {
  if (signal) process.kill(process.pid, signal)
  process.exit(code ?? 0)
})
