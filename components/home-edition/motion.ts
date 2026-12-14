import { useEffect, type RefObject } from "react"

export function useMotion(page: RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    if (!page.current) return
    const scenes = Array.from(page.current.querySelectorAll<HTMLElement>("[data-scene]"))
    const reduce = matchMedia("(prefers-reduced-motion: reduce)")
    let frame = 0
    function update() {
      frame = 0
      const vh = window.innerHeight
      const rects = scenes.map((el) => el.getBoundingClientRect())
      scenes.forEach((el, i) => {
        const { top, height, bottom } = rects[i]
        if (top > vh + 50 || bottom < -50) return
        const t = reduce.matches ? 0.5 : Math.min(1, Math.max(0, (vh - top) / (vh + height)))
        el.style.setProperty("--pan", String(t - 0.5))
        el.style.setProperty(
          "--in",
          String(reduce.matches ? 1 : Math.max(0, Math.min(1, (vh - top) / Math.min(height, vh * 0.65)))),
        )
      })
    }
    const request = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    const size = new ResizeObserver(request)
    size.observe(page.current)
    update()
    window.addEventListener("scroll", request, { passive: true })
    window.addEventListener("resize", request)
    reduce.addEventListener("change", request)
    return () => {
      size.disconnect()
      cancelAnimationFrame(frame)
      window.removeEventListener("scroll", request)
      window.removeEventListener("resize", request)
      reduce.removeEventListener("change", request)
    }
  }, [page])
}
