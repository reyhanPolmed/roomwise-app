import type { Shift, Viewer } from "./types";

export function canUseSession(
  viewer: Viewer | null,
  shift: Shift | null,
): boolean {
  return (
    !!viewer &&
    !!shift &&
    (viewer.allowedShifts ?? [viewer.shift]).includes(shift)
  );
}
