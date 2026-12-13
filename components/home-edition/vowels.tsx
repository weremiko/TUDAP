"use client"

import { useEffect, useRef, useState } from "react"
import s from "./home.module.css"

// Broad IPA labels and approximate formant targets for synthetic demonstrations.
const vowels = [
  ["a","a","arka, düz, geniş",760,1250,2570],
  ["e","e","ön, düz, geniş",505,1930,2740],
  ["ı","ɯ","arka, düz, dar",370,1420,2480],
  ["i","i","ön, düz, dar",283,2270,3020],
  ["o","o","arka, yuvarlak, geniş",490,870,2420],
  ["ö","ø","ön, yuvarlak, geniş",465,1580,2390],
  ["u","u","arka, yuvarlak, dar",320,775,2210],
  ["ü","y","ön, yuvarlak, dar",305,1740,2370],
] as const

const tones = vowels.map(([,,,f1,f2,f3]) => {
  const spectrum = Array.from({length:36}, (_,i) => {
    const f=116*(i+1)
    const band=(center:number, width:number) => 1/(1+((f-center)/width)**2)
    return (band(f1,60)+.51*band(f2,80)+.25*band(f3,108)+.07*band(3450,180)+.088/(i+1))/(1+f/3700)
  })
  const total=spectrum.reduce((a,b)=>a+b,0)
  const amplitudes=spectrum.map(v=>v/total)
  const points=Array.from({length:600},(_,i)=>{
    const u=i/599
    const v=amplitudes.reduce((value,a,j)=>value+a*Math.sin(20*u*(j+1)),0)
    return i+","+(80-86*v*Math.pow(Math.sin(Math.PI*u),.6)).toFixed(2)
  }).join(" ")
  return {amplitudes,points}
})

function createVoice() {
  const audio=new AudioContext()
  const gain=audio.createGain()
  gain.gain.value=0
  gain.connect(audio.destination)
  let bank: { source: OscillatorNode; volume: GainNode }[]=[]
  let timeout: ReturnType<typeof setTimeout> | undefined
  function stop(){
    clearTimeout(timeout)
    const t=audio.currentTime
    gain.gain.cancelScheduledValues(t)
    gain.gain.setTargetAtTime(0,t,.025)
    bank.forEach(({source}) => source.stop(t+.14))
    bank=[]
  }
  function play(n:number,holding:boolean) {
    clearTimeout(timeout)
    if(audio.state==="suspended") void audio.resume()
    const t=audio.currentTime
    if(!bank.length)bank=tones[n].amplitudes.map((a,i)=>{
      const source=audio.createOscillator(),volume=audio.createGain()
      source.frequency.value=116*(i+1)
      volume.gain.value=a
      source.connect(volume).connect(gain)
      source.start()
      return { source,volume }
    })
    bank.forEach(({volume},i)=>volume.gain.setTargetAtTime(tones[n].amplitudes[i],t,.035))
    gain.gain.setTargetAtTime(.37,t,.018)
    timeout=setTimeout(stop,holding?8000:720)
  }
  function release() { clearTimeout(timeout);timeout=setTimeout(stop,340) }
  return { play,stop,release,close:()=>{stop();void audio.close()} }
}

export function Vowels(){
  const [index,setIndex]=useState(0)
  const [error,setError]=useState(false)
  const voice=useRef<ReturnType<typeof createVoice>|null>(null)
  const held=useRef(-1)
  const [letter,ipa,descriptor]=vowels[index]
  useEffect(()=>{
    const stop=()=>{voice.current?.stop(); held.current=-1}
    window.addEventListener("blur",stop)
    document.addEventListener("visibilitychange",stop)
    return ()=>{
      window.removeEventListener("blur",stop)
      document.removeEventListener("visibilitychange",stop)
      voice.current?.close()
      voice.current=null
    }
  },[])
  function sound(i:number,drag:boolean){
    setIndex(i)
    if(drag)held.current=i
    try {
      voice.current ??= createVoice()
      voice.current.play(i,drag)
    } catch {setError(true)}
  }
  return <section className={s.lab} id="ses">
    <span className={s.label}>Ses laboratuvarı</span>
    <h2>Bir ünlüden diğerine</h2>
    <p>Bir harfe dokunun. Sesleri birbirine bağlamak için basılı tutup diğer harflere kaydırın.</p>
    <div className={s.wave}>
      <span>/{ipa}/</span>
      <svg viewBox="0 0 600 160" preserveAspectRatio="none" aria-hidden>
        <polyline points={tones[index].points} stroke="currentColor" strokeWidth="1.7" fill="none"/>
      </svg>
    </div>
    <div className={s.keys} role="group" aria-label="Ünlüleri dinle"
      onPointerMove={e=>{
        if(held.current<0 || !e.currentTarget.hasPointerCapture(e.pointerId))return
        const key=document.elementFromPoint(e.clientX,e.clientY)?.closest<HTMLButtonElement>("button[data-vowel]")
        if(key && e.currentTarget.contains(key) && Number(key.dataset.vowel)!==held.current) sound(Number(key.dataset.vowel),true)
      }}
      onPointerUp={()=>{held.current=-1;voice.current?.release()}}
      onPointerCancel={()=>{held.current=-1;voice.current?.stop()}}>
      {vowels.map(([char],i)=><button key={char} type="button" data-vowel={i} aria-label={char+" ünlüsünü dinle"} aria-pressed={index===i}
        onPointerDown={e=>{
          if(e.button!==0 || !e.isPrimary)return
          e.currentTarget.parentElement?.setPointerCapture(e.pointerId)
          sound(i,true)
        }}
        onClick={e=>{if(e.detail===0)sound(i,false)}}>{char}</button>)}
    </div>
    <div role="status">{error?"Bu tarayıcıda ses başlatılamadı.":letter+" · "+descriptor}</div>
    <details><summary>Bu sesler nasıl üretiliyor?</summary>
      <p>Ses yolumuz bazı frekansları daha güçlü iletir. Bu frekans bölgelerine formant denir. Burada her ünlü için üç formant çevresindeki harmonikleri güçlendiriyoruz. Sesler ve dalga çizimleri sentetik birer örnektir. Gerçek konuşmada ünlüler kişiye ve komşu seslere göre değişir.</p>
      <a className={s.under} href="https://eprints.lancs.ac.uk/id/eprint/182235/2/Amendment2022BaharPhD.pdf#page=164">Türkçe ünlüler üzerine · Tablo 7.2 (PDF)</a>
    </details>
  </section>
}
