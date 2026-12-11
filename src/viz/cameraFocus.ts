export interface NodeFocusView {
  id: string;
  target: [number, number, number];
  idealPos: [number, number, number];
  bestDir: [number, number, number];
}

export interface NodeFocusInput {
  id: string;
  tier: 'item' | 'facet' | 'trait' | 'meta';
  x: number;
  y: number;
  z: number;
}

/**
 * Computes the best unobstructed outward 3/4 camera framing for any node in the 3D tower.
 * Returns both the initial auto-zoom pose and the normalized unit direction vector `bestDir`
 * so subsequent user zoom-ins steer cleanly toward the ball's clearest viewing angle.
 */
export function computeNodeFocusView(
  pos: NodeFocusInput,
  radius: number,
  isMobile: boolean
): NodeFocusView {
  const target: [number, number, number] = [pos.x, pos.y + radius * 1.15, pos.z];

  // Blend outward radial direction with front-isometric so back-slab spheres are viewed
  // from outside the slab without foreground spheres blocking them.
  const radialDist = Math.hypot(pos.x, pos.z);
  const frontX = 0.56;
  const frontZ = 0.83;

  let dirX = frontX;
  let dirZ = frontZ;
  if (radialDist >= 0.75) {
    const outX = pos.x / radialDist;
    const outZ = pos.z / radialDist;
    dirX = outX * 0.78 + frontX * 0.22;
    dirZ = outZ * 0.78 + frontZ * 0.22;
    const len = Math.hypot(dirX, dirZ) || 1;
    dirX /= len;
    dirZ /= len;
  }

  let horizDist = isMobile ? 4.5 : 3.9;
  let elevY = 2.0;
  if (pos.tier === 'trait') {
    horizDist = isMobile ? 5.5 : 4.7;
    elevY = 2.3;
  } else if (pos.tier === 'meta') {
    horizDist = isMobile ? 6.3 : 5.4;
    elevY = 2.5;
  }

  const idealPos: [number, number, number] = [
    target[0] + dirX * horizDist,
    target[1] + elevY,
    target[2] + dirZ * horizDist,
  ];

  const dx = idealPos[0] - target[0];
  const dy = idealPos[1] - target[1];
  const dz = idealPos[2] - target[2];
  const dLen = Math.hypot(dx, dy, dz) || 1;

  return {
    id: pos.id,
    target,
    idealPos,
    bestDir: [dx / dLen, dy / dLen, dz / dLen],
  };
}
