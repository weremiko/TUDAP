"""Kitap örneklerini, önceki kontrolleri ve saklı WikiPron bölümünü yeniden ölçer."""
import csv, re, subprocess, sys, unicodedata as ud
from pathlib import Path
from train import heldout, load, ROOT
def convert(words):
    p=subprocess.run(['node','scripts/ipa/run.mts'],cwd=ROOT,input='\n'.join(words)+'\n',encoding='utf8',capture_output=True,check=True)
    rows=dict((w,r) for w,*r in csv.reader(p.stdout.splitlines(),delimiter='\t'))
    assert len(rows)==len(set(words))
    return rows
def ref(w):
    # Bağ işaretlerini kaldırmak dışındaki simge ayrımları ilk ölçümde korunur.
    return ud.normalize('NFC',w).replace(' ','').replace('͡','').replace('g','ɡ')
def project(w,source=False):
    # NFC sonrası, NFD iki noktayı ayırmadan önce Türkçe ı sınıfını koru.
    s=ref(w).replace("ï","ɯ")
    if source:
        s=s.replace('ɣ','r').replace('∙I','j').replace('·I','j').replace('.I','j')
        s=s.translate(str.maketrans('αεIYUłɼνJ','ɑɛɪʏʊɫɾvj'))
    s=s.replace('tʃ','T').replace('dʒ','D').replace('ç','H')
    s=''.join(ch for ch in ud.normalize('NFD',s) if not ud.combining(ch) and ch not in '[]/ˈˌˑː:.·ʰʲʷˠ̞')
    return s.translate(str.maketrans('ɑɛæɪʊʏɔœɨɟcɫɾxHŋɱβʋ','aeeiuyoøɯɡklrhhnnvv'))
def wp(file):
    W=load(file)
    words=sorted(w for w in W if heldout(w))
    assert not {w[:4] for w in words}&{w[:4] for w in W if not heldout(w)}
    rows=convert(words)
    for desc,fn in [('simge',ref),('geniş indirgeme',project)]:
        matches=sum(fn(rows[w][2]) in {fn(s) for s in W[w]} for w in words)
        print('WikiPron',desc,matches,len(words),round(100*matches/len(words),2))
def book(file):
    keys=list(csv.reader(open(file,encoding='utf8'),delimiter='\t'))
    rows=convert([k[0] for k in keys])
    for m in [0,1]:
        errors=[(w,ipa,rows[w][m]) for w,ipa,*_ in keys if project(ipa,True)!=project(rows[w][m],True)]
        print('Kitap indirgeme',m,len(keys)-len(errors),len(keys),errors[:6])
def regression(file):
    keys=list(csv.DictReader(open(file,encoding='utf8'),delimiter='\t'))
    rows=convert(sorted({r['word'] for r in keys}))
    res={}
    for row in keys:
        group,w,t=row['group'],row['word'],row['target']
        ipa=rows[w][0]
        if group=='A':x=''.join(re.findall('[ɑa]',ipa))[:len(t)]
        elif group=='P':
            plain=re.sub(r'[\[\]ˈˑːʰ]','',ipa.replace("ɡ","g").replace('tʃ','T').replace('dʒ','D'))
            i=2 if row['focus']=='l' else 0
            x=plain[i:i+1]
        else: continue
        if x!=t:print('Ayrım',w,ipa,t,x)
        ok,total=res.get(group,(0,0))
        res[group]=ok+sum(a==b for a,b in zip(x,t)),total+len(t)
    print('Önceki kontrol konumları',res)
if __name__=='__main__':
    wp(sys.argv[1])
    if len(sys.argv)>2:book(sys.argv[2])
    if len(sys.argv)>3:regression(sys.argv[3])
