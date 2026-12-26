"""WikiPron tur_latn_broad -> paylaşılan çevre istatistikleri. Python 3.10+."""
import collections as co, hashlib, json, re, sys, unicodedata as ud
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SHA = '97161a54316c54c15549e5b6127c11aef8b65c213fea3f432f99459763085177'
def norm(w):
    return ud.normalize("NFC",w).replace("İ","i").replace("I","ı").lower()
def heldout(w):
    # Aynı ilk dört harfe sahip tüm sözcükler aynı bölüme gider.
    return int(hashlib.sha256(w[:4].encode()).hexdigest(),16)%5==0
def load(p):
    assert hashlib.sha256(Path(p).read_bytes()).hexdigest()==SHA
    words=co.defaultdict(list)
    for line in Path(p).read_text(encoding='utf8').splitlines():
        orig,ipa=line.split('\t')
        w=norm(orig)
        if orig!=w or not re.fullmatch('[abcçdefgğhıijklmnoöprsştuüvyzâîû]{2,}',w):continue
        words[w].append(ipa)
    return words
def simple(ipa):
    t=''.join(c for c in ud.normalize('NFD',ipa) if not ud.combining(c) and c not in ' ʰʲˠːˑˈˌ‿')
    return t.replace('dʒ','C').replace('tʃ','Ç').translate(str.maketrans('ɑɐɪʊʏɔœgr','aaiuyoøɡɾ'))
allowed=dict(a='a',â='a',b='b',c='C',ç='Ç',d='d',e='eɛæ',f='f',g='ɡɟ',h='h',ı='ɯ',i='i',î='i',j='ʒ',k='kc',l='lɫ',m='m',n='nŋ',o='o',ö='ø',p='p',r='ɾ',s='s',ş='ʃ',t='t',u='u',û='u',ü='y',v='v',y='j',z='z')
def align(w,t):
    # Sadece tek anlamlı eşlemeler. ğ sıfır, kayıcı veya eş ünlü birleşmesi olabilir.
    j=0; labels=[]
    for i,c in enumerate(w):
        if c=='ğ':
            label='j' if t[j:j+1]=='j' else ''
            labels.append(label)
            j+=len(label)
        elif j<len(t) and t[j] in allowed[c]:
            labels.append(t[j]);j+=1
        elif i>=2 and w[i-2:i]==c+'ğ' and c in 'aıioöuü':
            labels.append('')
        else:return
    if j==len(t):return labels

def train(p):
    W=load(p)
    count=co.defaultdict(co.Counter)
    used=0
    for w,refs in sorted(W.items()):
        if heldout(w):continue
        seq=next((x for t in refs if (x:=align(w,simple(t))) is not None),None)
        if seq is None:continue
        used+=1
        for i,c in enumerate(w):
            if c not in 'kglenğ':continue
            left=w[i-1] if i else '#'
            right=w[i+1] if i+1<len(w) else '#'
            for key in [left+c+right,'*'+c+right,left+c+'*','*'+c+'*']:
                count[key][seq[i]]+=1
    table={}
    for k,v in sorted(count.items()):
        hit,n=v.most_common(1)[0]
        total=sum(v.values())
        if total>=8 and n/total>=0.70:
            table[k]=[hit,n,total]
    dest=ROOT/'lib/ipa/model.ts'
    header=f'''// WikiPron tur_latn_broad, d282e848. Wiktionary katkıcıları, CC BY-SA 4.0.
// scripts/ipa/train.py ile üretilir. Tam sözcük veya sözlük girdisi içermez.
// {len(W)} uygun yazım, {sum(map(heldout,W))} sınama, {used} hizalanmış öğrenme yazımı.
// [baskın çıktı, oy, gözlem]. Boş çıktı ğ için bağımsız ünsüz bulunmadığını gösterir.
export const contexts: Record<string, [string,number,number]> = {{\n'''
    dest.write_text(header+''.join('  '+json.dumps(k,ensure_ascii=False)+': '+json.dumps(v,ensure_ascii=False)+',\n'for k,v in table.items())+'}\n',encoding='utf8')
    print(header,len(table),'çevre')
if __name__=='__main__': train(sys.argv[1])
