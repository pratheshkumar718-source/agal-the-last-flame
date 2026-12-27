import { clamp } from '../utils/Helpers.js';

export class CollisionSystem {
  constructor() {
    this.boxes = []; // { id, minX, maxX, minZ, maxZ, active }
    this.circles = []; // { id, x, z, r, active }
    this.shelters = []; // { id, minX, maxX, minZ, maxZ }
    this.worldBounds = { minX: -40, maxX: 40, minZ: -175, maxZ: 46 };
  }

  clear() {
    this.boxes = [];
    this.circles = [];
    this.shelters = [];
  }

  addBox(x, z, width, depth, id = null, active = true) {
    this.boxes.push({
      id,
      minX: x - width / 2,
      maxX: x + width / 2,
      minZ: z - depth / 2,
      maxZ: z + depth / 2,
      active
    });
  }

  addCircle(x, z, r, id = null, active = true) {
    this.circles.push({ id, x, z, r, active });
  }

  addShelter(x, z, width, depth, id = null) {
    this.shelters.push({
      id,
      minX: x - width / 2,
      maxX: x + width / 2,
      minZ: z - depth / 2,
      maxZ: z + depth / 2
    });
  }

  setObstacleActive(id, active) {
    for (const b of this.boxes) {
      if (b.id === id) b.active = active;
    }
    for (const c of this.circles) {
      if (c.id === id) c.active = active;
    }
  }

  isInsideShelter(x, z) {
    for (const s of this.shelters) {
      if (x >= s.minX && x <= s.maxX && z >= s.minZ && z <= s.maxZ) {
        return true;
      }
    }
    return false;
  }

  resolveMovement(x, z, dx, dz, radius, bounds = this.worldBounds) {
    let nx = clamp(x + dx, bounds.minX + radius, bounds.maxX - radius);
    let nz = clamp(z + dz, bounds.minZ + radius, bounds.maxZ - radius);

    // Resolve against active AABB obstacles
    for (const b of this.boxes) {
      if (!b.active) continue;
      const closestX = clamp(nx, b.minX, b.maxX);
      const closestZ = clamp(nz, b.minZ, b.maxZ);
      const distX = nx - closestX;
      const distZ = nz - closestZ;
      const distSq = distX * distX + distZ * distZ;

      if (distSq < radius * radius) {
        const dist = Math.sqrt(distSq);
        if (dist > 0.0001) {
          const push = radius - dist;
          nx += (distX / dist) * push;
          nz += (distZ / dist) * push;
        } else {
          // Inside box fallback push to nearest face
          const leftPen = Math.abs(nx - b.minX);
          const rightPen = Math.abs(b.maxX - nx);
          const topPen = Math.abs(nz - b.minZ);
          const botPen = Math.abs(b.maxZ - nz);
          const m = Math.min(leftPen, rightPen, topPen, botPen);
          if (m === leftPen) nx = b.minX - radius;
          else if (m === rightPen) nx = b.maxX + radius;
          else if (m === topPen) nz = b.minZ - radius;
          else nz = b.maxZ + radius;
        }
      }
    }

    // Resolve against active circular obstacles (trees, pillars, wells, rocks)
    for (const c of this.circles) {
      if (!c.active) continue;
      const distX = nx - c.x;
      const distZ = nz - c.z;
      const minDist = radius + c.r;
      const distSq = distX * distX + distZ * distZ;
      if (distSq < minDist * minDist) {
        const dist = Math.sqrt(distSq) || 0.001;
        const push = minDist - dist;
        nx += (distX / dist) * push;
        nz += (distZ / dist) * push;
      }
    }

    nx = clamp(nx, bounds.minX + radius, bounds.maxX - radius);
    nz = clamp(nz, bounds.minZ + radius, bounds.maxZ - radius);
    return { x: nx, z: nz };
  }
}
