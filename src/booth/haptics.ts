export function hapticTick(): void {
  navigator.vibrate?.(12);
}
