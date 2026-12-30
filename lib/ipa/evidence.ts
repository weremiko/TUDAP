// Dizisel eşlemeler sözcük türü çözümlemesi değildir. Köken biçimleri varsayılan modda kapalıdır.
import { plain, type RecordStep } from "./morphology.ts"
export type Mapping = { page: number; kind: string; from: string; to: string }
export const evidence: Mapping[] = []
function group(page: number, kind: string, pairs: string) {
  for (const item of pairs.trim().split(/\s+/)) {
    const [a, b] = item.replaceAll("_", " ").split("=")
    if (!a || !b) throw Error(item)
    evidence.push({ page, kind, from: a, to: b })
  }
}
// Eşzamanlı yazımda yanlış pozitifleri engellemek için yalnız açıkça istendiğinde çalışır.
group(250, "köken", "fiat=fiyat tualet=tuvalet")
group(259, "köken", "attar=aktar badincan=patlıcan baptiste=patiska")
group(260, "köken", "motör=motor doktör=doktor kılibik=kılıbık pantalone=pantolon haste=hasta")
group(261, "köken", "divar=duvar kadayif=kadayıf sünbül=sümbül ayni=aynı somye=somya o_bir=öbür")
group(
  262,
  "köken",
  "çarşenbih=çarşamba kanbur=kambur hınbıl=hımbıl inbat=imbat inbik=imbik künbet=kümbet cünbüş=cümbüş anbar=ambar penbe=pembe pençşembih=perşembe konşu=komşu tonuz=domuz gönlek=gömlek",
)
group(263, "köken", "çünki=çünkü müdir=müdür müfti=müftü turunci=turuncu")
group(264, "köken", "kunbet=kümbet canbaz=cambaz çenber=çember bu_gün_ki=bugünkü")
group(265, "köken", "tanbur=tambur tenbih=tembih münbit=mümbit")
group(
  267,
  "köken",
  "ictima=içtima abdest=aptes ızdırab=ıstırap tesbih=tespih cübbe=cüppe necmüddin=necmettin nuriddin=nurettin kalib=kalıp suret=surat henuz=henüz male=mala brillante=pırlanta zeytun=zeytin muşkil=müşkül",
)
group(
  268,
  "köken",
  "muşamma=muşamba biribirine=birbirine hepisi=hepsi kavurul=kavrul savurul=savrul çağırıl=çağrıl kavuşak=kavşak değenek=değnek bükülüm=büklüm süpürüntü=süprüntü",
)
group(270, "köken", "üstteğmen=üsteğmen astbaşkan=asbaşkan hammal=hamal hammam=hamam")
group(271, "köken", "kassab=kasap semmur=samur sümmak=sumak")
group(
  272,
  "köken",
  "edirnekapısı=edirnekapı paşabahçesi=paşabahçe hacettepesi=hacettepe topkapısı=topkapı pazarertesi=pazartesi",
)
group(
  273,
  "köken",
  "station=istasyon scala=iskele stampa=ıstampa slav=islav scarto=ıskarta scarpina=iskarpin statistique=istatistik steam=istim stavros=istavroz scutari=üsküdar spinatum=ıspanak akl=akıl fikr=fikir bahs=bahis kibr=kibir ömr=ömür emr=emir hükm=hüküm sabr=sabır",
)
group(
  274,
  "köken",
  "kahr=kahır zehr=zehir keyf=keyif kayb=kayıp habs=hapis şükr=şükür devr=devir aks=akis vakf=vakıf keşf=keşif nakl=nakil kasd=kasıt hacz=haciz",
)
group(
  276,
  "köken",
  "örgüç=hörgüç öyük=höyük mai=mavi faide=fayda taife=tayfa zaif=zayıf acaib=acayip bioloji=biyoloji diafram=diyafram dialekt=diyalekt konservatuar=konservatuvar pianist=piyanist",
)
group(
  279,
  "köken",
  "kitab=kitap cevab=cevap reng=renk ilac=ilaç ceng=cenk tahrib=tahrip hatib=hatip tabib=tabip üslub=üslup rakib=rakip talib=talip muhtac=muhtaç ihrac=ihraç mevcud=mevcut ecdad=ecdat",
)
group(281, "köken", "kabık=kabuk kavır=kavur kavış=kavuş savın=savun savır=savur")
// Bölgesel ve örnekle sınırlı seçenekler bağlantılı söyleyişte kendiliğinden uygulanmaz.
group(
  259,
  "değişke",
  "aşçı=ahçı kırk=kırp fincan=filcan jimnastik=jimlastik jimnastik=cimlastik silsile=sinsile zelzele=zerzele birader=bilader murdar=mundar",
)
group(261, "değişke", "şoför=şöför beraber=barabar asker=esker semsiye=şemşiye")
group(263, "değişke", "şemsiye=şemşiye enstitü=enstütü muzır=muzur fetva=fetfa doküman=döküman")
group(264, "değişke", "cankurtaran=camkurtaran")
group(267, "değişke", "mahcup=mahçup mahzen=mahsen mahzur=mahsur şahin=şahan")
group(270, "değişke", "hatice=hatçe")
group(272, "değişke", "görmeyeyim=görmiːm söyleyeyim=söyliːm")
group(
  274,
  "türeme",
  "tren=tiren gram=gıram fren=firen dram=dıram traktör=tıraktör broşür=buroşür grup=gurup krem=kırem plan=pilan grip=gırip grev=gırev plaj=pilaj",
)
group(
  275,
  "türeme",
  "elektrik=elektirik ekspres=ekispires ekstra=ekistira santral=santıral fransız=fıransız gardrop=gardırop kontrol=konturol antre=antire kontrat=kontırat film=filim realizm=realizim sosyalizm=sosyalizim turizm=turizim ritm=ritim nötr=nötür raf=iraf rahmet=irahmet rakı=irakı leğen=ileğen lâzım=ilâzım ramazan=iramazan rüzgâr=ürüzgâr limon=ilimon rum=urum recep=irecep",
)
group(276, "türeme", "elbette=helbette ücra=hücra avlu=havlu aşlama=haşlama")
group(
  277,
  "türeme",
  "ayva=hayva kılıç=kılınç tüfek=tüfenk fişek=fişenk saat=sahat kızamık=kızambık pamuk=pambuk meclis=mencilis palyaço=palyanço puan=puvan hain=hayın daire=dayire",
)
group(282, "değişke", "anneanne=anaːne")
group(
  283,
  "aktarım",
  "kibrit=kirbit yanlış=yalnış perhiz=pehriz hafriyat=harfiyat bulgur=burgul lanet=nalet ekşi=eşki kirpik=kiprik toprak=torpak",
)
group(
  284,
  "aktarım",
  "yaprak=yarpak köprü=körpü ibrişim=irbişim yüksek=yüskek bayram=baryam memleket=melmeket çıplak=çılpah meryem=meyrem öksür=öskür karyola=kayrola",
)
group(211, "akıcı", "öyle=öːle böyle=böːle şöyle=şöːle söyle=söːle söyledim=söːledim")
group(252, "akıcı", "daha=daː kahve=kaːve")
group(265, "akıcı", "yalnız=yannız")
group(266, "akıcı", "türlü=tüllü kerli=kelli ferli=felli")
group(
  269,
  "akıcı",
  "burada=burda nerede=nerde dışarıda=dışarda içeride=içerde yukarıdan=yukardan ileride=ilerde buyurun=buyrun",
)
group(270, "akıcı", "kayısı=kaysı gazete=gaste tükürük=tükrük kayınvalide=kayınvalde")
group(
  271,
  "akıcı",
  "üstçene=üsçene üstgeçit=üsgeçit çiftayaklılar=çifayaklılar çiftsayı=çifsayı çiftçi=çifçi rastlamak=raslamak serbest=serbes dost=dos pest=pes neft=nef kist=kis artist=artis katarakt=katarak birtane=bitane",
)
group(
  272,
  "akıcı",
  "kilitlemek=kitlemek allahaısmarladık=alasmaldık ağabey=aːbi pekiyi=peki hanımefendi=hamfendi görmeyeyim=görmeyim söyleyeyim=söyleyim mustafaefendi=mustaːfendi",
)
group(282, "akıcı", "anneanne=annaːne babaanne=babaːne")
group(227, "öbek", "bir_tanem=bi_taːnem bir_daha=bi_daː")
group(269, "öbek", "emir_etmek=emretmek hüküm_etmek=hükmetmek kahır_etmek=kahretmek kayıp_etmek=kaybetmek")
group(271, "öbek", "bir_şey=bi_şey bir_tane=bi_tane bir_baktım=bi_baktım")
group(
  272,
  "öbek",
  "allaha_ısmarladık=alasmaldık allahını_seversen=allaːsen öteye_git=öte_git beriye_gel=beri_gel ileriye_git=ileri_git mustafa_bey=mustaːbey zehra_hanım=zehraːnım fatma_hanım=fatmaːnım",
)
group(
  279,
  "öbek",
  "harp_etmek=harbetmek öç_almak=öcalmak tat_almak=tadalmak yurt_içi=yurdiçi ayırt_etmek=ayırdetmek ant_içmek=andiçmek",
)
group(
  282,
  "öbek",
  "sütlü_aş=sütlaç güllü_aş=güllaç ne_için=niçin ne_ise=neyse ne_asıl=nasıl bu_ile=böyle şu_ile=şöyle o_ile=öyle cuma_ertesi=cumartesi ne_olur=noːlur ne_eylersin=neylersin",
)
const byForm = new Map<string, Mapping[]>()
for (const e of evidence) byForm.set(e.from, [...(byForm.get(e.from) ?? []), e])
export function lookup(word: string, kind: string, log: RecordStep, choice = 0) {
  const rows = byForm.get(word)?.filter((e) => e.kind === kind)
  const entry = rows?.[choice] ?? rows?.[0]
  if (entry) log("EU" + entry.page + "." + kind, word, entry.to)
  return entry?.to
}
export function historical(text: string, log: RecordStep) {
  const parts = text.split(/([a-zçğıöşüâîûİÇĞÖŞÜÂÎÛA-Z]+)/g)
  for (let i = 1; i < parts.length; i += 2) {
    let key = plain(parts[i])
    const candidates = [key]
    for (let j = i + 1; j < i + 5 && j + 1 < parts.length && /^[ \t]+$/.test(parts[j]); j += 2)
      candidates.push((key += " " + plain(parts[j + 1])))
    for (let n = candidates.length; n > 0; n--) {
      const v = lookup(candidates[n - 1], "köken", log)
      if (v) {
        parts[i] = v
        parts.fill("", i + 1, i + 2 * n - 1)
        i += 2 * (n - 1)
        break
      }
    }
  }
  return parts.join("")
}
