export function withTimeout<T>(promise: Promise<T>, ms: number, label?: string): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`Timeout after ${ms}ms${label ? `: ${label}` : ''}`))
    }, ms)
    promise.then(
      (val) => { clearTimeout(timer); resolve(val) },
      (err) => { clearTimeout(timer); reject(err) },
    )
  })
}

export async function collectAsyncGen<T>(
  gen: AsyncGenerator<T>,
  limit: number,
  timeoutMs: number,
): Promise<T[]> {
  const results: T[] = []
  const deadline = Date.now() + timeoutMs
  try {
    for await (const item of gen) {
      results.push(item)
      if (results.length >= limit || Date.now() > deadline) break
    }
  } catch {
    // keep what we got
  }
  return results
}
