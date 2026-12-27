export interface Vec3 { x: number; y: number; z: number }

/** `from` noktasından `to` noktasına `time` saniyede varan ilk hız (sürtünmesiz). */
export function launchVelocity(from: Vec3, to: Vec3, time: number, gravity: number): Vec3 {
  return {
    x: (to.x - from.x) / time,
    y: (to.y - from.y) / time + 0.5 * gravity * time,
    z: (to.z - from.z) / time,
  };
}
