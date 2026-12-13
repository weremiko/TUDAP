"use client"

import Link from "next/link"
import { useEffect, useMemo, useRef, useState } from "react"
import { ChevronLeft, ChevronRight, Pause, Play, Search } from "lucide-react"
import { createGlossarySlug } from "@/lib/glossary-slug"
import { safeLink, type Item, type Story } from "./model"
import s from "./home.module.css"

function fold(text: string) {
  return text.trim().toLocaleLowerCase("tr").replaceAll("ı", "i").normalize("NFD").replace(/[\u0300-\u036f]/g, "")
}

type FinderProps = {
  items: Item[]
  terms: { term: string; id: number }[]
  label: string
  example: string
  submit: string
}

export function Finder({ items, terms, label, example, submit }: FinderProps) {
  const [query, setQuery] = useState("")
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const ref = useRef<HTMLInputElement>(null)
  const list = useRef<HTMLDivElement>(null)
  const index = useMemo(() => [
    ...items,
    ...terms.map(({ term, id }) => ({ title: term, href: "/terim-sozlugu/" + createGlossarySlug(term,id), kind: "Terim", keywords: "" })),
  ].map(item => ({ item, title: fold(item.title), text: fold(item.title + " " + (item.keywords || "")) })), [items, terms])

  const value = fold(query)
  const matches = !value ? items.slice(0,4) : index
    .filter(row => value.split(/\s+/).every(w => row.text.includes(w)))
    .sort((a,b) => Number(b.title === value) - Number(a.title === value) ||
      Number(b.title.startsWith(value)) - Number(a.title.startsWith(value)))
    .slice(0,5).map(row => row.item)
  if (value) matches.push({ title: "“" + query.trim() + "”", kind:"Sözlükte ara", href:"/terim-sozlugu?search=" + encodeURIComponent(query.trim()) })

  useEffect(() => {
    const shortcut = (e: KeyboardEvent) => {
      if (e.key !== "/" || e.altKey || e.ctrlKey || e.metaKey || document.querySelector('[role="dialog"]')) return
      if (e.target instanceof HTMLElement && e.target.closest("input, textarea, select, [contenteditable]")) return
      e.preventDefault()
      ref.current?.focus()
      ref.current?.select()
    }
    window.addEventListener("keydown",shortcut)
    return () => window.removeEventListener("keydown",shortcut)
  }, [])
  useEffect(() => {
    if (active >= 0) list.current?.children[active]?.scrollIntoView({ block:"nearest" })
  }, [active])
  function close() { setOpen(false); setActive(-1) }

  return <form className={s.find} action="/terim-sozlugu" method="get" role="search"
    onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) close() }}
    onSubmit={e => {
      if (open && active >= 0) {
        e.preventDefault()
        list.current?.querySelectorAll("a")[active]?.click()
      } else if (!value) {
        e.preventDefault()
        ref.current?.focus()
      }
    }}>
    <label htmlFor="home-search">Ne arıyorsunuz?</label>
    <div className={s.field}>
      <button type="submit" aria-label={submit || "Ara"}><Search aria-hidden /></button>
      <input ref={ref} id="home-search" type="search" name="search" autoComplete="off" role="combobox"
        aria-label={label || "Terim ara"} aria-autocomplete="list" aria-expanded={open} aria-controls="home-options"
        aria-activedescendant={open && active >= 0 ? "result-" + active : undefined}
        placeholder="Terim, araç veya yazı ara" title={example} value={query}
        onFocus={() => setOpen(true)} onClick={() => setOpen(true)}
        onChange={e => { setQuery(e.target.value); setActive(-1); setOpen(true) }}
        onKeyDown={e => {
          if (e.key === "Escape") { e.preventDefault(); close(); return }
          if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return
          e.preventDefault()
          setOpen(true)
          const step = e.key === "ArrowDown" ? 1 : -1
          setActive(active < 0 ? (step > 0 ? 0 : matches.length-1) : (active + step + matches.length) % matches.length)
        }}/>
      {!query && <kbd>/</kbd>}
    </div>
    <div className={s.results} id="home-options" role="listbox" aria-label="Öneriler" ref={list} hidden={!open}>
      {open && matches.map(({ title, href, kind }, i) =>
        <Link prefetch={false} role="option" key={href + i} id={"result-" + i} href={href} aria-selected={i === active}
          onMouseDown={e => e.preventDefault()} onClick={() => { close(); ref.current?.blur() }}>
          <span>{title}</span><small>{kind}</small>
        </Link>)}
    </div>
  </form>
}

const tones = ["#1d4569", "#993428", "#204d44", "#342c66"]
export function Cover({ story }: { story: Story }) {
  if (story.cover) return <img src={"/anasayfa/" + story.cover + ".webp"} alt="" draggable={false}/>
  const hash = Array.from(story.slug).reduce((h,c) => (h*31+c.charCodeAt(0))>>>0, 31)
  const glyphs = (story.title.match(/\p{L}/gu) || ["a","b"]).slice(0,2)
  return <svg className={s.generated} aria-hidden viewBox="0 0 1000 500" preserveAspectRatio="xMidYMid slice">
    <rect width="1000" height="500" fill={tones[hash%tones.length]}/>
    <circle cx="675" cy="242" r="210" fill="#f95833"/>
    {Array.from({ length:28 }, (_,i) => <path key={i} d={`M -10 ${100+i*12} Q 360 ${-310+i*23} 590 ${265+i*9} T 1050 ${90+i*9}`} fill="none" stroke="#fff5e9" opacity=".42" strokeWidth="1.3"/>)}
    <text x="130" y="405" fill="#fff5e9" fontFamily="Georgia, serif" fontSize="480" fontStyle="italic">{glyphs[0]}</text>
    <text x="670" y="340" textAnchor="middle" fill="#101b28" fontSize="320" fontWeight="700">{glyphs[1] || "ə"}</text>
  </svg>
}

export function Spotlight({ stories, home }: { stories: Story[]; home: Record<string,string> }) {
  const [position, setPosition] = useState(0)
  const [paused, setPaused] = useState(false)
  const [line, setLine] = useState(0)
  const touch = useRef<[number,number] | null>(null)
  const art = useRef<HTMLDivElement>(null)
  const headlines = useMemo(() => home.hero_headlines.split("\n").map(t => t.trim()).filter(Boolean), [home.hero_headlines])
  const total = stories.length + 1
  const current = position % total
  const promo = current === stories.length
  const story = stories[current] ?? {
    slug:"tudap", title:headlines[line % headlines.length] || home.hero_eyebrow,
    kind:"TÜDAP", excerpt:home.hero_description, cover:"", author:"", day:"",
    href:safeLink(home.hero_primary_href, "/cevirici"),
  }
  function move(delta:number) { setPosition(i => (i+delta+total)%total) }
  useEffect(() => {
    const motion = matchMedia("(prefers-reduced-motion: reduce)")
    setPaused(motion.matches)
    const change = () => setPaused(motion.matches)
    motion.addEventListener("change",change)
    return () => motion.removeEventListener("change",change)
  }, [])
  useEffect(() => {
    if (!promo || paused || headlines.length < 2) return
    const timer = setInterval(() => setLine(i => (i+1)%headlines.length), 5200)
    return () => clearInterval(timer)
  },[promo,paused,headlines])
  const read = story.kind === "Video" ? "Videoyu izle" : story.kind === "Ses" ? "Kaydı dinle" : story.kind === "Yazı" ? "Yazıyı oku" : "İçeriği aç"
  return <section className={s.spot} aria-label="Öne çıkanlar" aria-roledescription="Slayt gösterisi"
    onKeyDown={e => {
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") { e.preventDefault(); move(e.key === "ArrowRight" ? 1 : -1) }
    }}>
    <div ref={art} className={s.art} data-cover={story.cover} data-still={paused}
      onPointerMove={e => {
        if (paused || e.pointerType !== "mouse") return
        const rect = e.currentTarget.getBoundingClientRect()
        art.current?.style.setProperty("--dx",((e.clientX-rect.left)/rect.width-.5)*16+"px")
        art.current?.style.setProperty("--dy",((e.clientY-rect.top)/rect.height-.5)*18+"px")
      }}
      onTouchStart={e => {touch.current = [e.touches[0].clientX,e.touches[0].clientY]}}
      onTouchEnd={e => {
        if (!touch.current) return
        const dx = e.changedTouches[0].clientX - touch.current[0]
        const dy = e.changedTouches[0].clientY - touch.current[1]
        if (Math.abs(dx)>48 && Math.abs(dx)>Math.abs(dy)*1.6) move(dx<0?1:-1)
        touch.current=null
      }}>
      <Link href={story.href} key={story.slug} aria-label={story.title} className={s.visual}>
        <Cover story={story}/>
        {story.cover==="edinim" && <span aria-hidden className={s.typeCloud}>
          {Array.from("ə·m•aı·şö•ɯ").map((c,i) => <i key={i} style={{left:(26+i*2.65)+"%", top:(i%2 ? 68+Math.sin(i*9)*6 : 23+Math.sin(i*8)*6)+"%", animationDelay:-i*.81+"s"}}>{c}</i>)}
        </span>}
      </Link>
      <button className={s.motion} type="button" aria-label={paused?"Hareketi başlat":"Hareketi duraklat"} onClick={()=>setPaused(v=>!v)}>
        {paused?<Play/>:<Pause/>}
      </button>
    </div>
    <div className={s.caption}>
      <div className={s.meta}><span className={s.tag}>{promo?"Platform":"Öne çıkan"}</span>
        <span className={s.day}>{promo ? home.hero_eyebrow : story.day}</span>
        {total>1 && <div className={s.controls}>
          <small>{String(current+1).padStart(2,"0")} / {String(total).padStart(2,"0")}</small>
          <button onClick={()=>move(-1)} aria-label="Önceki manşet"><ChevronLeft/></button>
          <button onClick={()=>move(1)} aria-label="Sonraki manşet"><ChevronRight/></button>
        </div>}
      </div>
      <div aria-live="polite" key={story.slug} className={s.copy}>
        <h1 data-long={story.title.length>55}><Link href={story.href}>{story.title}</Link></h1>
        {story.excerpt && <p>{story.excerpt}</p>}
        <div className={s.by}><Link className={s.under} href={story.href}>{promo?home.hero_primary_label:read}</Link>
          {promo ? <Link className={s.under} href={safeLink(home.hero_secondary_href,"/terim-sozlugu")}>{home.hero_secondary_label}</Link> : <span>{story.author}</span>}
        </div>
        {promo && <div className={s.stats}>{[1,2,3].map(n=><span key={n}><b>{home["stat_"+n+"_value"]}</b> {home["stat_"+n+"_label"]}</span>)}</div>}
      </div>
    </div>
  </section>
}
