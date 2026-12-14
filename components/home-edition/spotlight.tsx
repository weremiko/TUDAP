"use client"
import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { BookOpen, ChevronLeft, ChevronRight, Pause, Play } from "lucide-react"
import type { coverStory } from "./model"
import { turn } from "./leaf"
import "./paper.css"

type Slide = NonNullable<ReturnType<typeof coverStory>>
export function Spotlight({ features, blog, name }: { features: Slide[]; blog: string; name: string }) {
  const slides: Slide[] = features.length
    ? features
    : [
        {
          key: "platform",
          image: "yaprak",
          tone: "#001eb0",
          topic: "TÜDAP",
          line: "Türkçe",
          italic: "Dilbilim",
          teaser: name,
          author: "",
          href: blog,
        },
      ]
  const [slide, setSlide] = useState({ index: 0, last: -1, back: false, serial: 0 })
  const [auto, setAuto] = useState(false)
  const [visible, setVisible] = useState(false)
  const [hover, setHover] = useState(false)
  const root = useRef<HTMLElement>(null),
    paper = useRef<HTMLCanvasElement>(null)
  const swipe = useRef<number[] | null>(null)
  const count = slides.length,
    current = slides[slide.index] || slides[0]
  const running = auto && visible && !hover
  function go(i: number, manual = true) {
    if (manual) setAuto(false)
    const n = (i + count) % count
    if (n !== slide.index)
      setSlide({ index: n, last: slide.index, back: i < slide.index, serial: slide.serial + 1 })
  }
  useEffect(() => {
    const el = root.current!
    const reduce = matchMedia("(prefers-reduced-motion: reduce)")
    const pref = () => setAuto(!reduce.matches)
    pref()
    let shown = false
    const visibility = () => setVisible(shown && !document.hidden)
    const io = new IntersectionObserver(
      ([e]) => {
        shown = e.intersectionRatio > 0.24
        visibility()
      },
      { threshold: [0, 0.25] },
    )
    io.observe(el)
    document.addEventListener("visibilitychange", visibility)
    reduce.addEventListener("change", pref)
    return () => {
      io.disconnect()
      reduce.removeEventListener("change", pref)
      document.removeEventListener("visibilitychange", visibility)
    }
  }, [])
  useLayoutEffect(() => {
    if (!slide.serial || !root.current || !paper.current) return
    const panel = root.current.querySelector<HTMLElement>('[data-page="now"]')
    if (panel) return turn(paper.current, panel, slide.back)
  }, [slide])
  return (
    <section
      ref={root}
      className="paper-theatre"
      aria-label={name}
      aria-roledescription="Slayt gösterisi"
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") go(slide.index + 1)
        if (e.key === "ArrowLeft") go(slide.index - 1)
      }}
      onTouchStart={(e) => {
        swipe.current = [e.touches[0].clientX, e.touches[0].clientY]
      }}
      onTouchEnd={(e) => {
        if (!swipe.current) return
        const [x, y] = swipe.current
        swipe.current = null
        const dx = e.changedTouches[0].clientX - x
        if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(e.changedTouches[0].clientY - y) * 1.6)
          go(slide.index + (dx < 0 ? 1 : -1))
      }}
    >
      <div aria-live={auto ? "off" : "polite"} aria-atomic="true">
        {slides.map((item, i) => {
          const active = item === current
          return (
            <div
              className="paper-scene"
              key={item.key}
              style={{ backgroundColor: item.tone }}
              data-skin={item.key}
              data-page={active ? "now" : i === slide.last ? "before" : "waiting"}
              aria-hidden={!active}
              inert={!active}
            >
              <img
                className="paper-art"
                src={"/anasayfa/" + item.image + ".webp"}
                fetchPriority={i === 0 ? "high" : "low"}
                alt=""
                draggable={false}
              />
              <div className="paper-stage">
                <div className="paper-intro">
                  <div className="paper-subject">
                    <span />
                    {item.topic}
                  </div>
                  {active ? (
                    <h1>
                      {item.line} <em>{item.italic}</em>
                    </h1>
                  ) : (
                    <div className="paper-faux">
                      {item.line}
                      <em>{item.italic}</em>
                    </div>
                  )}
                  {item.teaser && <p>{item.teaser}</p>}
                  {item.author && <div className="paper-byline">{item.author}</div>}
                  <div
                    className="paper-actions"
                    onMouseEnter={() => setHover(true)}
                    onMouseLeave={() => setHover(false)}
                    onFocus={() => setAuto(false)}
                  >
                    <a href={item.href}>
                      <BookOpen size={19} strokeWidth={1.8} />
                      {features.length ? "Yazıyı oku" : "Yazılara göz at"}
                    </a>
                  </div>
                </div>
              </div>
            </div>
          )
        })}
      </div>
      <canvas ref={paper} aria-hidden="true" className="paper-leaf" />
      {count > 1 && (
        <div
          className="paper-controls"
          data-auto={auto}
          onMouseEnter={() => setHover(true)}
          onMouseLeave={() => setHover(false)}
        >
          <button aria-label="Önceki yazı" onClick={() => go(slide.index - 1)}>
            <ChevronLeft />
          </button>
          <button aria-label="Sonraki yazı" onClick={() => go(slide.index + 1)}>
            <ChevronRight />
          </button>
          <div className="paper-time">
            {slides.map((item, i) => (
              <button
                key={item.key}
                aria-label={item.line + " " + item.italic}
                aria-current={slide.index === i ? "true" : undefined}
                onClick={() => go(i)}
              >
                <img alt="" src={"/anasayfa/" + item.image + ".webp"} draggable={false} />
                {slide.index === i && (
                  <span
                    key={slide.serial}
                    style={{ animationPlayState: running ? "running" : "paused" }}
                    onAnimationEnd={() => {
                      if (auto) go(i + 1, false)
                    }}
                  />
                )}
              </button>
            ))}
          </div>
          <button
            aria-label={auto ? "Slaytları durdur" : "Slaytları oynat"}
            onClick={() => {
              setAuto(!auto)
              setHover(false)
            }}
          >
            {auto ? <Pause /> : <Play />}
          </button>
        </div>
      )}
    </section>
  )
}
