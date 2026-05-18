declare module 'downsample-lttb' {
  export function processData<T extends [number, number]>(data: T[], threshold: number): T[]
  const _default: { processData: typeof processData }
  export default _default
}
