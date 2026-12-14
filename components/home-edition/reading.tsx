import { ArrowRight } from "lucide-react"
import { Cover } from "./editorial"
import type { Story } from "./model"
import s from "./home.module.css"

export function Reading({ items, title, blog }: { items: Story[]; title: string; blog: string }) {
  return (
    <section className={s.feed} aria-labelledby="yazilar">
      <div className={s.heading}>
        <h2 id="yazilar">{title || "Yazılar"}</h2>
        <a className={s.line} href={blog}>
          Tüm yazılar <ArrowRight />
        </a>
      </div>
      <div className={s.gallery}>
        {items.map((story) => (
          <a className={s.tile} key={story.slug} href={story.href}>
            <div className={s.print}>
              <Cover story={story} />
            </div>
            <div>
              <h3>{story.title}</h3>
              {story.excerpt && <div className={s.summary}>{story.excerpt}</div>}
              <p>{[story.author, story.day].filter(Boolean).join(" · ")}</p>
            </div>
          </a>
        ))}
      </div>
    </section>
  )
}
