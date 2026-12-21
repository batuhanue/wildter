import chromium from '/tmp/wildter-check/node_modules/@sparticuz/chromium/build/index.js'
process.env.SOIL_CHROMIUM=await chromium.executablePath()
process.env.SOIL_ARGS=JSON.stringify(chromium.args)
await import('./soil-browser.mjs')
