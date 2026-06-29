export function hammingDistance(a: string, b: string): number {
  const xor = BigInt(`0x${a}`) ^ BigInt(`0x${b}`);
  let count = 0;
  let n = xor;
  while (n > 0n) {
    count += Number(n & 1n);
    n >>= 1n;
  }
  return count;
}
