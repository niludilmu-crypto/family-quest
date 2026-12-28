#!/usr/bin/env python3
"""Build the multi-family Herohood app (app/index.html) from the family app (index.html).

The family app stays the single source of game logic and design; this script swaps
storage for Telegram-verified RPC calls, removes family-specific bits and adds the
onboarding wizard, invites and family switching.
"""
import pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
src = (ROOT / 'index.html').read_text()
s = src


def R(a, b, count=1):
    global s
    n = s.count(a)
    if n != count:
        sys.exit(f'pattern found {n}x (want {count}): {a[:100]!r}')
    s = s.replace(a, b)


# ---- paths: assets live one level up
s = re.sub(r'(["\'(])img/', r'\1../img/', s)
s = s.replace("url(img/", "url(../img/")
s = s.replace("const LBASE='learn/'", "const LBASE='../learn/'")

# ---- config
R("const CFG={url:'https://alonxdmqitjyzbgpvdls.supabase.co',key:'sb_publishable_M0cCACjh7FqgpCoBUPOHBQ_SexQdnnE',fam:'main'};",
  "const CFG={url:'https://alonxdmqitjyzbgpvdls.supabase.co',key:'sb_publishable_M0cCACjh7FqgpCoBUPOHBQ_SexQdnnE',fam:'',bot:'oilaviy_kvestlar_bot',app:'herohood'};\n"
  "const INIT=(window.Telegram&&Telegram.WebApp&&Telegram.WebApp.initData)||'';\n"
  "async function rpc(fn,args){const r=await fetch(CFG.url+'/rest/v1/rpc/'+fn,{method:'POST',headers:{apikey:CFG.key,Authorization:'Bearer '+CFG.key,'Content-Type':'application/json'},body:JSON.stringify(Object.assign({init:INIT},args||{}))});let j=null;try{j=await r.json()}catch(e){}if(!r.ok)throw new Error((j&&(j.message||j.hint))||('HTTP '+r.status));return j}")

# ---- storage through RPC
R("const LOCAL=!(CFG.url&&CFG.key);", "const LOCAL=/[?&]local\\b/.test(location.search);")
R("if(!LOCAL)sb=supabase.createClient(CFG.url,CFG.key);", "")
i = s.find(" const r=await sb.from('family').select('data,version').eq('id',CFG.fam).maybeSingle();")
j = s.find('\n', s.find("if(r.error)throw r.error;return r.data&&r.data.length>0}"))
assert i > 0 and j > i
body = s[i:j]
s = s[:i] + " const j=await rpc('hh_get',{fam:CFG.fam});window.HHPLAN=j&&j.plan;return j}\nasync function writeState(data,ver){\n if(LOCAL){try{localStorage.setItem('fq-local',JSON.stringify({data,version:ver+1}))}catch(e){}return true}\n return await rpc('hh_put',{fam:CFG.fam,data,ver})}" + s[j:]
# the slice above swallowed the original writeState header; make sure only one remains
assert s.count('async function writeState') == 1, s.count('async function writeState')
R("if(!LOCAL){try{sb.channel('fam').on('postgres_changes',{event:'*',schema:'public',table:'family',filter:'id=eq.'+CFG.fam},p=>{if(p.new&&p.new.version>=VER){S=fix(p.new.data);VER=p.new.version;render()}}).subscribe()}catch(e){}\n setInterval(()=>{if(document.visibilityState==='visible')load()},30000)}",
  "if(!LOCAL){setInterval(()=>{if(CFG.fam&&document.visibilityState==='visible')load()},15000)}")

# ---- no family-specific migrations
R("bdayCheck(d);migVocab(d);return d}", "bdayCheck(d);return d}")
R("r0.mvV!==S.mvV||", "")
R("if(fn&&PHONE_F.includes(fn.id))", "if(fn&&(PHONE_F.includes(fn.id)||/телеф|соцсет|phone|social/i.test((fn.t.ru||'')+' '+(fn.t.en||''))))")

# ---- who-picker: membership decides roles
R("""  $('#app').innerHTML=h+'<div class="center"><h2>'+w.whoT+'</h2><p class="note">'+w.whoN+'</p><div class="list">'+S.kids.map(x=>'<button class="kid" data-a="iam" data-id="'+x.id+'"><span class="av" style="background:'+esc(x.col)+'">'+esc(x.name[0])+'</span><b>'+esc(x.name)+'</b><small>'+esc(x.cls)+'</small></button>').join('')+'<button class="ghost" data-a="iparent">'+w.iParent+'</button></div></div>';return}""",
  """  $('#app').innerHTML=h+HH.noRole();return}""")

# ---- parent panel: family & invites
R("<h2>'+w.panel+'</h2>'+deedsParent()+'", "<h2>'+w.panel+'</h2>'+HH.panel()+deedsParent()+'")

# ---- product code (wizard, invites, boot)
prod = (ROOT / 'tools' / 'hh_product.js').read_text()
R("\nload();\n}\n</script>", "\n" + prod + "\nHH.boot();\n}\n</script>")

# ---- extra clicks handled by HH
R("else if(a==='cheatok')", "else if(a&&a.startsWith('hh-')){HH.click(a,b);return}\n else if(a==='cheatok')")

# ---- version file next to the app
s = s.replace("fetch('version.txt?t=", "fetch('version.txt?t=")

# ---- 7 languages
import json as _json
src_list = _json.loads((ROOT / 'i18n' / 'source.json').read_text())
L10N = {}
for lang in ['uz', 'tg', 'kk', 'ky', 'ar']:
    tr = _json.loads((ROOT / 'i18n' / (lang + '.json')).read_text())
    assert len(tr) == len(src_list), lang
    d = {}
    for item, t in zip(src_list, tr):
        ru = item['ru']
        lead = ru[:len(ru) - len(ru.lstrip())]
        trail = ru[len(ru.rstrip()):]
        d[ru] = lead + t.strip() + trail
    L10N[lang] = d
rt = ("const LANGS=['uz','ru','en','tg','kk','ky','ar'],LNAME={uz:'O‘zbek',ru:'Русский',en:'English',tg:'Тоҷикӣ',kk:'Қазақ',ky:'Кыргыз',ar:'العربية'},LLOC={uz:'uz-UZ',tg:'tg-TJ',kk:'kk-KZ',ky:'ky-KG',ar:'ar'};\n"
      "const L10N=" + _json.dumps(L10N, ensure_ascii=False) + ";\n"
      "const LNG=()=>(typeof S!=='undefined'&&S&&S.lang)||'ru';\n"
      "function TT(ru,en){const l=LNG();if(l==='ru')return ru;if(l==='en')return en;const d=L10N[l];return (d&&d[ru])||(l==='ar'?en:ru)}\n"
      "function LOC(D){const l=LNG();if(D[l])return D[l];if(!L10N[l])return D.ru;const m=(r,e)=>typeof r==='string'?TT(r,typeof e==='string'?e:r):Array.isArray(r)?r.map((x,i)=>m(x,e&&e[i])):(r&&typeof r==='object')?Object.fromEntries(Object.keys(r).map(k=>[k,m(r[k],e&&e[k])])):r;const o=m(D.ru,D.en);if('loc' in D.ru)o.loc=LLOC[l];return D[l]=o}\n")
R("function TT(ru,en){return (typeof S!=='undefined'&&S&&S.lang==='en')?en:ru}\n", "")
R("const W=()=>I[(S&&S.lang)||'ru']||I.ru;", rt + "const W=()=>LOC(I);")
R("const G=()=>GS[(S&&S.lang)||'ru']||GS.ru;", "const G=()=>LOC(GS);")
R("const tx=t=>typeof t==='string'?t:((typeof S!=='undefined'&&S&&t[S.lang])||t.ru);", "const tx=t=>typeof t==='string'?t:((typeof S!=='undefined'&&S&&t[S.lang])||TT(t.ru,t.en||t.ru));")
R("$('#lbtn').textContent=S.lang==='ru'?'EN':'RU';", "$('#lbtn').textContent=(S.lang||'ru').toUpperCase();")
R("else if(a==='lang')act(d=>{d.lang=d.lang==='ru'?'en':'ru'});", "else if(a==='lang')act(d=>{d.lang=LANGS[(LANGS.indexOf(d.lang)+1)%LANGS.length]});")
R("document.documentElement.lang=S.lang;", "document.documentElement.lang=S.lang;document.documentElement.dir=S.lang==='ar'?'rtl':'ltr';")
s = re.sub(r"S\.lang==='en'\?'((?:[^'\\]|\\.)*)':'((?:[^'\\]|\\.)*)'", lambda m: "TT('%s','%s')" % (m.group(2), m.group(1)), s)
s = re.sub(r"(?<![\w$])en0?\?'((?:[^'\\]|\\.)*)':'((?:[^'\\]|\\.)*)'", lambda m: "TT('%s','%s')" % (m.group(2), m.group(1)), s)

out = ROOT / 'app' / 'index.html'
out.parent.mkdir(exist_ok=True)
out.write_text(s)
print('built', out, len(s))

m = re.search(r"var V='([^']+)'", s)
(ROOT / 'app' / 'version.txt').write_text(m.group(1) + '\n')
