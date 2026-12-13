export function pushAllowed(pushedToday: number, limit: number): boolean {
  return pushedToday < limit;
}
