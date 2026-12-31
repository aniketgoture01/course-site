import 'server-only'
import https from 'node:https'

type PostResult = { status: number; json: unknown }

/**
 * POST JSON to VdoCipher. Node's global fetch times out connecting to
 * dev.vdocipher.com on this network; `https` over IPv4 reaches it.
 */
export function postVdoCipher(url: string, apiSecret: string, body: unknown): Promise<PostResult> {
  const payload = JSON.stringify(body)
  return new Promise((resolve, reject) => {
    const req = https.request(
      url,
      {
        method: 'POST',
        family: 4,
        timeout: 15_000,
        headers: {
          Accept: 'application/json',
          Authorization: `Apisecret ${apiSecret}`,
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(payload),
        },
      },
      (res) => {
        const chunks: Buffer[] = []
        res.on('data', (chunk) => chunks.push(chunk))
        res.on('end', () => {
          const text = Buffer.concat(chunks).toString('utf8')
          let json: unknown = null
          try {
            json = text ? JSON.parse(text) : null
          } catch {
            json = null
          }
          resolve({ status: res.statusCode ?? 0, json })
        })
      },
    )
    req.on('timeout', () => req.destroy(new Error('VdoCipher request timed out')))
    req.on('error', reject)
    req.end(payload)
  })
}
