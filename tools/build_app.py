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

out = ROOT / 'app' / 'index.html'
out.parent.mkdir(exist_ok=True)
out.write_text(s)
print('built', out, len(s))

m = re.search(r"var V='([^']+)'", s)
(ROOT / 'app' / 'version.txt').write_text(m.group(1) + '\n')
