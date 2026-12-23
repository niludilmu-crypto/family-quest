// collect every Russian UI string the app shows, keyed by itself
const fs=require('fs');const s=fs.readFileSync(__dirname+'/../index.html','utf8')+fs.readFileSync(__dirname+'/hh_product.js','utf8');
function grab(name){const i=s.indexOf('const '+name+'={ru:');let d=0,j=i+('const '+name+'=').length;for(;j<s.length;j++){if(s[j]=='{')d++;else if(s[j]=='}'){d--;if(!d)break}}return eval('('+s.slice(i+('const '+name+'=').length,j+1)+')')}
const out=new Map();const add=(ru,en)=>{if(typeof ru==='string'&&/[А-Яа-яЁё]/.test(ru)&&!out.has(ru))out.set(ru,en)};
const walk=(r,e)=>{if(typeof r==='string')add(r,e);else if(Array.isArray(r))r.forEach((x,i)=>walk(x,e&&e[i]));else if(r&&typeof r==='object')for(const k in r)walk(r[k],e&&e[k])};
for(const n of ['I','GS']){const o=grab(n);walk(o.ru,o.en)}
const un=x=>eval("'"+x+"'");
for(const m of s.matchAll(/(?:S\.lang==='en'|(?<![\w$])en0?)\?'((?:[^'\\]|\\.)*)':'((?:[^'\\]|\\.)*)'/g))add(un(m[2]),un(m[1]));
for(const m of s.matchAll(/L\('((?:[^'\\]|\\.)*)','((?:[^'\\]|\\.)*)'\)/g))add(un(m[1]),un(m[2]));
for(const m of s.matchAll(/T\('[a-z]','((?:[^'\\]|\\.)*)','((?:[^'\\]|\\.)*)'/g))add(un(m[1]),un(m[2]));
const arr=[...out].map(([ru,en])=>({ru,en}));fs.writeFileSync(__dirname+'/../i18n/source.json',JSON.stringify(arr,null,0));console.log(arr.length,arr.reduce((a,x)=>a+x.ru.length,0));
