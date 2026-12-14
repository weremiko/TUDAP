import { PerspectiveCamera, Vector3 } from "./three-camera"

// A fan of bending leaves moves across a stationary image. Project the
// centreline of each sheet and its curled edge, using the same edge to
// clip the incoming panel. No texture deformation or WebGL dependency.
export function turn(canvas: HTMLCanvasElement, incoming: HTMLElement, reverse: boolean) {
  const context = canvas.getContext("2d")
  const width = canvas.clientWidth,
    height = canvas.clientHeight
  if (!context || !width || !height || matchMedia("(prefers-reduced-motion: reduce)").matches) return () => {}
  const dpr = Math.min(devicePixelRatio, 1.6)
  canvas.width = width * dpr
  canvas.height = height * dpr
  const aspect = width / height,
    camera = new PerspectiveCamera(37, aspect, 0.1, 30)
  const distance = 1 / Math.tan((37 * Math.PI) / 360)
  camera.position.set(0, 0, distance)
  camera.updateMatrixWorld()
  const point = new Vector3(),
    start = performance.now(),
    rows = 24
  const alpha = [0, 0.025, 0.075, 0.16, 0.29, 0.46, 0.68, 0.9, 1.16]
  let frame = 0
  context.setTransform(reverse ? -dpr : dpr, 0, 0, dpr, reverse ? width * dpr : 0, 0)
  function stop() {
    cancelAnimationFrame(frame)
    incoming.style.clipPath = ""
    context!.clearRect(0, 0, width, height)
  }
  const draw = (now: number) => {
    const t = Math.min(1, Math.max(0, (now - start) / 985))
    if (t >= 1) {
      stop()
      return
    }
    const x = 1.23 - 1.52 * (0.5 - 0.5 * Math.cos(Math.PI * t)),
      bend = Math.sin(t * Math.PI)
    const polygons = alpha.map((k, layer) =>
      Array.from({ length: rows + 1 }, (_, i) => {
        const y = i / rows,
          curve = 0.114 * (y - 0.48) + 0.072 * Math.sin(y * 3.14 + 2.2 * t)
        const cx = x + (curve + k * (0.12 + 0.05 * y)) * bend
        const cz = bend * (0.065 + 0.1 * Math.sin(k * 2.7 + 0.35) + 0.018 * layer * y)
        point.set((cx * 2 - 1) * aspect, 0, cz).project(camera)
        return (1 + point.x) * 0.5 * width
      }),
    )
    incoming.style.clipPath =
      "polygon(" +
      (reverse ? "0" : "100%") +
      " 0," +
      polygons[0].map((a, i) => (reverse ? width - a : a) + "px " + (i / rows) * 100 + "%").join(",") +
      "," +
      (reverse ? "0" : "100%") +
      " 100%)"
    const ctx = context!
    ctx.clearRect(0, 0, width, height)
    const path = (a: number[], b: number[]) => {
      ctx.beginPath()
      a.forEach((v, i) => ctx.lineTo(v, (i * height) / rows))
      for (let i = rows; i >= 0; i--) ctx.lineTo(b[i], (i * height) / rows)
      ctx.closePath()
    }
    ctx.save()
    ctx.shadowColor = "rgba(0,0,0,.36)"
    ctx.shadowBlur = 27 * dpr
    ctx.shadowOffsetX = (reverse ? 1 : -1) * 16 * dpr
    path(polygons[0], polygons.at(-1)!)
    ctx.fillStyle = "#d9cfc1"
    ctx.fill()
    ctx.restore()
    for (let k = 1; k < polygons.length; k++) {
      const a = polygons[k - 1],
        b = polygons[k]
      path(a, b)
      const g = ctx.createLinearGradient(a[0], 0, Math.max(a[0] + 1, b[0]), 0)
      g.addColorStop(0, "#a09282")
      g.addColorStop(0.28, "#e6ded0")
      g.addColorStop(1, "#fffefa")
      ctx.fillStyle = g
      ctx.fill()
      ctx.lineWidth = 1
      ctx.strokeStyle = "#968774"
      ctx.stroke()
    }
    frame = requestAnimationFrame(draw)
  }
  draw(start)
  return stop
}
