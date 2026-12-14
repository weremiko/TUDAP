// Three.js 0.181.2. The adjacent ES module is the bundled subset used here.
export class PerspectiveCamera {
  constructor(fov: number, aspect: number, near: number, far: number)
  position: Vector3
  updateMatrixWorld(): void
}
export class Vector3 {
  x: number
  y: number
  z: number
  set(x: number, y: number, z: number): this
  project(camera: PerspectiveCamera): this
}
