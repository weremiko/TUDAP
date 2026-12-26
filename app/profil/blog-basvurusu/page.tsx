'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { submitBlogApplication } from '@/app/actions/blog'
import { SiteHeader } from '@/components/site-header'
import { SiteFooter } from '@/components/site-footer'
import { ContentMediaUpload } from '@/components/content-media-upload'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { ArrowLeft, Download, Send } from 'lucide-react'

export default function BlogApplicationPage() {
  const router = useRouter()
  const [title, setTitle] = useState('')
  const [excerpt, setExcerpt] = useState('')
  const [content, setContent] = useState('')
  const [tags, setTags] = useState('')
  const [contentType, setContentType] = useState<'article' | 'video' | 'slides' | 'audio' | 'document'>('article')
  const [mediaUrl, setMediaUrl] = useState('')
  const [status, setStatus] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    setSaving(true)
    setStatus(null)
    try {
      await submitBlogApplication({ title, excerpt, content, tags, contentType, mediaUrl })
      setStatus('Başvurunuz alındı. Editör veya admin incelemesinden sonra yayımlanacaktır.')
      setTitle(''); setExcerpt(''); setContent(''); setTags(''); setContentType('article'); setMediaUrl('')
      router.refresh()
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Başvuru gönderilemedi.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <SiteHeader />
      <main className="container mx-auto max-w-3xl px-4 py-10 md:py-14 flex-1">
        <Link href="/profil" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-7"><ArrowLeft className="h-4 w-4" />Profile dön</Link>
        <div className="mb-8"><p className="text-xs uppercase tracking-[0.2em] text-accent font-medium">TÜDAP İçerikler</p><h1 className="text-3xl md:text-4xl font-serif font-bold text-foreground mt-2">İçerik başvurusu</h1><p className="text-sm text-muted-foreground mt-2">Yazı, video, slayt, podcast veya belge içeriğinizi gönderin. Yayından önce editör incelemesi yapılır.</p></div>
        <div className="mb-6 flex flex-col gap-3 border-y border-border py-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted-foreground">Başvurunuzu hazırlarken TÜDAP İçerik Yazım Yönergesi’ni kullanabilirsiniz.</p>
          <a href="/documents/icerik-yazim-yonergesi.docx" download="TUDAP-Icerik-Yazim-Yonergesi.docx" className="inline-flex w-fit items-center gap-2 text-sm font-medium text-foreground underline decoration-border underline-offset-4 hover:text-accent">
            <Download className="size-4" aria-hidden="true" />Yönergeyi indir (DOCX)
          </a>
        </div>
        <Card className="p-6">
          <form onSubmit={submit} className="space-y-5">
            <div className="space-y-2"><Label htmlFor="content-type">İçerik türü</Label><select id="content-type" value={contentType} onChange={(event) => { setContentType(event.target.value as typeof contentType); setMediaUrl('') }} className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"><option value="article">Yazı</option><option value="video">Video</option><option value="slides">Slayt</option><option value="audio">Podcast</option><option value="document">Belge / PDF</option></select></div>
            <div className="space-y-2"><Label htmlFor="title">Başlık</Label><Input id="title" value={title} onChange={(event) => setTitle(event.target.value)} required maxLength={180} /></div>
            <div className="space-y-2"><Label htmlFor="excerpt">Kısa özet</Label><Textarea id="excerpt" value={excerpt} onChange={(event) => setExcerpt(event.target.value)} rows={3} maxLength={400} /></div>
            {contentType !== 'article' && (
              <div className="space-y-4">
                <div className="space-y-2"><Label htmlFor="media-url">{contentType === 'video' ? 'Video bağlantısı' : contentType === 'slides' ? 'Slayt bağlantısı' : contentType === 'audio' ? 'Podcast bağlantısı' : 'Belge bağlantısı'}</Label><Input id="media-url" type="text" value={mediaUrl} onChange={(event) => setMediaUrl(event.target.value)} placeholder="https:// veya yüklenen dosya" required /></div>
                <p className="text-xs text-muted-foreground">Bağlantı yerine bilgisayarınızdan dosya da yükleyebilirsiniz.</p>
                <ContentMediaUpload contentType={contentType} mediaUrl={mediaUrl} onMediaUrlChange={setMediaUrl} onUploadingChange={setUploading} />
              </div>
            )}
            <div className="space-y-2"><Label htmlFor="content">{contentType === 'article' ? 'İçerik' : 'Açıklama'}</Label><Textarea id="content" value={content} onChange={(event) => setContent(event.target.value)} rows={14} required /></div>
            <div className="space-y-2"><Label htmlFor="tags">Etiketler</Label><Input id="tags" value={tags} onChange={(event) => setTags(event.target.value)} placeholder="sesbilim, Türkçe, fonetik" /></div>
            {status && <p className="text-sm text-muted-foreground" role="status">{status}</p>}
            <div className="flex justify-end"><Button type="submit" disabled={saving || uploading} className="gap-2"><Send className="h-4 w-4" />{saving ? 'Gönderiliyor…' : uploading ? 'Dosya yükleniyor…' : 'Başvuruyu gönder'}</Button></div>
          </form>
        </Card>
      </main>
      <SiteFooter />
    </div>
  )
}
