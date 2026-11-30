// Pure, so it can be tested without the image library.

// Tries each setting in order and returns the first result that fits. When
// none fits, the smallest result is returned and `fits` is false.
export async function fitUnder<Step>(
  limit: number,
  steps: readonly Step[],
  encode: (step: Step) => Promise<Uint8Array>,
): Promise<{ bytes: Uint8Array; step: Step; fits: boolean }> {
  let smallest: { bytes: Uint8Array; step: Step } | null = null;
  for (const step of steps) {
    const bytes = await encode(step);
    if (bytes.length <= limit) return { bytes, step, fits: true };
    if (!smallest || bytes.length < smallest.bytes.length) {
      smallest = { bytes, step };
    }
  }
  if (!smallest) throw new Error("fitUnder needs at least one step");
  return { ...smallest, fits: false };
}
