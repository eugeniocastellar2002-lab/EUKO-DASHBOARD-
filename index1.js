/* EUKO · Panel — lógica
   Datos: se guardan en este navegador (localStorage, clave "euko-dashboard-v1") con copia automática,
   respaldo/restauración en JSON, exportación CSV y deshacer. */
(function(){
'use strict';
/* ===== utilidades ===== */
const $=s=>document.querySelector(s);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(2,'0');
const ymd=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const parse=s=>{const p=String(s).split('-').map(Number);return new Date(p[0],p[1]-1,p[2])};
const today=()=>ymd(new Date());
const isDate=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&!isNaN(parse(s).getTime());
const addDays=(s,n)=>{const d=parse(s);d.setDate(d.getDate()+n);return ymd(d)};
const addMonths=(s,n)=>{const d=parse(s);const day=d.getDate();d.setDate(1);d.setMonth(d.getMonth()+n);const last=new Date(d.getFullYear(),d.getMonth()+1,0).getDate();d.setDate(Math.min(day,last));return ymd(d)};
const diffDays=(a,b)=>Math.round((parse(a)-parse(b))/864e5);
const MES=['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];
const MESL=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
const DIAS=['Lun','Mar','Mié','Jue','Vie','Sáb','Dom'];
const DIASL=['domingo','lunes','martes','miércoles','jueves','viernes','sábado'];
const fdate=s=>{if(!isDate(s))return '—';const d=parse(s);return d.getDate()+' '+MES[d.getMonth()]+' '+d.getFullYear()};
const group=n=>String(n).replace(/\B(?=(\d{3})+(?!\d))/g,'.');
let HIDE=false;const reduced0=false;
const copRaw=n=>{n=Number(n)||0;return (n<0?'-':'')+'$'+group(Math.abs(Math.round(n)))};
const cop=n=>'<span class="mv">'+copRaw(n)+'</span>';
const kfmt=n=>{n=Number(n)||0;const a=Math.abs(n);if(a>=1e6)return (n/1e6).toFixed(a>=1e7?0:1).replace('.',',')+' M';if(a>=1e3)return Math.round(n/1e3)+' k';return String(Math.round(n))};
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const initials=n=>String(n).split(/\s+/).filter(Boolean).slice(0,2).map(w=>w[0]).join('').toUpperCase();
const COLORS=['var(--c1)','var(--c2)','var(--c3)','var(--c4)','var(--c5)','var(--c6)'];
const hashColor=s=>{let h=0;for(const c of String(s))h=(h*31+c.charCodeAt(0))>>>0;return COLORS[h%COLORS.length]};
const monthKey=s=>String(s).slice(0,7);
const mlabel=k=>MES[+k.split('-')[1]-1];
const mlong=k=>{const p=k.split('-');return MESL[+p[1]-1]+' '+p[0]};
const numOnly=v=>+String(v||'').replace(/[^\d]/g,'')||0;
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const avHtml=(c,cls)=>{const ph=okPhoto(c.photo);return '<div class="av'+(ph?' ph':'')+(cls?' '+cls:'')+'" style="--c:'+hashColor(c.name)+(ph?';background-image:url('+ph+')':'')+'">'+(ph?'':initials(c.name))+'</div>'};
const okPhoto=v=>typeof v==='string'&&v.length<=90000&&/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+\/=]+$/.test(v)?v:'';
const isDemoId=id=>String(id).indexOf('d-')===0;


/* ===== entidades: bancos, billeteras, casas de apuestas, créditos y comercios ===== */
/* Para usar el logo oficial de una entidad: pon el archivo en la carpeta logos/ (por ejemplo logos/nequi.png)
   (sin más pasos: LOGO_AUTO está activo). */
const LOGO_AUTO=true; /* true = si existe logos/<id>.png se usa solo, sin tocar nada más */
const LOGO_FILES=[];
/* 2.5.9 · logos sin retraso: se precargan al arrancar, se recuerda la ruta que funciona (Logos/ o logos/) y se evita el 404 + reintento */
const LOGO_MAP=(()=>{try{const m=JSON.parse(localStorage.getItem('euko-logomap')||'{}');return m&&typeof m==='object'&&Date.now()-(m._t||0)<864e5?m:{_t:0}}catch(e){return{_t:0}}})(),LOGO_IMG={};
const logoSrc=id=>{const m=LOGO_MAP[id];return typeof m==='string'?m:m===0?'':'Logos/'+id+'.png'};
function logoPreload(ids){
  let left=0,dirty=false;const done=()=>{if(--left<=0&&dirty){LOGO_MAP._t=Date.now();try{localStorage.setItem('euko-logomap',JSON.stringify(LOGO_MAP))}catch(e){}}};
  ids.forEach(id=>{if(LOGO_IMG[id]||LOGO_MAP[id]===0&&LOGO_MAP._t)return;left++;
    const tryU=(urls)=>{const u=urls.shift();if(!u){LOGO_MAP[id]=0;dirty=true;done();return}const im=new Image();im.decoding='async';im.onload=()=>{LOGO_IMG[id]=im;if(LOGO_MAP[id]!==u){LOGO_MAP[id]=u;dirty=true}try{im.decode&&im.decode().catch(()=>{})}catch(e){}done()};im.onerror=()=>tryU(urls);im.src=u};
    tryU(typeof LOGO_MAP[id]==='string'?[LOGO_MAP[id]]:['Logos/'+id+'.png','logos/'+id+'.png'])});
}

const ENT=[
 {id:'bancolombia',n:'Bancolombia',cat:'banco',bg:'#FDDA24',fg:'#16181d',t:'B',al:['bancolombia','sucursal virtual']},
 {id:'nequi',n:'Nequi',cat:'billetera',bg:'#200020',fg:'#E6007E',t:'n',al:['nequi']},
 {id:'daviplata',n:'Daviplata',cat:'billetera',bg:'#E1261C',fg:'#fff',t:'DP',al:['davi plata']},
 {id:'davivienda',n:'Davivienda',cat:'banco',bg:'#CC0000',fg:'#fff',t:'Davi',al:['davivienda']},
 {id:'nu',n:'Nu',cat:'banco',bg:'#820AD1',fg:'#fff',t:'nu',credit:true,al:['nubank','nu bank']},
 {id:'bbva',n:'BBVA',cat:'banco',bg:'#004481',fg:'#fff',t:'BBVA',credit:true,al:['bbva']},
 {id:'bogota',n:'Banco de Bogotá',cat:'banco',bg:'#0A3A8C',fg:'#fff',t:'BdB',credit:true,al:['bogota','banco bogota']},
 {id:'occidente',n:'Banco de Occidente',cat:'banco',bg:'#0A5BA8',fg:'#fff',t:'Occ',credit:true,al:['occidente']},
 {id:'colpatria',n:'Scotiabank Colpatria',cat:'banco',bg:'#EC111A',fg:'#fff',t:'SC',credit:true,al:['colpatria','scotiabank']},
 {id:'popular',n:'Banco Popular',cat:'banco',bg:'#00843D',fg:'#fff',t:'BP',al:['popular']},
 {id:'lulo',n:'Lulo Bank',cat:'banco',bg:'#D8FF3E',fg:'#16181d',t:'lulo',credit:true,al:['lulo']},
 {id:'falabella',n:'Falabella · CMR',cat:'comercio',bg:'#78B600',fg:'#fff',t:'F',credit:true,al:['falabella','cmr','banco falabella']},
 {id:'exito',n:'Éxito',cat:'comercio',bg:'#FFE600',fg:'#111',t:'éxito',credit:true,al:['exito','tarjeta exito']},
 {id:'rappi',n:'Rappi · RappiPay',cat:'comercio',bg:'#FF441F',fg:'#fff',t:'R',credit:true,al:['rappi','rappipay','rappi pay']},
 {id:'didi',n:'DiDi',cat:'comercio',bg:'#FC6A19',fg:'#fff',t:'DiDi',al:['didi','didi food']},
 {id:'betano',n:'Betano',cat:'apuestas',bg:'#FF5A00',fg:'#fff',t:'B',al:['betano']},
 {id:'betplay',n:'Betplay',cat:'apuestas',bg:'#F4D100',fg:'#111',t:'bp',al:['betplay','bet play']},
 {id:'wplay',n:'Wplay',cat:'apuestas',bg:'#00A94F',fg:'#fff',t:'W',al:['wplay','w play']},
 {id:'rushbet',n:'Rushbet',cat:'apuestas',bg:'#E3004F',fg:'#fff',t:'RB',al:['rushbet','rush bet']},
 {id:'codere',n:'Codere',cat:'apuestas',bg:'#C8102E',fg:'#fff',t:'Cod',al:['codere']},
 {id:'bet365',n:'Bet365',cat:'apuestas',bg:'#0F7B5C',fg:'#FFDF1B',t:'365',al:['bet365','bet 365']},
 {id:'betfair',n:'Betfair',cat:'apuestas',bg:'#FFB80C',fg:'#111',t:'BF',al:['betfair','exchange']},
 {id:'stake',n:'Stake',cat:'apuestas',bg:'#0F212E',fg:'#00E701',t:'S',al:['stake']},
 {id:'pinnacle',n:'Pinnacle',cat:'apuestas',bg:'#E4572E',fg:'#fff',t:'Pin',al:['pinnacle']},
 {id:'paypal',n:'PayPal',cat:'pagos',bg:'#003087',fg:'#fff',t:'PP',al:['paypal','pay pal']},
 {id:'skrill',n:'Skrill',cat:'pagos',bg:'#862165',fg:'#fff',t:'Sk',al:['skrill']},
 {id:'neteller',n:'Neteller',cat:'pagos',bg:'#84BD00',fg:'#111',t:'N',al:['neteller']},
 {id:'binance',n:'Binance',cat:'cripto',bg:'#F3BA2F',fg:'#16181d',t:'BNB',al:['binance','cripto','usdt']},
 {id:'mercadopago',n:'Mercado Pago',cat:'pagos',bg:'#00AEEF',fg:'#fff',t:'MP',al:['mercado pago','mercadopago']},
 {id:'pse',n:'PSE',cat:'pagos',bg:'#0066B3',fg:'#fff',t:'PSE',al:['pse','transferencia pse']},
 {id:'efecty',n:'Efecty',cat:'pagos',bg:'#FFD200',fg:'#B3000C',t:'Efecty',al:['efecty','giro']},
 {id:'addi',n:'Addi',cat:'credito',bg:'#2F5BFF',fg:'#fff',t:'addi',credit:true,al:['addi']},
 {id:'sistecredito',n:'Sistecrédito',cat:'credito',bg:'#F57C00',fg:'#fff',t:'Siste',credit:true,al:['sistecredito','siste credito']},
 {id:'visa',n:'Visa',cat:'pagos',bg:'#1A1F71',fg:'#fff',t:'VISA',credit:true,al:['visa']},
 {id:'mastercard',n:'Mastercard',cat:'pagos',bg:'#1B1B1F',fg:'#FF5F00',t:'MC',credit:true,al:['mastercard','master card']}
];
if(LOGO_AUTO)logoPreload(ENT.map(e=>e.id));
const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const entById=id=>ENT.find(e=>e.id===id)||null;
function entFind(q){const n=norm(q);if(!n)return null;return ENT.find(e=>e.id===n||norm(e.n)===n||e.al.some(a=>norm(a)===n))||null}
const entName=v=>{const e=entById(v)||entFind(v);return e?e.n:String(v||'')};
const resolveEnt=v=>{v=String(v||'').trim();const e=entFind(v);return e?e.id:v};
function entMatches(q,credit){
  const n=norm(q);
  if(!n)return ENT.filter(e=>credit?e.credit:true);
  const sc=e=>{const names=[norm(e.n)].concat(e.al.map(norm));if(names.some(x=>x.indexOf(n)===0))return 0;if(names.some(x=>x.indexOf(n)>=0))return 1;return 9};
  return ENT.map(e=>({e,s:sc(e)+(credit&&!e.credit?3:0)})).filter(x=>x.s<9).sort((a,b)=>a.s-b.s).map(x=>x.e);
}
function logoHtml(val,size){
  size=size||40;val=String(val||'').trim();if(!val)return '';
  const e=entById(val)||entFind(val);
  if(e){const L=e.t.length,cl=L>=4?' l4':L===3?' l3':L===2?' l2':'';
    return '<span class="logo-b'+cl+(typeof LOGO_MAP[e.id]==='string'?' lg-ok':'')+'" style="--s:'+size+'px;--lb:'+e.bg+';--lf:'+e.fg+'" title="'+esc(e.n)+'" role="img" aria-label="'+esc(e.n)+'">'+esc(e.t)+(LOGO_AUTO||LOGO_FILES.indexOf(e.id)>=0?(logoSrc(e.id)?'<img src="'+logoSrc(e.id)+'" alt="" decoding="async" onerror="if(this.dataset.r||'+(typeof LOGO_MAP[e.id]==='string'?1:0)+'){this.parentNode.classList.remove(\'lg-ok\');this.remove()}else{this.dataset.r=1;this.src=\'logos/'+e.id+'.png\'}">':''):'')+'</span>'}
  let h=0;for(const c of val)h=(h*31+c.charCodeAt(0))>>>0;
  return '<span class="logo-b l2" style="--s:'+size+'px;--lb:hsl('+(h%360)+' 38% 34%);--lf:#fff" title="'+esc(val)+'" role="img" aria-label="'+esc(val)+'">'+esc(initials(val)||'?')+'</span>';
}
const genLogo=size=>'<span class="logo-b gen" style="--s:'+(size||34)+'px">'+ico('search')+'</span>';
function entTiles(q,credit){
  const list=entMatches(q,credit).slice(0,26),sel=entFind(q);
  if(!list.length)return '<div class="ent-none">Sin coincidencias: se guardará como «'+esc(q)+'».</div>';
  return list.map(e=>'<button type="button" class="ent-tile'+(sel&&sel.id===e.id?' on':'')+'" data-act="pickEnt" data-id="'+e.id+'">'+logoHtml(e.id,52)+'<span class="nm">'+esc(e.n)+'</span></button>').join('');
}
function entPicker(name,val,o){
  o=o||{};
  return '<div class="ent" data-ent data-credit="'+(o.credit?1:0)+'"><span class="elbl">'+esc(o.label||'Entidad')+'</span><div class="ent-in"><span class="ent-sel">'+(logoHtml(val,36)||genLogo(36))+'</span>'
   +'<input name="'+name+'" data-entq value="'+esc(entName(val))+'" placeholder="'+esc(o.ph||'Escribe: Nequi, Bancolombia, Betano…')+'" maxlength="40" autocomplete="off" aria-label="'+esc(o.label||'Entidad')+'"><button type="button" class="ent-x" data-act="clearEnt" aria-label="Quitar">'+ico('x')+'</button></div>'
   +'<div class="ent-row">'+entTiles(entName(val),!!o.credit)+'</div></div>';
}
function refreshEnt(box){
  const inp=box.querySelector('[data-entq]'),credit=box.dataset.credit==='1';
  box.querySelector('.ent-sel').innerHTML=logoHtml(inp.value,36)||genLogo(36);
  const row=box.querySelector('.ent-row');row.innerHTML=entTiles(inp.value,credit);row.scrollLeft=0;
}

const IC={
home:'<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20h14V9.5"/><path d="M10 20v-6h4v6"/>',
users:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.6-3.6 3.2-5.5 6.5-5.5s5.9 1.9 6.5 5.5"/><path d="M16 4.7a3.5 3.5 0 0 1 0 6.6"/><path d="M18 14.8c2 .7 3.2 2.4 3.5 5.2"/>',
swap:'<path d="M7 4 3 8l4 4"/><path d="M3 8h13"/><path d="m17 20 4-4-4-4"/><path d="M21 16H8"/>',
chart:'<path d="M5 20V11"/><path d="M12 20V4"/><path d="M19 20v-6"/>',
check:'<rect x="3.5" y="3.5" width="17" height="17" rx="4.5"/><path d="m8 12.5 3 3 5-6"/>',
tick:'<path d="m5 12.5 4.5 4.5L19 7.5"/>',
plus:'<path d="M12 5v14M5 12h14"/>',
search:'<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4-4"/>',
sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>',
moon:'<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z"/>',
download:'<path d="M12 4v11"/><path d="m7 11 5 5 5-5"/><path d="M4 20h16"/>',
upload:'<path d="M12 16V5"/><path d="m7 9 5-5 5 5"/><path d="M4 20h16"/>',
x:'<path d="m6 6 12 12M18 6 6 18"/>',
palette:'<path d="M12 3a9 9 0 1 0 0 18c1.2 0 2-.8 2-1.8 0-.5-.2-.9-.5-1.3-.3-.4-.5-.8-.5-1.3 0-1 .8-1.8 1.8-1.8H17a4 4 0 0 0 4-4C21 6.6 17 3 12 3z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10" cy="7" r="1"/><circle cx="15" cy="7.5" r="1"/>',
pin:'<path d="M9 3h6l-1 6 3 3v2H7v-2l3-3z"/><path d="M12 14v7"/>',
trash:'<path d="M4 7h16"/><path d="M9 7V4h6v3"/><path d="M6.5 7l1 13h9l1-13"/>',
edit:'<path d="M4 20h4L19 9l-4-4L4 16v4Z"/>',
in:'<path d="M17 7 7 17"/><path d="M7 8v9h9"/>',
out:'<path d="M7 17 17 7"/><path d="M8 7h9v9"/>',
up:'<path d="m6 14 6-6 6 6"/>',
down:'<path d="m6 10 6 6 6-6"/>',
wallet:'<path d="M4 7.5A2.5 2.5 0 0 1 6.5 5H18v3"/><rect x="3.5" y="7.5" width="17" height="12" rx="3"/><circle cx="16.5" cy="13.5" r="1.2"/>',
target:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r=".8"/>',
clock:'<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
phone:'<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1.5 1.5 0 0 1-1.6 1.5C10.5 20 4 13.5 4 5.6A1.5 1.5 0 0 1 5 4Z"/>',
mail:'<rect x="3" y="5.5" width="18" height="13" rx="3"/><path d="m4 8 8 6 8-6"/>',
calendar:'<rect x="3.5" y="5" width="17" height="15" rx="3.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
chevL:'<path d="m14 6-6 6 6 6"/>',
chevR:'<path d="m10 6 6 6-6 6"/>',
chevD:'<path d="m6 10 6 6 6-6"/>',
chevU:'<path d="m6 14 6-6 6 6"/>',
trend:'<path d="m3 17 6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
eye:'<path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
eyeOff:'<path d="M3 3l18 18"/><path d="M10.6 6A10.5 10.5 0 0 1 12 5.5C18.4 5.5 22 12 22 12a17 17 0 0 1-3.2 3.9"/><path d="M6.6 7.2A16.6 16.6 0 0 0 2 12s3.6 6.5 10 6.5c1.5 0 2.8-.3 4-.8"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
card:'<rect x="3" y="5.5" width="18" height="13" rx="3"/><path d="M3 10h18"/>',
gear:'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"/>',
clip:'<path d="M20 11.5 12 19.5a5 5 0 0 1-7-7l8.5-8.5a3.3 3.3 0 0 1 4.7 4.7L9.5 17.3a1.7 1.7 0 0 1-2.4-2.4L15 7"/>',
doc:'<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4"/>',
bank:'<path d="M3 9.5 12 4l9 5.5"/><path d="M5 10v8M9.7 10v8M14.3 10v8M19 10v8"/><path d="M3 20h18"/>',
save:'<path d="M5 4h11l3 3v13H5z"/><path d="M8 4v5h7V4"/><path d="M8 20v-6h8v6"/>',
warn:'<path d="M12 4 2.8 19.5h18.4L12 4Z"/><path d="M12 10v4.5M12 17.4v.1"/>',
shield:'<path d="M12 3 5 6v5.5c0 4.4 3 7.6 7 9.5 4-1.9 7-5.1 7-9.5V6l-7-3Z"/><path d="m9 12 2.2 2.2L15.5 10"/>',
print:'<path d="M7 9V4h10v5"/><rect x="4" y="9" width="16" height="8" rx="2.5"/><path d="M7 14h10v6H7z"/>'
};
const ico=(n,cls)=>'<svg class="i'+(cls?' '+cls:'')+'" viewBox="0 0 24 24" aria-hidden="true">'+IC[n]+'</svg>';

/* ===== datos y guardado ===== */
const DEMO_ON=(()=>{try{return localStorage.getItem('euko-demo')==='1'}catch(e){return false}})();
const LS=DEMO_ON?'euko-dashboard-demo':'euko-dashboard-v1',LSB=LS+'-bak';
const S={clients:[],transactions:[],tasks:[],files:[],settings:{goal:8000000,hideDemo:false},fin:{}};
const FKINDS=['Comprobante de pago','Pendiente por cobrar','Crédito','Otro'];
const METHODS=['Efectivo','Transferencia','Tarjeta','Crédito'];
const meta={saveErr:false,savedAt:0,noStorage:false,recovered:false};
let cloudSt='',cloudMsg='',applyingRemote=false;
function cloudSession(){try{const s=JSON.parse(sessionStorage.getItem('euko-auth')||'null');return s&&s.cloud?s:null}catch(e){return null}}
let bakAt=0;
const STATUS_C=['Activo','Pendiente','Inactivo'];

function sanitize(r){
  const o={clients:[],transactions:[],tasks:[],files:[],settings:{goal:8000000,hideDemo:false,budgets:{}},fin:window.EUKOX&&EUKOX.san?EUKOX.san(null):{}};
  if(!r||typeof r!=='object')return o;
  const str=v=>typeof v==='string'?v:(v==null?'':String(v));
  const num=v=>{v=Number(v);return isFinite(v)&&v>0?Math.round(v):0};
  const dt=v=>isDate(v)?v:'';
  const mk=()=>{const set=new Set();return v=>{v=str(v);if(!v||set.has(v))v=uid();set.add(v);return v}};
  const arr=v=>Array.isArray(v)?v:[];
  const ic=mk(),it=mk(),ik=mk();
  arr(r.clients).forEach(c=>{if(!c||typeof c!=='object')return;const name=str(c.name).trim();if(!name)return;
    o.clients.push({id:ic(c.id),name,phone:str(c.phone),email:str(c.email),plan:str(c.plan),fee:num(c.fee),status:STATUS_C.indexOf(c.status)>=0?c.status:'Activo',joined:dt(c.joined)||today(),nextPay:dt(c.nextPay),notes:str(c.notes),payEntity:str(c.payEntity).slice(0,40),photo:okPhoto(c.photo),alias:str(c.alias).trim().slice(0,40),code:str(c.code).trim().slice(0,24),acct:str(c.acct).slice(0,40),acctM:c.acctM?1:0})});
  arr(r.transactions).forEach(x=>{if(!x||typeof x!=='object')return;const amount=num(x.amount);if(!amount||(x.type!=='ingreso'&&x.type!=='egreso'))return;
    o.transactions.push({id:it(x.id),type:x.type,date:dt(x.date)||today(),amount,category:str(x.category).trim()||'Otros',concept:str(x.concept),clientId:str(x.clientId),status:x.status==='Pendiente'?'Pendiente':'Completado',method:METHODS.indexOf(x.method)>=0?x.method:'',entity:str(x.entity).slice(0,40),installments:Math.min(60,num(x.installments)),code:str(x.code).slice(0,24),account:str(x.account).slice(0,40),...(str(x.note).trim()?{note:str(x.note).trim().slice(0,240)}:{})})});
  arr(r.tasks).forEach(t=>{if(!t||typeof t!=='object')return;const text=str(t.text).trim();if(!text)return;
    o.tasks.push({id:ik(t.id),date:dt(t.date)||today(),text,done:!!t.done,clientId:str(t.clientId),createdAt:str(t.createdAt),...(t.scope==='personal'?{scope:'personal'}:{}),...(/^([01]\d|2[0-3]):[0-5]\d$/.test(str(t.time))?{time:str(t.time)}:{}),...(t.notified?{notified:1}:{}),...(str(t.note).trim()?{note:str(t.note).trim().slice(0,240)}:{})})});
  if(window.EUKOX&&EUKOX.san)o.fin=EUKOX.san(r.fin,o);
  const owners=new Set(o.clients.map(c=>'client:'+c.id).concat(o.transactions.map(x=>'tx:'+x.id)).concat((o.fin&&o.fin.ptx||[]).map(x=>'ptx:'+x.id)).concat(o.tasks.map(t=>'task:'+t.id)).concat((o.fin&&o.fin.xf||[]).map(x=>'xf:'+x.id))),ifl=mk();
  arr(r.files).forEach(f=>{if(!f||typeof f!=='object')return;const owner=str(f.owner),mime=str(f.mime);if(!owners.has(owner))return;if(!/^image\/(jpeg|png|webp|gif)$/.test(mime)&&mime!=='application/pdf')return;
    o.files.push({id:ifl(f.id),owner,name:str(f.name).slice(0,80)||'soporte',mime,size:num(f.size),kind:FKINDS.indexOf(f.kind)>=0?f.kind:'Otro',date:dt(f.date)||today()})});
  const st=r.settings&&typeof r.settings==='object'?r.settings:{};
  o.settings={goal:isFinite(Number(st.goal))&&Number(st.goal)>=0?Math.round(Number(st.goal)):8000000,hideDemo:!!st.hideDemo,budgets:{}};
  if(st.budgets&&typeof st.budgets==='object'&&!Array.isArray(st.budgets)){let n=0;Object.keys(st.budgets).forEach(k=>{const v=num(st.budgets[k]),key=str(k).trim().slice(0,40);if(key&&v&&n<40&&!(key in o.settings.budgets)){o.settings.budgets[key]=v;n++}})}
  return o;
}
const snapshotJSON=()=>JSON.stringify({clients:S.clients,transactions:S.transactions,tasks:S.tasks,files:S.files,settings:S.settings,fin:S.fin});
function readKey(k){const t=localStorage.getItem(k);return t?JSON.parse(t):null}
function load(){
  let r=null;
  try{
    try{r=readKey(LS)}catch(e){r=null;if(localStorage.getItem(LS)){const b=readKey(LSB);if(b){r=b;meta.recovered=true}}}
    if(DEMO_ON&&!r){r=demoDataset();try{localStorage.setItem(LS,JSON.stringify(r))}catch(e){}}
  }catch(e){meta.noStorage=true}
  Object.assign(S,sanitize(r));
}
function save(force){
  let prev=null;try{prev=localStorage.getItem(LS)}catch(e){}
  if(!applyingRemote&&window.EUKOX&&EUKOX.onSave){try{EUKOX.onSave(prev)}catch(e){console.error(e)}}
  const json=snapshotJSON();
  try{
    const now=Date.now();
    if(prev&&(force||now-bakAt>300000)){try{localStorage.setItem(LSB,prev);bakAt=now}catch(e){}}
    localStorage.setItem(LS,json);
    meta.saveErr=false;meta.savedAt=now;
    if(!applyingRemote&&!DEMO_ON&&window.EUKOCloud&&cloudSession())EUKOCloud.changed();
  }catch(e){meta.saveErr=true;console.error(e)}
  saveUI(true);
  if(meta.saveErr)toast('No se pudo guardar en este navegador. Descarga un respaldo desde Ajustes.');
  return !meta.saveErr;
}
const CLOUDTXT={connecting:'Conectando nube…',pending:'Sincronizando…',synced:'Nube sincronizada',error:'Nube sin conexión'};
function saveUI(pulse){
  const c=$('#savechip');
  if(c){const d=new Date(meta.savedAt||Date.now());c.textContent=meta.saveErr?'Sin guardar':!navigator.onLine?(cloudSession()?'Sin conexión · se subirá al volver':'Sin conexión · guardado aquí'):cloudSession()&&CLOUDTXT[cloudSt]?CLOUDTXT[cloudSt]:(meta.savedAt?'Guardado '+pad(d.getHours())+':'+pad(d.getMinutes()):'Datos locales');
    c.classList.toggle('err',meta.saveErr||(cloudSession()&&cloudSt==='error'&&navigator.onLine));c.classList.toggle('off',!navigator.onLine);if(pulse&&!meta.saveErr){c.classList.remove('pulse');void c.offsetWidth;c.classList.add('pulse')}}
  const g=$('#gearbtn');if(g)g.classList.toggle('err',meta.saveErr||meta.noStorage);
}
const undoStack=[];
function snap(){undoStack.push(snapshotJSON());if(undoStack.length>25)undoStack.shift()}
function doUndo(){const s=undoStack.pop();if(!s){toast('No hay nada que deshacer');return}Object.assign(S,sanitize(JSON.parse(s)));save();render(false);refreshFiles();toast('Cambio deshecho')}

/* 2.5.6 · feedback animado al registrar Gasto/Ingreso (datos ya guardados antes de llamar) */
let txpT1=0,txpT2=0,txpT3=0;
function playTxFeedback(type,o){
  o=o||{};const out=type==='egreso',lbl=o.msg||(out?'Gasto registrado':'Ingreso registrado');
  const fin=()=>{closeOverlay(true);commit(lbl,true)};
  const md=document.querySelector('#overlay .modal, #overlayR .modal, .modal');
  if(!md||matchMedia('(prefers-reduced-motion:reduce)').matches||o.plain){fin();return}
  const sb=md.querySelector('[type=submit]');
  if(sb){sb.style.minHeight=sb.offsetHeight+'px';sb.classList.add('tx-btn','is-loading');if(!sb.querySelector('.tx-bl')){sb.dataset.lbl=sb.textContent.trim();sb.innerHTML='<span class="tx-bl">'+esc(sb.dataset.lbl)+'</span><span class="tx-spin" aria-hidden="true"></span><svg class="tx-chk" viewBox="0 0 24 24" aria-hidden="true"><path d="m5.5 12.5 4.2 4.2 8.8-9.4"/></svg>'}}
  md.classList.add('tx-ok',out?'tx-out':'tx-in');
  document.getElementById('txfx')?.remove();
  const rc=md.getBoundingClientRect(),fx=document.createElement('div');fx.id='txfx';fx.className=out?'out':'in';fx.setAttribute('aria-hidden','true');
  fx.style.cssText='left:'+rc.left+'px;top:'+rc.top+'px;width:'+rc.width+'px;height:'+rc.height+'px;border-radius:'+getComputedStyle(md).borderRadius;
  fx.innerHTML='<i class="fx-ring"></i><span class="fx-core"><i class="fx-sp"></i><i class="fx-pulse"></i><svg viewBox="0 0 24 24"><path d="m6 12.5 4 4 8-9"/></svg></span>';
  document.body.appendChild(fx);void fx.offsetWidth;fx.classList.add('go');
  let p=document.getElementById('txpill');if(!p){p=document.createElement('div');p.id='txpill';p.setAttribute('role','status');document.body.appendChild(p)}
  clearTimeout(txpT1);clearTimeout(txpT2);clearTimeout(txpT3);
  p.className='';p.dataset.t=out?'out':'in';
  p.innerHTML='<span class="tp-i"><i class="tp-sp"></i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5.5 12.5 4.2 4.2 8.8-9.4"/></svg></span><span class="tp-t" data-a="Enviando…" data-b="'+esc(lbl)+'">Enviando…</span>'
   +(o.id?'<button type="button" class="tp-v" data-act="'+(o.act||'editTx')+'" data-id="'+esc(o.id)+'">Ver</button>':'')+'<button type="button" class="tp-u" data-act="undo">Deshacer</button>';
  void p.offsetWidth;p.classList.add('on');
  save();render(false);haptic('success');
  txpT1=setTimeout(()=>{md.classList.add('tx-done');fx.classList.add('done');if(sb){sb.classList.remove('is-loading');sb.classList.add('is-done')}p.classList.add('done');p.querySelector('.tp-t').textContent=lbl},620);
  txpT2=setTimeout(()=>{closeOverlay(true);fx.classList.add('out2');setTimeout(()=>fx.remove(),320)},1250);
  txpT3=setTimeout(()=>{p.classList.remove('on','done')},5000)}
function commit(msg,canUndo){save();render(false);if(msg)haptic('success');if(msg)toast(msg,canUndo?'Deshacer':'',canUndo?'undo':'')}
function upsert(coll,o){const a=S[coll],i=a.findIndex(x=>x.id===o.id);if(i>=0)a[i]=o;else a.push(o)}
function removeItem(coll,id){S[coll]=S[coll].filter(x=>x.id!==id)}


/* ===== nube: sincronización entre dispositivos (solo sesión con Google) ===== */
function cloudBoxInner(){
  const cs=cloudSession();
  if(!cs)return '<h3>Sincronización en la nube</h3><p>Estás en sesión <b>local</b>: tus datos viven solo en este dispositivo. Para tener los mismos datos en todos tus dispositivos, cierra sesión y entra con <b>Google</b>.</p>';
  const txt={connecting:'Conectando…',pending:'Subiendo cambios…',synced:'Todo sincronizado',error:cloudMsg||'Sin conexión',off:cloudMsg==='cancel'?'Sincronización en pausa (elegiste no sincronizar)':'No se pudo iniciar la sincronización. Cierra sesión y vuelve a entrar con Google.'}[cloudSt]||'…';
  return '<h3>Sincronización en la nube</h3><p>Cuenta: <b>'+esc(cs.email||'')+'</b><br>Estado: <b>'+esc(txt)+'</b></p><p style="font-size:12.5px;color:var(--fg3)">Se sincronizan clientes, movimientos, tareas, metas, presupuestos y los soportes (fotos y PDF).</p><div class="setrow"><button class="btn ghost" data-act="cloudNow">Sincronizar ahora</button></div>';
}
let pendingChoice=null;
const cloudApi={
  getState:()=>({clients:S.clients,transactions:S.transactions,tasks:S.tasks,files:S.files,settings:S.settings,fin:S.fin,profile:PF}),
  fget:id=>fget(id),fput:(id,b)=>fput(id,b),
  filesReady:()=>{try{render(false);if(typeof refreshFiles==='function')refreshFiles()}catch(e){}},
  hasData:()=>S.clients.length+S.transactions.length+S.tasks.length+(S.fin&&S.fin.ptx?S.fin.ptx.length+S.fin.xf.length:0)>0,
  apply:o=>{
    const n=sanitize(o);applyingRemote=true;
    if(o&&o.profile&&typeof o.profile==='object'){const q=o.profile;PF={name:String(q.name||'').slice(0,40),code:String(q.code||'').slice(0,24),photo:okPhoto(q.photo)};try{localStorage.setItem(PFK,JSON.stringify(PF))}catch(e){}try{applyProfile()}catch(e){}}
    try{S.clients=n.clients;S.transactions=n.transactions;S.tasks=n.tasks;S.settings=n.settings;S.fin=n.fin;
      const owners=new Set(S.clients.map(c=>'client:'+c.id).concat(S.transactions.map(x=>'tx:'+x.id)));S.files=n.files;
      undoStack.length=0;save(true)}
    finally{applyingRemote=false}
    render(false);
  },
  status:(s,m)=>{cloudSt=s;cloudMsg=m||'';saveUI(false);const b=$('#cloudbox');if(b)b.innerHTML=cloudBoxInner();if(s==='error'&&m)toast(m)},
  notify:m=>toast(m),
  choose:kind=>new Promise(res=>{
    const open=()=>{
      if(ov.classList.contains('open')){setTimeout(open,600);return}
      pendingChoice=res;ovCloseCb=()=>{if(pendingChoice){const f=pendingChoice;pendingChoice=null;f('cancel')}};
      openOverlay('<div class="mh"><h2>Sincronizar tus datos</h2></div><p style="color:var(--fg2);margin-bottom:14px">'+(kind==='first'?'Ya hay datos guardados en la nube y también en este dispositivo. ¿Cuáles quieres usar?':'Los datos de la nube cambiaron mientras tenías cambios sin subir en este dispositivo. ¿Cuáles quieres conservar?')+'</p>'
        +'<div class="stack"><button class="btn pri" data-act="syncChoice" data-v="cloud">Usar los de la nube</button><small style="color:var(--fg3);margin:-4px 0 6px">Reemplaza los de este dispositivo (se guarda una copia automática).</small>'
        +'<button class="btn ghost" data-act="syncChoice" data-v="local">Usar los de este dispositivo</button><small style="color:var(--fg3);margin:-4px 0 6px">Reemplaza los de la nube.</small>'
        +'<button class="btn ghost" data-act="syncChoice" data-v="cancel">Ahora no</button></div>',true);
    };
    setTimeout(open,400);
  })
};

/* ===== soportes (comprobantes): los archivos viven en IndexedDB, los datos en localStorage ===== */
let idbP=null;
function idb(){return idbP||(idbP=new Promise((res,rej)=>{if(!window.indexedDB)return rej(new Error('noidb'));const r=indexedDB.open('euko-files',1);r.onupgradeneeded=()=>r.result.createObjectStore('blobs');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);r.onblocked=()=>rej(new Error('blocked'))}))}
const idbTx=(mode,fn)=>idb().then(db=>new Promise((res,rej)=>{const t=db.transaction('blobs',mode),q=fn(t.objectStore('blobs'));t.oncomplete=()=>res(q&&q.result);t.onerror=()=>rej(t.error);t.onabort=()=>rej(t.error)}));
const fput=(id,blob)=>idbTx('readwrite',s=>s.put(blob,id));
const fget=id=>idbTx('readonly',s=>s.get(id));
const fdel=id=>idbTx('readwrite',s=>s.delete(id));
const fkeys=()=>idbTx('readonly',s=>s.getAllKeys());
const fsize=n=>n>=1048576?(n/1048576).toFixed(1).replace('.',',')+' MB':Math.max(1,Math.round(n/1024))+' KB';
const blobToDataUrl=b=>new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=()=>rej(r.error);r.readAsDataURL(b)});
function dataUrlToBlob(u){const m=/^data:([^;,]+)?(;base64)?,(.*)$/.exec(u);if(!m)return null;const bin=m[2]?atob(m[3]):decodeURIComponent(m[3]),a=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)a[i]=bin.charCodeAt(i);return new Blob([a],{type:m[1]||'application/octet-stream'})}
async function prepFile(f){
  if(/^image\//.test(f.type)){
    try{const bmp=await createImageBitmap(f),sc=Math.min(1,1600/Math.max(bmp.width,bmp.height)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(bmp.width*sc));c.height=Math.max(1,Math.round(bmp.height*sc));
      const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(bmp,0,0,c.width,c.height);
      const blob=await new Promise(r=>c.toBlob(r,'image/jpeg',.8));if(blob)return {blob,mime:'image/jpeg',ext:'jpg'}}catch(e){}
    if(/^image\/(jpeg|png|webp|gif)$/.test(f.type)&&f.size<=3e6)return {blob:f,mime:f.type,ext:f.type.split('/')[1]};
    return null}
  if(f.type==='application/pdf'&&f.size<=4e6)return {blob:f,mime:'application/pdf',ext:'pdf'};
  return null;
}
let FC={};
const calcFC=()=>{FC={};S.files.forEach(f=>{FC[f.owner]=(FC[f.owner]||0)+1})};
const clipHtml=k=>FC[k]?'<span class="clip">'+ico('clip')+FC[k]+'</span>':'';
async function gcFiles(){if(DEMO_ON)return;try{const keys=await fkeys();if(draft.length||ov.classList.contains('open'))return;const ids=new Set(S.files.map(f=>f.id));for(const k of keys){if(!ids.has(k))await fdel(k)}}catch(e){}}
const dropFilesOf=owner=>{S.files=S.files.filter(f=>f.owner!==owner)};

/* datos de ejemplo (no se guardan) */
let _demo=null;
function buildDemo(){
  if(_demo&&_demo.t===today())return _demo.d;
  const t=today();let seed=11;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
  const names=['Camila Restrepo','Andrés Villamil','Laura Gómez','Julián Ortega','Valentina Cruz','Sebastián Mejía','Daniela Pardo','Mateo Arango','Sofía Linares','Felipe Cano','Isabela Duarte','Santiago Rueda','Natalia Barrios','Daniel Zapata'];
  const plans=[['Básico',120000],['Pro',250000],['VIP',480000]];
  const pi=[1,0,2,1,0,1,2,0,1,1,0,2,1,0],ago=[7,7,6,6,5,5,4,4,3,3,2,2,1,0],nxt=[3,-2,12,18,5,-5,9,22,1,-1,14,7,25,28];
  const clients=names.map((n,i)=>{
    const st=i===5||i===9?'Pendiente':i===12?'Inactivo':'Activo';
    return {id:'d-c'+i,demo:true,name:n,phone:'3'+(10+i%5)+' '+(200+i*13)+' '+(1000+i*37),email:n.toLowerCase().normalize('NFD').replace(/[^a-z ]/g,'').replace(/ /g,'.')+'@correo.com',
      plan:plans[pi[i]][0],fee:plans[pi[i]][1],payEntity:['nequi','bancolombia','daviplata','nu','davivienda'][i%5],status:st,joined:addDays(addMonths(t,-ago[i]),-((i*2)%10)),nextPay:st==='Inactivo'?'':addDays(t,nxt[i]),notes:''};
  });
  const tx=[];
  clients.forEach((c,i)=>{
    for(let k=0;k<=ago[i];k++){
      const d=addMonths(c.joined,k);if(d>t)break;
      if(c.status==='Inactivo'&&k>Math.max(0,ago[i]-2))break;
      const last=k===ago[i]||addMonths(c.joined,k+1)>t;
      tx.push({id:'d-t'+i+'-'+k,demo:true,type:'ingreso',date:d,amount:c.fee,category:'Membresías',concept:'Membresía '+c.plan,clientId:c.id,method:'Transferencia',entity:c.payEntity,status:(c.status==='Pendiente'&&last)?'Pendiente':'Completado'});
    }
  });
  [[1,150000,0,'Asesoría puntual'],[2,220000,4,'Revisión de estrategia'],[3,300000,2,'Asesoría puntual'],[4,180000,10,'Análisis personalizado'],[1,260000,7,'Asesoría puntual']].forEach((a,j)=>{
    const d=addDays(t,-(a[0]*26+a[2]));tx.push({id:'d-a'+j,demo:true,type:'ingreso',date:d,amount:a[1],category:'Asesorías',concept:a[3],clientId:clients[(j*3+1)%clients.length].id,method:'Transferencia',entity:['bancolombia','nequi','nu'][j%3],status:'Completado'})});
  for(let m=0;m<6;m++){
    const base=new Date();const mk=day=>ymd(new Date(base.getFullYear(),base.getMonth()-m,Math.min(day,28)));
    [[5,'Datos deportivos (API)','Herramientas',190000,'Tarjeta','visa'],[8,'Suscripciones de análisis','Herramientas',95000,'Tarjeta','mastercard'],[12,'Publicidad en redes','Publicidad',Math.round((180000+rnd()*260000)/1000)*1000,'Crédito','addi'],[20,'Contabilidad','Servicios',150000,'Transferencia','bancolombia'],[25,'Impuestos','Impuestos',110000,'Transferencia','pse']].forEach((e,j)=>{
      const d=mk(e[0]);if(d<=t)tx.push({id:'d-e'+m+'-'+j,demo:true,type:'egreso',date:d,amount:e[3],category:e[2],concept:e[1],clientId:'',method:e[4],entity:e[5],installments:e[4]==='Crédito'?3:0,status:'Completado'})})
  }
  const tasks=[
    {id:'d-k1',demo:true,date:t,text:'Enviar el análisis de la jornada a los clientes VIP',done:true,clientId:''},
    {id:'d-k2',demo:true,date:t,text:'Confirmar el pago de Valentina Cruz',done:false,clientId:'d-c4'},
    {id:'d-k3',demo:true,date:t,text:'Revisar el rendimiento semanal',done:true,clientId:''},
    {id:'d-k4',demo:true,date:t,text:'Publicar el resumen en el canal privado',done:false,clientId:''},
    {id:'d-k5',demo:true,date:t,text:'Llamar a Felipe Cano por su renovación',done:false,clientId:'d-c9'},
    {id:'d-k6',demo:true,date:addDays(t,-1),text:'Responder la consulta de Mateo Arango',done:false,clientId:'d-c7'},
    {id:'d-k7',demo:true,date:addDays(t,1),text:'Preparar el reporte mensual para clientes',done:false,clientId:''}
  ];
  const d={clients,transactions:tx,tasks,files:[]};_demo={t,d};return d;
}
/* ===== MODO DEMO: datos inventados de negocio, personal y global (se guardan aparte, no tocan tus datos ni la nube) ===== */
function demoDataset(){
  const t=today();let seed=2026;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
  const ri=(a,b)=>Math.floor(a+rnd()*(b-a+1)),pick=a=>a[ri(0,a.length-1)],r1k=v=>Math.round(v/1000)*1000;
  const names=['Camila Restrepo','Andrés Villamil','Laura Gómez','Julián Ortega','Valentina Cruz','Sebastián Mejía','Daniela Pardo','Mateo Arango','Sofía Linares','Felipe Cano','Isabela Duarte','Santiago Rueda','Natalia Barrios','Daniel Zapata','Mariana Londoño','Esteban Quintero','Paula Cárdenas','Nicolás Herrera','Juliana Osorio','Camilo Betancur','Luisa Fernanda Mora','David Salazar','Carolina Ibáñez','Tomás Acevedo','Alejandra Peña','Mauricio Vélez','Gabriela Soto','Ricardo Naranjo'];
  const plans=[['Básico',120000],['Pro',250000],['VIP',480000]],ents=['nequi','bancolombia','daviplata','nu','davivienda'];
  const accN=['a-neg','a-bco','a-nq','a-dp'];
  const clients=names.map((n,i)=>{const pl=plans[[1,0,2,1,0,1,2,0,1,1,0,2,1,0][i%14]],ago=ri(0,11),st=i%11===5?'Pendiente':i%13===12?'Inactivo':'Activo';
    return {id:'m-c'+i,name:n,phone:'3'+(10+i%5)+' '+(200+i*13)+' '+(1000+i*37),email:n.toLowerCase().normalize('NFD').replace(/[^a-z ]/g,'').replace(/ /g,'.')+'@correo.com',plan:pl[0],fee:pl[1],payEntity:ents[i%5],status:st,joined:addDays(addMonths(t,-ago),-ri(0,9)),nextPay:st==='Inactivo'?'':addDays(t,ri(-6,26)),notes:'',acct:accN[i%4]}});
  const tx=[];let n=0;
  clients.forEach(c=>{for(let k=0;k<=12;k++){const d=addDays(addMonths(c.joined,k),ri(-1,2));if(d>t)break;if(c.status==='Inactivo'&&d>addMonths(t,-2))break;
    const last=addMonths(c.joined,k+1)>t;tx.push({id:'m-t'+(n++),type:'ingreso',date:d,amount:c.fee,category:'Membresías',concept:'Membresía '+c.plan+' · '+c.name.split(' ')[0],clientId:c.id,method:pick(['Transferencia','Transferencia','Efectivo','Tarjeta']),entity:c.payEntity,status:(c.status==='Pendiente'&&last)?'Pendiente':'Completado',account:c.acct})}});
  for(let d=0;d<365;d++){const dt=addDays(t,-d);
    if(rnd()<.22)tx.push({id:'m-a'+(n++),type:'ingreso',date:dt,amount:r1k(ri(90000,420000)),category:'Asesorías',concept:pick(['Asesoría puntual','Revisión de estrategia','Análisis personalizado','Sesión de gestión de banca']),clientId:pick(clients).id,method:'Transferencia',entity:pick(ents),status:'Completado',account:pick(accN)});
    if(rnd()<.34)tx.push({id:'m-e'+(n++),type:'egreso',date:dt,amount:r1k(ri(18000,210000)),category:pick(['Publicidad','Herramientas','Servicios','Publicidad']),concept:pick(['Pauta en redes','Datos deportivos (API)','Diseño de piezas','Hosting y dominio','Suscripción de análisis','Comisión de plataforma']),clientId:'',method:pick(['Tarjeta','Transferencia','Crédito']),entity:pick(['visa','mastercard','bancolombia','nu','addi']),installments:0,status:'Completado',account:'a-neg'})}
  for(let m=0;m<12;m++){const mk=day=>ymd(new Date(new Date().getFullYear(),new Date().getMonth()-m,day));
    [[3,'Contabilidad','Servicios',150000],[10,'Herramientas de análisis','Herramientas',280000],[24,'Impuestos','Impuestos',r1k(ri(90000,240000))]].forEach((e,j)=>{const d=mk(e[0]);if(d<=t)tx.push({id:'m-f'+m+'-'+j,type:'egreso',date:d,amount:e[3],category:e[2],concept:e[1],clientId:'',method:'Transferencia',entity:'bancolombia',installments:0,status:'Completado',account:'a-neg'})})}
  const tasks=[['Enviar el análisis de la jornada a los clientes VIP',0,1],['Confirmar el pago de '+names[4],0,0],['Revisar el rendimiento semanal',0,1],['Publicar el resumen en el canal privado',0,0],['Llamar a '+names[9]+' por su renovación',0,0],['Responder la consulta de '+names[7],-1,0],['Preparar el reporte mensual para clientes',1,0],['Actualizar las tarifas de los planes',2,0],['Cobrar membresías pendientes',3,0]].map((a,i)=>({id:'m-k'+i,date:addDays(t,a[1]),text:a[0],done:!!a[2],clientId:'',createdAt:''}));
  /* cuentas */
  const own={titular:'EUKO Demo S.A.S.',doc:'NIT 901.234.567-8'};
  const acc=[
    Object.assign({id:'a-neg',name:'Caja negocio',scope:'negocio',ent:'bancolombia',code:'NEG',open:1800000,ic:'🏦',cob:1,tipo:'Ahorros',num:'123-456789-01',llave:'@euko.demo'},own),
    Object.assign({id:'a-bco',name:'Bancolombia cobros',scope:'negocio',ent:'bancolombia',code:'BCC',open:650000,ic:'🟡',cob:1,tipo:'Corriente',num:'098-765432-10',llave:''},own),
    Object.assign({id:'a-nq',name:'Nequi negocio',scope:'negocio',ent:'nequi',code:'NQN',open:240000,ic:'📱',cob:1,tipo:'Nequi',num:'3001234567',llave:'3001234567'},own),
    Object.assign({id:'a-dp',name:'Daviplata negocio',scope:'negocio',ent:'daviplata',code:'DPN',open:120000,ic:'🔴',cob:1,tipo:'Daviplata',num:'3109876543',llave:''},own),
    {id:'a-efe',name:'Efectivo',scope:'personal',ent:'',code:'EFE',open:350000,ic:'💵'},
    {id:'a-nequi',name:'Nequi',scope:'personal',ent:'nequi',code:'NEQ',open:480000,ic:'📱'},
    {id:'a-banco',name:'Bancolombia',scope:'personal',ent:'bancolombia',code:'BCO',open:2100000,ic:'🏦'},
    {id:'a-ahorro',name:'Ahorros',scope:'personal',ent:'nu',code:'AHO',open:5000000,ic:'🐷'},
    {id:'a-nu',name:'Nu Mastercard',scope:'personal',ent:'nu',code:'NUC',open:0,ic:'💳',kind:'credito',limit:3500000,cut:20,due:5,fee:0,feeDay:0,feeSince:'',pay:'a-banco'}];
  const ptx=[];let pn=0;const P=(d,type,amount,cat,concept,a,status)=>{if(d>addDays(t,12))return;ptx.push({id:'m-p'+(pn++),type,date:d,amount,cat,concept,acc:a,status:status||'Completado'})};
  for(let d=0;d<365;d++){const dt=addDays(t,-d),wd=parse(dt).getDay();
    if(rnd()<.55)P(dt,'egreso',r1k(ri(9000,68000)),'c-com',pick(['Almuerzo','Domicilio','Mercado','Café y pan','Cena con amigos']),pick(['a-efe','a-nequi','a-nu']));
    if(rnd()<.3)P(dt,'egreso',r1k(ri(4000,60000)),'c-tra',pick(['Gasolina','Taxi','Metro','Parqueadero']),pick(['a-efe','a-nequi']));
    if((wd===5||wd===6)&&rnd()<.5)P(dt,'egreso',r1k(ri(25000,140000)),'c-oci',pick(['Cine','Salida','Videojuego','Concierto']),pick(['a-nu','a-nequi']));
    if(rnd()<.05)P(dt,'egreso',r1k(ri(60000,240000)),'c-rop','Ropa y calzado','a-nu');
    if(rnd()<.04)P(dt,'egreso',r1k(ri(40000,180000)),'c-sal','Cita médica y medicinas','a-banco');
    if(rnd()<.03)P(dt,'ingreso',r1k(ri(80000,500000)),'c-ext',pick(['Venta de usado','Trabajo extra','Reembolso']),'a-nequi')}
  for(let m=0;m<12;m++){const mk=day=>ymd(new Date(new Date().getFullYear(),new Date().getMonth()-m,day));
    P(mk(2),'egreso',1250000,'c-hog','Arriendo','a-banco');P(mk(6),'egreso',r1k(ri(150000,260000)),'c-hog','Servicios públicos','a-banco');
    P(mk(8),'egreso',38900,'c-sus','Netflix','a-nu');P(mk(9),'egreso',17900,'c-sus','Spotify','a-nu');P(mk(12),'egreso',89900,'c-edu','Curso en línea','a-nu');
    if(m>0)P(mk(5),'egreso',r1k(ri(700000,1500000)),'c-deu','Pago tarjeta Nu','a-banco');
    if(m%3===0)P(mk(15),'ingreso',r1k(ri(250000,600000)),'c-reg','Regalo de cumpleaños / prima','a-banco')}
  P(addDays(t,5),'egreso',120000,'c-oci','Entradas al partido','a-nu','Pendiente');P(addDays(t,9),'egreso',89000,'c-sal','Examen médico','a-banco','Pendiente');
  const xf=[];for(let m=0;m<12;m++){const d=ymd(new Date(new Date().getFullYear(),new Date().getMonth()-m,1));if(d<=t){xf.push({id:'m-x'+m,date:d,amount:r1k(ri(3000000,4200000)),from:'a-neg',to:'a-banco',note:'Sueldo del mes',kind:'sueldo'});
    xf.push({id:'m-s'+m,date:addDays(d,2),amount:r1k(ri(300000,700000)),from:'a-banco',to:'a-ahorro',note:'Ahorro mensual',kind:''})}}
  xf.push({id:'m-xn',date:addDays(t,-3),amount:200000,from:'a-banco',to:'a-nequi',note:'Recarga Nequi',kind:''});
  const bud={'c-com':900000,'c-tra':300000,'c-oci':350000,'c-sus':150000,'c-rop':200000,'c-sal':150000};
  return {clients,transactions:tx,tasks,files:[],settings:{goal:14000000,hideDemo:true,budgets:{Publicidad:1800000,Herramientas:900000}},fin:{acc,ptx,xf,bud}};
}

const demoOn=()=>!S.settings.hideDemo&&!S.clients.length&&!S.transactions.length&&!S.tasks.length;
const D=()=>demoOn()?buildDemo():S;
const cname=id=>{const c=D().clients.find(x=>x.id===id);return c?c.name:''};

/* ===== cálculos ===== */
function monthKeys(n){const t=new Date();const a=[];for(let i=n-1;i>=0;i--){const d=new Date(t.getFullYear(),t.getMonth()-i,1);a.push(d.getFullYear()+'-'+pad(d.getMonth()+1))}return a}
function totals(keys){
  const map={};keys.forEach(k=>map[k]={key:k,inc:0,exp:0});
  D().transactions.forEach(x=>{if(x.status==='Pendiente')return;const m=map[monthKey(x.date)];if(!m)return;if(x.type==='ingreso')m.inc+=x.amount;else m.exp+=x.amount});
  return keys.map(k=>map[k]);
}
const pending=()=>D().transactions.filter(x=>x.type==='ingreso'&&x.status==='Pendiente');
function delta(cur,prev,inv){
  if(!prev&&!cur)return '<span class="delta flat">sin cambio</span>';
  if(!prev)return '<span class="delta up">'+ico('up')+'nuevo</span>';
  const p=Math.round((cur-prev)/prev*100);if(p===0)return '<span class="delta flat">0%</span>';
  const good=inv?p<0:p>0;
  return '<span class="delta '+(good?'up':'down')+'">'+ico(p>0?'up':'down')+Math.abs(p)+'%</span>';
}
function dueInfo(c){
  if(!c.nextPay||c.status==='Inactivo')return null;
  const d=diffDays(c.nextPay,today());
  if(d<0)return {txt:'Vencido hace '+(-d)+(d===-1?' día':' días'),cls:'bad',d};
  if(d===0)return {txt:'Vence hoy',cls:'warn',d};
  if(d<=7)return {txt:'En '+d+(d===1?' día':' días'),cls:'warn',d};
  return {txt:fdate(c.nextPay),cls:'off',d};
}
const groupBy=(arr,f)=>{const m={};arr.forEach(x=>{const k=f(x)||'Sin categoría';m[k]=(m[k]||0)+x.amount});return Object.keys(m).map(k=>({k,v:m[k]})).sort((a,b)=>b.v-a.v)};

/* ===== estado de interfaz ===== */
const UIK='euko-ui';
const ui={view:'resumen',clientQ:'',clientStatus:'todos',clientPlan:'todos',clientSort:'name',txType:'todos',txQ:'',txMonth:'todos',txStatus:'todos',txCat:'todos',txEnt:'todos',txFrom:'',txTo:'',txDow:'',period:6,day:today(),lim:{c:30,t:30}};
try{const u=JSON.parse(localStorage.getItem(UIK)||'null');if(u){if([3,6,12].indexOf(u.period)>=0)ui.period=u.period;if(['name','fee','due','new'].indexOf(u.clientSort)>=0)ui.clientSort=u.clientSort}}catch(e){}
const saveUi=()=>{try{localStorage.setItem(UIK,JSON.stringify({period:ui.period,clientSort:ui.clientSort}))}catch(e){}};
const DEF={clientQ:'',clientStatus:'todos',clientPlan:'todos',txType:'todos',txQ:'',txFrom:'',txTo:'',txDow:'',txMonth:'todos',txStatus:'todos',txCat:'todos',txEnt:'todos'};
function resetFilters(){Object.assign(ui,DEF);ui.lim={c:30,t:30};const g=$('#gsearch');if(g)g.value=''}
const VIEWS=[
  {id:'resumen',label:'Resumen',short:'Inicio',icon:'home'},
  {id:'clientes',label:'Clientes',short:'Clientes',icon:'users'},
  {id:'movimientos',label:'Movimientos',short:'Dinero',icon:'swap'},
  {id:'reportes',label:'Reportes',short:'Reportes',icon:'chart'},
  {id:'agenda',label:'Gestión diaria',short:'Agenda',icon:'check'}
];

/* ===== componentes ===== */
const statusPill=s=>'<span class="pill '+(s==='Activo'||s==='Completado'?'ok':s==='Pendiente'?'warn':'off')+'">'+esc(s)+'</span>';
const count=(v,fmt)=>'<span class="num'+(fmt==='n'?'':' mv')+'" data-count="'+Math.round(v)+'" data-fmt="'+(fmt||'cop')+'">'+(fmt==='n'?Math.round(v):copRaw(v))+'</span>';
const head=(t,sub,acts)=>'<header class="vhead rev" style="--d:0"><button type="button" class="vlogo" data-act="logoTop" aria-label="Abrir menú superior" aria-haspopup="menu"><span class="logo-m" aria-hidden="true"><i class="ld"></i><i class="ll"></i></span></button><div><h1>'+t+'</h1></div><div class="acts">'+(acts||'')+'</div></header>';
const demoBanner=()=>demoOn()?'<div class="banner rev" style="--d:1"><span><b>Datos de ejemplo.</b> Así se verá tu panel. Desaparecen cuando registres tu primer cliente, movimiento o tarea.</span><button class="btn sm ghost" data-act="hideDemo">Ocultar ejemplos</button></div>':'';
const niceMax=v=>{if(v<=0)return 1;const p=Math.pow(10,Math.floor(Math.log10(v)));const f=v/p;return (f<=1?1:f<=2?2:f<=2.5?2.5:f<=5?5:10)*p};
const tipA=(t,hint)=>' data-tip="'+esc(t)+'"'+(hint?' data-hint="'+esc(hint)+'" data-arm="1"':'');
const drillA=(v,f)=>' data-act="drill" data-v="'+v+'" data-f="'+esc(JSON.stringify(f||{}))+'"';
const tapA=(v,f,label)=>drillA(v,f)+' role="button" tabindex="0" aria-label="'+esc(label)+'"';

function candles(ms,attrs,lbl,W0,H0){
  const W=W0||380,H=H0||210,pl=6,pr=W>500?52:44,pt=14,pb=24;
  const mx=niceMax(Math.max(1,...ms.map(m=>Math.max(m.inc,m.exp)))),n=ms.length,gw=(W-pl-pr)/n,cw=Math.min(16,gw*.42),y=v=>pt+(H-pt-pb)*(1-v/mx),ext=(H-pt-pb)*.07;
  let s='<svg class="chart trade" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="'+esc(lbl||'Ingresos y egresos por mes')+'"><defs><linearGradient id="tdl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--acc,#8b6cff)" stop-opacity=".35"/><stop offset="1" stop-color="var(--acc,#8b6cff)" stop-opacity="0"/></linearGradient></defs>';
  for(let i=0;i<=4;i++){const v=mx/4*i,yy=y(v);s+='<line class="gridl" x1="'+pl+'" x2="'+(W-pr)+'" y1="'+yy+'" y2="'+yy+'"/><text class="mv" x="'+(W-pr+6)+'" y="'+(yy+3)+'" text-anchor="start">'+kfmt(v)+'</text>'}
  const pts=ms.map((m,i)=>[pl+gw*i+gw/2,y(m.inc)]);
  if(n>1){s+='<path d="'+smooth(pts)+' L'+pts[n-1][0]+' '+(H-pb)+' L'+pts[0][0]+' '+(H-pb)+'Z" fill="url(#tdl)"/><path class="tline" d="'+smooth(pts)+'" fill="none" stroke="var(--acc,#8b6cff)" stroke-width="1.6" stroke-linecap="round"/>'}
  ms.forEach((m,i)=>{
    const cx=pl+gw*i+gw/2,up=m.inc>=m.exp,hi=Math.max(m.inc,m.exp),lo=Math.min(m.inc,m.exp),col=up?'#2ee59d':'#ff5d6c';
    const yt=y(hi),yb=y(lo),bh=Math.max(yb-yt,2.5),w1=Math.max(yt-ext,pt-4),w2=Math.min(yb+ext,H-pb);
    s+='<g class="bar-g cd" tabindex="0" role="button" aria-label="'+esc(m.lbl||mlong(m.key))+'"'+attrs(m)+'>'
      +'<rect class="hit" x="'+(cx-gw/2)+'" y="'+pt+'" width="'+gw+'" height="'+(H-pt-pb)+'"/>'
      +'<line class="wk" x1="'+cx+'" x2="'+cx+'" y1="'+w1+'" y2="'+w2+'" stroke="'+col+'" stroke-width="1.5" stroke-linecap="round"/>'
      +'<rect class="b" style="--i:'+i+'" x="'+(cx-cw/2)+'" y="'+yt+'" width="'+cw+'" height="'+bh+'" rx="2.5" fill="'+col+'"/>'
      +'<text x="'+cx+'" y="'+(H-7)+'" text-anchor="middle">'+(m.lbl||mlabel(m.key))+'</text></g>';
  });
  const L=ms[n-1],ly=y(L.inc);
  s+='<line class="tl" x1="'+pl+'" x2="'+(W-pr)+'" y1="'+ly+'" y2="'+ly+'" stroke="var(--acc,#8b6cff)" stroke-dasharray="3 3" stroke-opacity=".7"/><rect x="'+(W-pr+1)+'" y="'+(ly-8)+'" width="'+(pr-1)+'" height="16" rx="5" fill="var(--acc,#6c4dff)"/><text x="'+(W-pr+1+(pr-1)/2)+'" y="'+(ly+3.5)+'" text-anchor="middle" class="tagt">'+kfmt(L.inc)+'</text>';
  return s+'</svg>';
}
/* ===== gráficas estilo trading: velas reales (balance acumulado), interacción, ampliar y periodo mensual ===== */
let tcN=0,evScopeFn=null,IXT=null;const TC={},TFS=[['7D','7 d',7,1],['30D','30 d',30,1],['90D','90 d',90,7],['6M','6 m',182,7],['MES','Mes',365,30]];
const MESES_C=['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'],DIAS_C=['dom','lun','mar','mié','jue','vie','sáb'],DIAS_L=['Lunes','Martes','Miércoles','Jueves','Viernes','Sábado','Domingo'],WDI=[1,2,3,4,5,6,0];
const ymdOf=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const dShort=s=>{const p=String(s).split('-'),d=new Date(+p[0],+p[1]-1,+p[2]);return DIAS_C[d.getDay()]+' '+d.getDate()+' '+MESES_C[d.getMonth()]};
const dTiny=s=>{const p=String(s).split('-');return (+p[2])+' '+MESES_C[+p[1]-1]};
const mTiny=s=>{const p=String(s).split('-');return MESES_C[+p[1]-1]+' '+String(p[0]).slice(2)};
const tcVol=()=>{try{return localStorage.getItem('euko-tcvol')==='1'}catch(e){return false}};
function tcEvents(scope){
  if(evScopeFn)return evScopeFn(scope);
  return (S.transactions||[]).filter(x=>x.status!=='Pendiente').map(x=>({d:x.date,t:x.type,a:+x.amount||0,id:x.id}));
}
function tcBuild(st){
  const scope=st.scope,ev=tcEvents(scope).filter(x=>x.d&&x.a).sort((a,b)=>a.d<b.d?-1:a.d>b.d?1:0);
  if(st.wd){
    const keys=st.keys,bk=WDI.map(w=>({w,s:'',e:'',inc:0,exp:0,n:0,o:0,c:0,h:0,l:0,name:DIAS_L[WDI.indexOf(w)]}));
    ev.forEach(x=>{if(keys&&keys.indexOf(String(x.d).slice(0,7))<0&&keys.indexOf(String(x.d).slice(0,10))<0)return;const p=String(x.d).split('-'),w=new Date(+p[0],+p[1]-1,+p[2]).getDay(),b=bk[WDI.indexOf(w)];if(x.t==='ingreso')b.inc+=x.a;else b.exp+=x.a;b.n++});
    let cum=0;bk.forEach(b=>{b.o=cum;b.h=cum+b.inc;b.l=cum-b.exp;cum+=b.inc-b.exp;b.c=cum;b.h=Math.max(b.h,b.o,b.c);b.l=Math.min(b.l,b.o,b.c)});
    return {bk,step:7,tf:'WD'};
  }
  const T=TFS.filter(t=>t[0]===st.tf)[0]||TFS[1],now=new Date();now.setHours(12,0,0,0);
  const bk=[];let step=T[3];
  if(T[0]==='MES'&&st.fecha){const p=st.ym.split('-'),y0=+p[0],m0=+p[1]-1,dim=new Date(y0,m0+1,0).getDate(),ts=ymdOf(now);
    for(let d=1;d<=dim;d++){const x=ymdOf(new Date(y0,m0,d,12));bk.push({s:x,e:x,inc:0,exp:0,n:0,o:0,c:0,h:0,l:0,fut:x>ts})}}
  else if(T[0]==='MES'){for(let i=11;i>=0;i--){const s=new Date(now.getFullYear(),now.getMonth()-i,1,12),e=new Date(s.getFullYear(),s.getMonth()+1,0,12);if(e>now)e.setTime(now.getTime());bk.push({s:ymdOf(s),e:ymdOf(e),inc:0,exp:0,n:0,o:0,c:0,h:0,l:0,mon:1})}}
  else{const days=T[2],first=new Date(now);first.setDate(first.getDate()-days+1);const nb=Math.ceil(days/step);
    for(let i=0;i<nb;i++){const s=new Date(first);s.setDate(s.getDate()+i*step);const e=new Date(s);e.setDate(e.getDate()+step-1);if(e>now)e.setTime(now.getTime());bk.push({s:ymdOf(s),e:ymdOf(e),inc:0,exp:0,n:0,o:0,c:0,h:0,l:0})}}
  const lim=bk[0].s;let cum=0,k=0;
  bk.forEach(b=>{b.o=cum;b.h=cum;b.l=cum;
    while(k<ev.length&&ev[k].d<lim)k++;
    while(k<ev.length&&ev[k].d<=b.e){const x=ev[k++];if(x.d<b.s)continue;const inn=x.t==='ingreso';cum+=inn?x.a:-x.a;if(inn)b.inc+=x.a;else b.exp+=x.a;b.n++;b.h=Math.max(b.h,cum);b.l=Math.min(b.l,cum)}
    b.c=cum});
  return {bk,step,tf:T[0]};
}
function tcSvg(id){const st=TC[id];return '<svg class="chart trade tcs'+(st.big?' tcz':'')+'" viewBox="0 0 '+tcDims(st).W+' '+tcDims(st).H+'" role="img" aria-label="'+esc(st.label||'Gráfica de balance')+'">'+tcInner(id)+'</svg>'}
function tcDims(st){const mob=matchMedia('(max-width:700px)').matches,big=!!st.big;return {W:mob?430:(big?1100:760),H:mob?(big?340:250):(big?470:290),mob,big}}
function tcInner(id){
  const st=TC[id],D=tcBuild(st),bk=D.bk,n=bk.length,{W,H,mob,big}=tcDims(st),vol=tcVol();
  const pl=6,pr=mob?50:58,pt=12,vb=vol?46:0,pb=22,ph=H-pt-vb-pb-(vol?8:6),pw=W-pl-pr;
  const v=st.v||{};let i0=v.i0!=null?v.i0:0,i1=v.i1!=null?v.i1:n;
  const gw=pw/(i1-i0),cw=Math.max(2.5,Math.min(big?34:18,gw*.62));
  let hi=0,lo=0,any=false;const a=Math.max(0,Math.floor(i0)-1),z=Math.min(n-1,Math.ceil(i1));
  for(let i=a;i<=z;i++){const b=bk[i];if(b.fut)continue;if(!any){hi=b.h;lo=b.l;any=true}else{hi=Math.max(hi,b.h);lo=Math.min(lo,b.l)}}
  if(!st.v||v.y0==null){hi=Math.max(hi,0);lo=Math.min(lo,0)}
  if(hi===lo)hi=lo+1;const rg=hi-lo;let top=hi+rg*.08,bot=lo-rg*.08;if(bot>lo&&lo>=0&&!(st.v&&v.y0!=null))bot=Math.min(lo,0);
  if(v.y0!=null){bot=v.y0;top=v.y1}
  const y=q=>pt+ph*(1-(q-bot)/(top-bot)),xc=i=>pl+(i+.5-i0)*gw;
  let vm=1;bk.forEach(b=>{vm=Math.max(vm,b.inc,b.exp)});const vy=q=>H-pb-(vb*q/vm);
  st.geo={W,pl,pr,gw,n,i0,i1,pt,ph,pw,top,bot};st.bk=bk;st.cur={i0,i1,y0:bot,y1:top};
  const cid='cp'+id;let s='<defs><clipPath id="'+cid+'"><rect x="'+pl+'" y="0" width="'+pw+'" height="'+(H-pb+2)+'"/></clipPath></defs>';
  const zy=Math.max(pt+6,Math.min(pt+ph-6,y(0))),zin=y(0)>=pt&&y(0)<=pt+ph;
  for(let t=0;t<=4;t++){const q=bot+(top-bot)/4*t,yy=y(q);s+='<line class="gridl" x1="'+pl+'" x2="'+(W-pr)+'" y1="'+yy+'" y2="'+yy+'"/>'+(Math.abs(yy-zy)<12?'':'<text class="mv" x="'+(W-pr+6)+'" y="'+(yy+3)+'">'+kfmt(q)+'</text>')}
  s+='<g clip-path="url(#'+cid+')">';
  s+='<line class="tc0" x1="'+pl+'" x2="'+(W-pr)+'" y1="'+zy+'" y2="'+zy+'"/>';
  const vis=i1-i0,ev=st.wd?1:Math.max(1,Math.ceil(vis/(mob?7:(big?16:11))));
  for(let i=a;i<=z;i++){const b=bk[i];if(b.fut)continue;
    const cx=xc(i),up=b.c>=b.o,flat=b.n===0,cls=flat?'tcf':up?'tcu':'tcd',yo=y(b.o),yc=y(b.c),yt=Math.min(yo,yc),bh=Math.max(Math.abs(yo-yc),2);
    s+='<g class="tcg '+cls+'" data-i="'+i+'">'
     +'<line class="tcw" x1="'+cx+'" x2="'+cx+'" y1="'+y(b.h)+'" y2="'+y(b.l)+'"/>'
     +'<rect class="tcb'+(st.v?' nz':'')+'" style="--i:'+i+'" x="'+(cx-cw/2)+'" y="'+yt+'" width="'+cw+'" height="'+bh+'" rx="'+(cw>6?2:1)+'"/>'
     +(vol&&b.inc?'<rect class="tvi" x="'+(cx-cw/2)+'" y="'+vy(b.inc)+'" width="'+(cw/2-.3)+'" height="'+(H-pb-vy(b.inc))+'" rx="1"/>':'')
     +(vol&&b.exp?'<rect class="tve" x="'+(cx+.3)+'" y="'+vy(b.exp)+'" width="'+(cw/2-.3)+'" height="'+(H-pb-vy(b.exp))+'" rx="1"/>':'')
     +'</g>'}
  s+='</g>';
  for(let i=a;i<=z;i++){const b=bk[i],cx=xc(i);if(cx<pl+8||cx>W-pr-8)continue;if(i%ev!==0)continue;
    const lbl=st.wd?b.name.slice(0,3):st.fecha&&D.tf==='MES'?String(+b.s.split('-')[2]):b.mon?mTiny(b.s):dTiny(b.s);
    s+='<text x="'+cx+'" y="'+(H-6)+'" text-anchor="middle">'+lbl+'</text>'}
  let li=n-1;while(li>0&&bk[li].fut)li--;const L=bk[li],ly=Math.max(pt,Math.min(pt+ph,y(L.c)));
  s+='<line class="tl" x1="'+pl+'" x2="'+(W-pr)+'" y1="'+ly+'" y2="'+ly+'" stroke="var(--tcacc,var(--acc,#6c4dff))" stroke-dasharray="3 3" stroke-opacity=".7"/><rect x="'+(W-pr+1)+'" y="'+(ly-8)+'" width="'+(pr-1)+'" height="16" rx="5" fill="var(--tcacc,var(--acc,#6c4dff))"/><text x="'+(W-pr+1+(pr-1)/2)+'" y="'+(ly+3.5)+'" text-anchor="middle" class="tagt">'+kfmt(L.c)+'</text>'
   +'<g class="tcz0"><rect x="'+(W-pr+1)+'" y="'+(zy-8)+'" width="'+(pr-1)+'" height="16" rx="5"/><text x="'+(W-pr+1+(pr-1)/2)+'" y="'+(zy+3.5)+'" text-anchor="middle">'+(zin?'0':(y(0)<pt?'0 ↑':'0 ↓'))+'</text></g>'
   +'<line class="tcx" x1="0" x2="0" y1="'+pt+'" y2="'+(H-pb)+'" style="opacity:0"/>';
  return s;
}
function tcRead(id,i){
  const st=TC[id];let ix=i==null||i<0?st.bk.length-1:i;if(i==null||i<0)while(ix>0&&st.bk[ix].fut)ix--;const b=st.bk[ix];if(!b)return '';
  const when=st.wd?b.name:b.fut?dShort(b.s):b.mon?(MESES_C[+b.s.split('-')[1]-1]+' '+b.s.split('-')[0]):b.s===b.e?dShort(b.s):dTiny(b.s)+' – '+dTiny(b.e),net=b.inc-b.exp,col=b.n===0?'':net>=0?'pos':'neg';
  return '<div class="tcr-h"><b>'+esc(when)+'</b><span class="tcr-r"><span class="tcr-n '+col+'">'+(b.n?(net>=0?'+':'−')+copRaw(Math.abs(net)):'Sin movimientos')+'</span>'+'<button type="button" class="tcr-ver" data-act="tcVer" data-id="'+id+'" data-i="'+ix+'" aria-label="Ver movimientos de '+esc(when)+'">Ver<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg></button></span></div>'
   +'<div class="tcr-g"><span><small>Ingresos</small><b class="pos">'+copRaw(b.inc)+'</b></span><span><small>Egresos</small><b class="neg">'+copRaw(b.exp)+'</b></span><span><small>Movs.</small><b>'+b.n+'</b></span><span><small>Acumulado</small><b>'+copRaw(b.c)+'</b></span></div>';
}
const IC_BIG='<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg>';
const IC_Z={in:'<path d="M12 5v14M5 12h14"/>',out:'<path d="M5 12h14"/>',reset:'<path d="M3 12a9 9 0 1 0 3-6.7M3 4v5h5"/>'};
const zbtn=(id,dir,lab)=>'<button type="button" class="tc-zb" data-act="tcZoom" data-id="'+id+'" data-dir="'+dir+'" aria-label="'+lab+'"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+IC_Z[dir]+'</svg></button>';
function tcLeg(){const v=tcVol();return '<div class="tc-leg"><span><i class="tcu"></i>Sube</span><span><i class="tcd"></i>Baja</span>'+(v?'<span><i class="tv i"></i>Ingresos</span><span><i class="tv e"></i>Egresos</span>':'')+'</div>'}
function tcMonths(){const o=[],n=new Date();for(let i=0;i<30;i++){const d=new Date(n.getFullYear(),n.getMonth()-i,1),v=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0');o.push([v,['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'][d.getMonth()]+' '+d.getFullYear()])}return o}
function tcSub(id){const st=TC[id];if(st.wd||st.tf!=='MES')return '';
  let h='<div class="tc-sub"><button type="button" class="tc-sw'+(st.fecha?' on':'')+'" role="switch" aria-checked="'+!!st.fecha+'" data-act="tcFecha" data-id="'+id+'"><i></i><span>Elegir fecha</span></button>';
  if(st.fecha){const ms=tcMonths(),ix=ms.findIndex(m=>m[0]===st.ym);
    h+='<div class="tc-ym"><button type="button" class="tc-nv" data-act="tcYm" data-id="'+id+'" data-d="1" aria-label="Mes anterior"'+(ix>=ms.length-1?' disabled':'')+'>‹</button>'
     +'<select class="sel" data-tcym="'+id+'" aria-label="Mes">'+ms.map(m=>'<option value="'+m[0]+'"'+(m[0]===st.ym?' selected':'')+'>'+m[1]+'</option>').join('')+'</select>'
     +'<button type="button" class="tc-nv" data-act="tcYm" data-id="'+id+'" data-d="-1" aria-label="Mes siguiente"'+(ix<=0?' disabled':'')+'>›</button></div>'}
  return h+'</div>'}
function tcHtml(id){const st=TC[id];st.bk=tcBuild(st).bk;
  return '<div class="tc'+(st.big?' big':'')+'" data-tc="'+id+'"><div class="tc-bar">'+(st.wd?'<span class="tc-cap">Acumulado de lunes a domingo</span>':'<div class="tc-tf" role="tablist">'+TFS.map(t=>'<button type="button" role="tab" data-act="tcTf" data-id="'+id+'" data-tf="'+t[0]+'" class="'+(t[0]===st.tf?'on':'')+'">'+t[1]+'</button>').join('')+'</div>')
   +(st.big?'<div class="tc-zg">'+zbtn(id,'out','Alejar')+zbtn(id,'in','Acercar')+zbtn(id,'reset','Restablecer vista')+'</div>':'<button type="button" class="tc-big" data-act="tcBig" data-id="'+id+'" aria-label="Ver gráfica ampliada">'+IC_BIG+'<span>Ver</span></button>')+'</div>'
   +'<div class="tc-subw">'+tcSub(id)+'</div>'
   +'<div class="tc-read" aria-live="polite">'+tcRead(id,-1)+'</div><div class="tc-svg">'+tcSvg(id)+'</div>'+(st.big?'<p class="tc-hint"><b>Arrastra</b> para moverte · <b>pellizca</b> o usa la <b>rueda</b> para acercar · doble toque para restablecer</p>':'')+tcLeg()+'</div>'}
function trade(scope,o){
  o=o||{};const id='tc'+(++tcN);const n=new Date();
  TC[id]={scope,tf:o.tf||'30D',label:o.label,sel:-1,wd:!!o.wd,keys:o.keys||null,big:!!o.big,fecha:!!o.fecha&&(o.tf==='MES'),ym:n.getFullYear()+'-'+String(n.getMonth()+1).padStart(2,'0'),v:null};
  return tcHtml(id);
}
function tcRedraw(id,full){const st=TC[id],root=document.querySelector('.tc[data-tc="'+id+'"]');if(!st||!root)return;
  if(full){root.querySelector('.tc-subw').innerHTML=tcSub(id);root.querySelectorAll('.tc-tf button').forEach(b=>b.classList.toggle('on',b.dataset.tf===st.tf));
    const sv=root.querySelector('.tc-svg');sv.innerHTML=tcSvg(id);root.querySelector('.tc-read').innerHTML=tcRead(id,-1)}
  else{const sv=root.querySelector('svg.tcs');if(sv)sv.innerHTML=tcInner(id)}}
const tcTfAct=el=>{const id=el.dataset.id,st=TC[id],root=el.closest('.tc');if(!st||!root)return;st.tf=el.dataset.tf;st.sel=-1;st.v=null;
  const sv=root.querySelector('.tc-svg');sv.classList.add('swap');
  requestAnimationFrame(()=>{tcRedraw(id,true);requestAnimationFrame(()=>sv.classList.remove('swap'))})};
const tcFechaAct=el=>{const id=el.dataset.id,st=TC[id];if(!st)return;st.fecha=!st.fecha;st.v=null;const sv=el.closest('.tc').querySelector('.tc-svg');sv.classList.add('swap');requestAnimationFrame(()=>{tcRedraw(id,true);requestAnimationFrame(()=>sv.classList.remove('swap'))})};
const tcYmAct=el=>{const id=el.dataset.id,st=TC[id];if(!st)return;const ms=tcMonths(),ix=ms.findIndex(m=>m[0]===st.ym),nx=ix+(+el.dataset.d);if(nx<0||nx>=ms.length)return;st.ym=ms[nx][0];st.v=null;tcRedraw(id,true)};
document.addEventListener('change',e=>{const t=e.target;if(t&&t.dataset&&t.dataset.tcym){const st=TC[t.dataset.tcym];if(st){st.ym=t.value;st.v=null;tcRedraw(t.dataset.tcym,true)}}});
function tcZoomBy(id,f,fx){const st=TC[id];if(!st||!st.cur)return;const c=st.cur,n=st.bk.length,v=st.v=st.v||{i0:c.i0,i1:c.i1};
  let i0=c.i0,i1=c.i1;const fi=fx==null?(i0+i1)/2:fx;i0=fi-(fi-i0)*f;i1=fi+(i1-fi)*f;
  const minW=Math.min(3,n),maxW=n*1.6;let w=i1-i0;if(w<minW){const m=(i0+i1)/2;i0=m-minW/2;i1=m+minW/2}else if(w>maxW){const m=(i0+i1)/2;i0=m-maxW/2;i1=m+maxW/2}
  if(i0<-n*.35){i1+=-n*.35-i0;i0=-n*.35}if(i1>n*1.35){i0-=i1-n*1.35;i1=n*1.35}
  v.i0=i0;v.i1=i1;if(v.y0!=null){const fy=v.y0+(v.y1-v.y0)/2,h=(v.y1-v.y0)*f;v.y0=fy-h/2;v.y1=fy+h/2}}
const tcZoomAct=el=>{const id=el.dataset.id,st=TC[id];if(!st)return;if(el.dataset.dir==='reset'){st.v=null;tcRedraw(id,false);return}tcZoomBy(id,el.dataset.dir==='in'?.6:1.65);tcRedraw(id,false)};
let tcBigOpener=null;
function tcBigClose(){const o=document.getElementById('tcbig');if(!o)return;o.classList.remove('on');setTimeout(()=>{o.remove();if(tcBigOpener&&tcBigOpener.isConnected)try{tcBigOpener.focus({preventScroll:true})}catch(e){}},260)}
const tcBigAct=el=>{const st=TC[el.dataset.id];if(!st)return;tcBigOpener=el;
  const nid='tc'+(++tcN);TC[nid]={scope:st.scope,tf:st.tf,label:st.label,sel:-1,wd:st.wd,keys:st.keys,big:true,fecha:st.fecha,ym:st.ym,v:null};
  let o=document.getElementById('tcbig');if(o)o.remove();
  o=document.createElement('div');o.id='tcbig';o.setAttribute('role','dialog');o.setAttribute('aria-modal','true');o.setAttribute('aria-label',(st.label||'Gráfica')+' ampliada');
  o.innerHTML='<div class="tcb-card"><div class="tcb-h"><h3>'+esc(st.label||'Gráfica de balance')+'</h3><button type="button" class="tcb-x" data-act="tcBigX" aria-label="Cerrar">✕</button></div>'+tcHtml(nid)+'</div>';
  o.addEventListener('pointerdown',e=>{if(e.target===o)tcBigClose()});
  o.addEventListener('wheel',e=>{if(!e.target.closest('.tcb-card'))e.preventDefault()},{passive:false});o.addEventListener('touchmove',e=>{if(!e.target.closest('.tcb-card'))e.preventDefault()},{passive:false});
  document.body.appendChild(o);requestAnimationFrame(()=>requestAnimationFrame(()=>o.classList.add('on')));
  const x=o.querySelector('.tcb-x');x&&x.focus({preventScroll:true})};
document.addEventListener('change',e=>{const t=e.target;if(t&&t.matches&&t.matches('select[name=clientId]')&&t.value){const w=t.parentNode.parentNode.querySelector('.newcli-w');if(w){const b=w.querySelector('.newcli');if(b&&!b.hidden){b.hidden=true;b.querySelectorAll('input[name=ncl_name]').forEach(i=>i.value='');const a=w.querySelector('.addc');a.classList.remove('on');a.setAttribute('aria-expanded','false')}}}});
document.addEventListener('input',e=>{const i=e.target;if(i&&i.matches&&i.matches('[data-catq]')){const v=i.value.trim().toLowerCase();i.closest('.catq').querySelectorAll('.catchip').forEach(b=>b.classList.toggle('on',b.dataset.v.toLowerCase()===v))}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.getElementById('tcbig')&&!document.querySelector('.ddmenu,.dpm')){e.stopPropagation();tcBigClose()}},true);
(function(){
  let raf=0,last=null;
  const idxAt=(st,cxp,sv)=>{const r=sv.getBoundingClientRect(),g=st.geo,x=(cxp-r.left)/r.width*g.W,i=Math.floor(g.i0+(x-g.pl)/g.gw);return Math.max(0,Math.min(g.n-1,i))};
  function show(sv,id,i){const st=TC[id],g=st.geo,root=sv.closest('.tc');if(!g)return;
    const cx=g.pl+(i+.5-g.i0)*g.gw,x=sv.querySelector('.tcx');if(x){x.setAttribute('x1',cx);x.setAttribute('x2',cx);x.style.opacity=(cx<g.pl||cx>g.pl+g.pw)?0:1}
    sv.querySelectorAll('.tcg.act').forEach(q=>q.classList.remove('act'));const gg=sv.querySelector('.tcg[data-i="'+i+'"]');if(gg)gg.classList.add('act');
    root.querySelector('.tc-read').innerHTML=tcRead(id,i);root.classList.add('probe')}
  function hide(sv){const root=sv.closest('.tc'),id=root.dataset.tc;const x=sv.querySelector('.tcx');if(x)x.style.opacity=0;sv.querySelectorAll('.tcg.act').forEach(q=>q.classList.remove('act'));root.querySelector('.tc-read').innerHTML=tcRead(id,-1);root.classList.remove('probe');last=null}
  function move(e){const sv=e.target.closest&&e.target.closest('svg.tcs');if(!sv)return;const id=sv.closest('.tc').dataset.tc,st=TC[id];if(!st||!st.geo)return;
    if(st.big&&(e.pointerType!=='mouse'||e.buttons))return;
    const i=idxAt(st,e.clientX,sv);if(last===id+i)return;last=id+i;cancelAnimationFrame(raf);raf=requestAnimationFrame(()=>show(sv,id,i))}
  document.addEventListener('pointermove',move,{passive:true});
  document.addEventListener('pointerdown',e=>{if(e.target.closest&&e.target.closest('svg.tcs.tcz'))return;move(e)},{passive:true});
  const hideT=new WeakMap();
  document.addEventListener('pointerout',e=>{if(e.pointerType!=='mouse')return;const root=e.target.closest&&e.target.closest('.tc');if(!root||root.contains(e.relatedTarget))return;const sv=root.querySelector('svg.tcs');if(!sv||sv.classList.contains('tcz'))return;clearTimeout(hideT.get(root));hideT.set(root,setTimeout(()=>{if(sv.isConnected)hide(sv)},200))},true);
  document.addEventListener('pointerover',e=>{const root=e.target.closest&&e.target.closest('.tc');if(root)clearTimeout(hideT.get(root))},true);
  document.addEventListener('pointerdown',e=>{document.querySelectorAll('.tc.probe').forEach(r=>{if(!r.contains(e.target)){const sv=r.querySelector('svg.tcs');if(sv)hide(sv)}})},true);
  /* ---- gestos de la gráfica ampliada: arrastrar, pellizcar, rueda, doble toque ---- */
  const P=new Map();let G=null,rafZ=0;
  const pt2=(sv,e)=>{const r=sv.getBoundingClientRect(),g=TC[sv.closest('.tc').dataset.tc].geo;return {x:(e.clientX-r.left)/r.width*g.W,y:(e.clientY-r.top)/r.height*(r.height/r.width*g.W),k:r.width/g.W}};
  const redraw=id=>{if(rafZ)return;rafZ=requestAnimationFrame(()=>{rafZ=0;tcRedraw(id,false)})};
  function startG(sv,id){const st=TC[id],c=st.cur;G={sv,id,i0:c.i0,i1:c.i1,y0:c.y0,y1:c.y1,mv:0};const pts=[...P.values()];
    if(pts.length>=2){const a=pts[0],b=pts[1];G.d=Math.hypot(a.x-b.x,a.y-b.y)||1;G.cx=(a.x+b.x)/2;G.cy=(a.y+b.y)/2;G.pinch=1}else{G.cx=pts[0].x;G.cy=pts[0].y;G.pinch=0}}
  document.addEventListener('pointerdown',e=>{const sv=e.target.closest&&e.target.closest('svg.tcs.tcz');if(!sv)return;const id=sv.closest('.tc').dataset.tc,st=TC[id];if(!st||!st.geo)return;
    try{sv.setPointerCapture(e.pointerId)}catch(_){}P.set(e.pointerId,{x:e.clientX,y:e.clientY});G=null;startG(sv,id);G.t=Date.now();G.sx=e.clientX;G.sy=e.clientY;
    if(P.size>=2)G.mv=99;
    /* doble toque / doble clic: restablecer */
    const now=Date.now();if(st._tap&&now-st._tap<320&&P.size===1){st.v=null;tcRedraw(id,false);st._tap=0}else st._tap=now},{passive:true});
  document.addEventListener('pointermove',e=>{if(!G||!P.has(e.pointerId))return;const sv=G.sv,id=G.id,st=TC[id];if(!st||!st.geo||!sv.isConnected)return;
    P.set(e.pointerId,{x:e.clientX,y:e.clientY});const r=sv.getBoundingClientRect(),g=st.geo,sc=r.width/g.W,pts=[...P.values()];
    const v=st.v=st.v||{i0:G.i0,i1:G.i1};
    if(pts.length>=2){const a=pts[0],b=pts[1],d=Math.hypot(a.x-b.x,a.y-b.y)||1,f=G.d/d,mx=((a.x+b.x)/2-r.left)/sc,fi=G.i0+(mx-g.pl)/(g.pw/(G.i1-G.i0));
      st.cur={i0:G.i0,i1:G.i1,y0:G.y0,y1:G.y1};G.mv=99;
      let i0=fi-(fi-G.i0)*f,i1=fi+(G.i1-fi)*f;const n=st.bk.length,minW=Math.min(3,n),maxW=n*1.6;let w=i1-i0;if(w<minW){const m=(i0+i1)/2;i0=m-minW/2;i1=m+minW/2}else if(w>maxW){const m=(i0+i1)/2;i0=m-maxW/2;i1=m+maxW/2}
      const dx=((a.x+b.x)/2-G.cx)/sc/(g.pw/(i1-i0));i0-=dx;i1-=dx;v.i0=i0;v.i1=i1;
      if(v.y0!=null||G.yc){const fy=G.y0+(G.y1-G.y0)/2,h=(G.y1-G.y0)*f;v.y0=fy-h/2;v.y1=fy+h/2}redraw(id);return}
    const dxp=(e.clientX-G.sx),dyp=(e.clientY-G.sy);if(Math.hypot(dxp,dyp)>6)G.mv=Math.max(G.mv,1);if(G.mv===0)return;
    const gw=g.pw/(G.i1-G.i0),di=-dxp/sc/gw;let i0=G.i0+di,i1=G.i1+di;const n=st.bk.length;
    if(i0<-n*.35){i1+=-n*.35-i0;i0=-n*.35}if(i1>n*1.35){i0-=i1-n*1.35;i1=n*1.35}v.i0=i0;v.i1=i1;
    if(Math.abs(dyp)>10||v.y0!=null){const dv=dyp/sc/g.ph*(G.y1-G.y0);v.y0=G.y0+dv;v.y1=G.y1+dv;G.yc=1}
    redraw(id)},{passive:true});
  const endP=e=>{if(!P.has(e.pointerId))return;const was=G,sv=was&&was.sv;P.delete(e.pointerId);
    if(was&&was.mv===0&&P.size===0&&sv&&sv.isConnected){const id=was.id,st=TC[id];if(st&&st.geo){const i=idxAt(st,e.clientX,sv);last=null;show(sv,id,i)}}
    if(P.size>=1&&sv&&sv.isConnected){const id=was.id;startG(sv,id);G.mv=99;G.sx=[...P.values()][0].x;G.sy=[...P.values()][0].y}else G=null};
  document.addEventListener('pointerup',endP,{passive:true});document.addEventListener('pointercancel',endP,{passive:true});
  document.addEventListener('wheel',e=>{const sv=e.target.closest&&e.target.closest('svg.tcs.tcz');if(!sv)return;const id=sv.closest('.tc').dataset.tc,st=TC[id];if(!st||!st.geo)return;e.preventDefault();
    const r=sv.getBoundingClientRect(),g=st.geo,sc=r.width/g.W,mx=(e.clientX-r.left)/sc,fi=g.i0+(mx-g.pl)/g.gw;
    if(e.shiftKey||Math.abs(e.deltaX)>Math.abs(e.deltaY)){const v=st.v=st.v||{i0:st.cur.i0,i1:st.cur.i1};const di=(e.deltaX||e.deltaY)/sc/g.gw*.6;v.i0=g.i0+di;v.i1=g.i1+di;redraw(id);return}
    tcZoomBy(id,Math.exp(e.deltaY*.0016),fi);redraw(id)},{passive:false});
})();
function barChart(ms,scope){if(typeof scope!=='undefined'||true)return trade(scope||'negocio',{label:'Ingresos y egresos'});return candles(ms,m=>drillA('movimientos',{txMonth:m.key,txType:'todos'})+tipA(mlong(m.key)+'\nIngresos '+copRaw(m.inc)+'\nEgresos '+copRaw(m.exp)+'\nBalance '+copRaw(m.inc-m.exp),'Toca otra vez para ver los movimientos'))}
function smooth(p){let d='M'+p[0][0]+' '+p[0][1];for(let i=0;i<p.length-1;i++){const a=p[i-1]||p[i],b=p[i],c=p[i+1],e=p[i+2]||c;d+=' C'+(b[0]+(c[0]-a[0])/6)+' '+(b[1]+(c[1]-a[1])/6)+','+(c[0]-(e[0]-b[0])/6)+' '+(c[1]-(e[1]-b[1])/6)+','+c[0]+' '+c[1]}return d}
function lineChart(ms){
  const W=720,H=250,pl=44,pr=14,pt=14,pb=26;
  const mx=niceMax(Math.max(1,...ms.map(m=>Math.max(m.inc,m.exp)))),n=ms.length,step=n>1?(W-pl-pr)/(n-1):0;
  const X=i=>n>1?pl+step*i:(W+pl-pr)/2,Y=v=>pt+(H-pt-pb)*(1-v/mx);
  const pi=ms.map((m,i)=>[X(i),Y(m.inc)]),pe=ms.map((m,i)=>[X(i),Y(m.exp)]);
  let s='<svg class="chart" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Ingresos y egresos en el periodo"><defs><linearGradient id="ga" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--c1)" stop-opacity=".30"/><stop offset=".6" stop-color="var(--c1)" stop-opacity=".07"/><stop offset="1" stop-color="var(--c1)" stop-opacity="0"/></linearGradient><linearGradient id="gle" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="var(--g-ex2)"/><stop offset="1" stop-color="var(--g-ex1)"/></linearGradient><linearGradient id="gli" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="var(--g-in2)"/><stop offset="1" stop-color="var(--g-in1)"/></linearGradient></defs>';
  for(let i=0;i<=4;i++){const v=mx/4*i,yy=Y(v);s+='<line class="gridl" x1="'+pl+'" x2="'+(W-pr)+'" y1="'+yy+'" y2="'+yy+'"/><text class="mv" x="'+(pl-8)+'" y="'+(yy+3)+'" text-anchor="end">'+kfmt(v)+'</text>'}
  if(n>1){const di=smooth(pi);
    s+='<path class="areafade" d="'+di+' L'+X(n-1)+' '+(H-pb)+' L'+X(0)+' '+(H-pb)+'Z" fill="url(#ga)"/>';
    s+='<path class="draw" pathLength="1" d="'+smooth(pe)+'" fill="none" stroke="url(#gle)" stroke-width="2.5" stroke-linecap="round"/>';
    s+='<path class="draw" pathLength="1" d="'+di+'" fill="none" stroke="url(#gli)" stroke-width="3" stroke-linecap="round"/>'}
  const every=n>8?2:1,hw=Math.max(step,30);
  ms.forEach((m,i)=>{
    if(i%every===0||i===n-1)s+='<text x="'+X(i)+'" y="'+(H-6)+'" text-anchor="middle">'+mlabel(m.key)+'</text>';
    s+='<g class="bar-g" tabindex="0" role="button" aria-label="'+esc(mlong(m.key))+': ver movimientos"'+drillA('movimientos',{txMonth:m.key,txType:'todos'})+tipA(mlong(m.key)+'\nIngresos '+copRaw(m.inc)+'\nEgresos '+copRaw(m.exp)+'\nUtilidad '+copRaw(m.inc-m.exp),'Toca otra vez para ver los movimientos')+'>'
      +'<rect class="hit" x="'+(X(i)-hw/2)+'" y="'+pt+'" width="'+hw+'" height="'+(H-pt-pb)+'"/>'
      +'<line class="gl" x1="'+X(i)+'" x2="'+X(i)+'" y1="'+pt+'" y2="'+(H-pb)+'"/>'
      +'<circle class="gd" cx="'+X(i)+'" cy="'+pi[i][1]+'" r="5" fill="var(--c1)" stroke="var(--bg)" stroke-width="2"/><circle class="gd" cx="'+X(i)+'" cy="'+pe[i][1]+'" r="4.5" fill="var(--c5)" stroke="var(--bg)" stroke-width="2"/></g>';
  });
  const L=n-1;
  s+='<circle cx="'+pi[L][0]+'" cy="'+pi[L][1]+'" r="5" fill="var(--c1)" stroke="var(--bg)" stroke-width="2" pointer-events="none"/><circle cx="'+pe[L][0]+'" cy="'+pe[L][1]+'" r="4.5" fill="var(--c5)" stroke="var(--bg)" stroke-width="2" pointer-events="none"/>';
  return s+'</svg>';
}
function donut(items,total,fFor){
  const R=54,C=2*Math.PI*R;let off=0;
  let s='<div class="dwrap"><svg viewBox="0 0 140 140" width="150" height="150" role="img" aria-label="Distribución de egresos"><defs>'+[0,1,2,3,4,5].map(k=>'<linearGradient id="gd'+k+'" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="var(--d'+k+'a)"/><stop offset="1" stop-color="var(--d'+k+'b)"/></linearGradient>').join('')+'</defs><circle cx="70" cy="70" r="'+R+'" fill="none" stroke="var(--field)" stroke-width="16"/>';
  items.forEach((it,i)=>{const len=Math.max(total?it.v/total*C-3:0,0);
    s+='<circle class="seg seg-c" style="--i:'+i+'" cx="70" cy="70" r="'+R+'" fill="none" stroke="url(#gd'+(i%6)+')" stroke-width="16" stroke-linecap="round" stroke-dasharray="'+len+' '+(C-len)+'" stroke-dashoffset="'+(-off)+'" transform="rotate(-90 70 70)" tabindex="0" role="button" aria-label="'+esc(it.k)+'" data-k="'+esc(it.k)+'" data-v="'+it.v+'" data-p="'+Math.round(total?it.v/total*100:0)+'"'+(fFor?drillA('movimientos',fFor(it)):'')+tipA(it.k+'\n'+copRaw(it.v)+' · '+Math.round(it.v/total*100)+'%','Toca otra vez para ver los movimientos')+'/>';
    off+=total?it.v/total*C:0});
  return s+'</svg><div class="dtxt"><div><b class="num mv">'+kfmt(total)+'</b><small>total</small></div></div></div>';
}

function txRow(x,mode){
  const inn=x.type==='ingreso',c=cname(x.clientId),full=mode==='full';
  const act=full?'<div class="c-act">'+(inn&&x.status==='Pendiente'?'<button class="iconbtn sm" data-act="markPaid" data-id="'+x.id+'" aria-label="Marcar como cobrado" data-tip="Marcar como cobrado">'+ico('tick')+'</button>':'')+'<button class="iconbtn sm exp" data-act="expRow" data-k="n" data-id="'+x.id+'" aria-label="Exportar comprobante" data-tip="Exportar comprobante (PDF)">'+ico('download')+'</button><span class="mut">'+ico('chevR')+'</span></div>':'';
  const lead=x.entity?logoHtml(x.entity,38):'<div class="tico '+(inn?'in':'out')+'">'+ico(inn?'in':'out')+'</div>';
  const sub=esc(c||'Sin cliente')+(x.method==='Crédito'?' · Crédito'+(x.installments?' · '+x.installments+' cuotas':''):x.entity?' · '+esc(entName(x.entity)):'')+(x.code?' · <span class="tcode">'+esc(x.code)+'</span>':'');
  return '<div class="tr '+(full?'tx':'rc')+'" data-act="editTx" data-id="'+x.id+'" tabindex="0"><div class="who">'+lead+'<div><b>'+esc(x.concept||x.category)+'</b><small>'+sub+' '+clipHtml('tx:'+x.id)+'</small></div></div>'
   +'<div class="cell c-cat mut">'+esc(x.category)+'</div><div class="cell amt '+(inn?'in':'')+'">'+(inn?'+':'-')+cop(x.amount)+'</div><div class="cell c-st">'+statusPill(x.status)+'</div><div class="cell c-date mut">'+fdate(x.date)+'</div>'
   +'<div class="c-sub"><span>'+esc(x.category)+'</span><span>·</span><span>'+fdate(x.date)+'</span>'+(x.status==='Pendiente'?statusPill(x.status):'')+'</div>'+act+'</div>';
}

/* ===== fotos de perfil, perfil y háptica ===== */
const nextCode=()=>{let m=0;S.clients.forEach(c=>{const x=/(\d+)\s*$/.exec(c.code||'');if(x)m=Math.max(m,+x[1])});return 'CL-'+String(Math.max(m,S.clients.length)+1).padStart(3,'0')};
function photoPicker(photo,label){
  photo=okPhoto(photo);
  return '<div class="phpick"><span class="phprev" data-ini="'+esc(initials(label||'')||'?')+'">'+(photo?'<img src="'+photo+'" alt="">':esc(initials(label||'')||'?'))+'</span>'
   +'<div class="phbtns"><label class="btn sm ghost" style="cursor:pointer">'+ico('upload')+'Subir foto<input type="file" accept="image/*" class="vh phfile"></label><button type="button" class="btn sm ghost" data-act="photoClear">Quitar</button></div>'
   +'<input type="hidden" name="photo" value="'+esc(photo)+'"></div>';
}
async function prepAvatar(f,px){
  try{const bmp=await createImageBitmap(f),s=Math.min(bmp.width,bmp.height),c=document.createElement('canvas');c.width=c.height=px;
    const g=c.getContext('2d');g.fillStyle='#222';g.fillRect(0,0,px,px);g.drawImage(bmp,(bmp.width-s)/2,(bmp.height-s)/2,s,s,0,0,px,px);
    const u=c.toDataURL('image/jpeg',.8);return okPhoto(u)}catch(e){return ''}
}
const PFK='euko-profile';
let PF={name:'',code:'',photo:''};
try{const p=JSON.parse(localStorage.getItem(PFK)||'null');if(p){PF.name=String(p.name||'').slice(0,40);PF.code=String(p.code||'').slice(0,24);PF.photo=okPhoto(p.photo)}}catch(e){}
function pfBase(){const b=$('#profilebtn');if(!b)return 'Usuario';if(!b.dataset.base)b.dataset.base=(b.querySelector('.pf-nm')||{}).textContent||'Usuario';return b.dataset.base}
function applyProfile(){
  const btn=$('#profilebtn'),menu=document.querySelector('.pf-menu');if(!btn||!menu)return false;
  const base=pfBase(),name=PF.name||base;
  document.querySelectorAll('#profilebtn .pf-av,.pf-menu .pf-av').forEach(a=>{
    if(PF.photo){a.style.background='url('+PF.photo+') center/cover no-repeat';a.textContent=''}else{a.style.background='';a.textContent=initials(name).charAt(0)||'U'}});
  const nm=btn.querySelector('.pf-nm');if(nm)nm.textContent=name;
  btn.setAttribute('aria-label','Mi perfil: '+name);
  const who=menu.querySelector('.pf-who');
  if(who){const b=who.querySelector('b');if(b)b.textContent=name;let c=who.querySelector('.pf-code');
    if(PF.code){if(!c){c=document.createElement('span');c.className='pf-code';who.appendChild(c)}c.textContent='Código '+PF.code}else if(c)c.remove()}
  if(!menu.querySelector('#pfedit')){
    const it=document.createElement('button');it.type='button';it.id='pfedit';it.className='pf-item';it.setAttribute('role','menuitem');
    it.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16v4Z"/></svg><span>Editar perfil</span>';
    const out=menu.querySelector('.pf-item');menu.insertBefore(it,out);
    it.addEventListener('click',()=>{menu.classList.remove('open');btn.setAttribute('aria-expanded','false');openOverlay(profileForm(),true)})}
  return true;
}
function profileForm(){
  const base=pfBase();
  return '<div class="mh"><h2>Mi perfil</h2>'+xbtn+'</div><form data-form="profile" autocomplete="off">'+photoPicker(PF.photo,PF.name||base)
   +'<div class="fg" style="margin-top:14px"><label class="fl full">Nombre interno<input name="name" maxlength="40" value="'+esc(PF.name)+'" placeholder="'+esc(base)+'"></label>'
   +'<label class="fl full">Código interno<input name="code" maxlength="24" value="'+esc(PF.code)+'" placeholder="EUKO-001"></label></div>'
   +'<p class="hint" style="margin-top:10px">Se guardan en este navegador. El usuario con el que inicias sesión no cambia.</p>'
   +'<div class="mf"><span></span><button class="btn pri" type="submit">Guardar</button></div></form>';
}
{let n=0;const t=()=>{if(!applyProfile()&&n++<30)setTimeout(t,150)};t();document.addEventListener('DOMContentLoaded',()=>setTimeout(applyProfile,0))}

/* respuesta háptica: suave y breve (vibración en Android; en iPhone se usa el toque del sistema cuando está disponible) */
let HAP=true;try{HAP=localStorage.getItem('euko-haptic')!=='0'}catch(e){}
const IOS=/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
let iosEl=null,lastHap=0;
function iosTick(){try{if(!iosEl){const l=document.createElement('label');l.setAttribute('aria-hidden','true');l.style.cssText='position:fixed;left:-99px;top:-99px;opacity:0;pointer-events:none';const i=document.createElement('input');i.type='checkbox';i.setAttribute('switch','');l.appendChild(i);document.body.appendChild(l);iosEl=l}iosEl.click()}catch(e){}}
const HP={tick:4,tap:7,nav:11,soft:6,success:[8,50,12],warn:[14,60,14]};
function haptic(k){
  if(!HAP||reduced())return;const now=performance.now();if(now-lastHap<(k==='tick'?25:45))return;lastHap=now;
  try{if(navigator.vibrate)navigator.vibrate(HP[k||'tap']);else if(IOS)iosTick()}catch(e){}
}

/* ===== vistas ===== */
const V={};
V.resumen=function(){
  const d=D(),keys=monthKeys(6),ms=totals(keys),cur=ms[5],prev=ms[4],ck=keys[5];
  const active=d.clients.filter(c=>c.status==='Activo'),pend=pending(),pendSum=pend.reduce((a,b)=>a+b.amount,0);
  const util=cur.inc-cur.exp,putil=prev.inc-prev.exp;
  const prevActive=d.clients.filter(c=>c.status!=='Inactivo'&&c.joined<=addMonths(today(),-1)).length;
  const plans=groupBy(active.map(c=>({k:c.plan||'Sin plan',amount:1})),x=>x.k).slice(0,3);
  const meta_=S.settings.goal||0,pct=meta_?Math.min(100,Math.round(cur.inc/meta_*100)):0;
  const due=d.clients.map(c=>({c,i:dueInfo(c)})).filter(x=>x.i&&x.i.d<=10).sort((a,b)=>a.i.d-b.i.d).slice(0,4);
  const recent=d.transactions.slice().sort((a,b)=>b.date.localeCompare(a.date)||b.id.localeCompare(a.id)).slice(0,6);
  const hr=new Date().getHours(),sal=hr<12?'Buenos días':hr<19?'Buenas tardes':'Buenas noches';
  return head(sal+', EUKO','Resumen de '+mlong(ck)+'. Toca cualquier dato para ver su detalle.','<button class="btn ghost" data-act="addTx" data-type="egreso">'+ico('out')+'Egreso</button><button class="btn pri" data-act="addTx" data-type="ingreso">'+ico('plus')+'Ingreso</button>')
  +demoBanner()
  +'<div class="grid">'
  +'<article class="card sg s4 rev" style="--d:1"><div class="lbl up">Utilidad del mes</div><div class="big">'+count(util)+'</div><div class="flex">'+delta(util,putil)+'<span class="sub">vs. mes anterior</span></div>'
    +'<div class="minis">'+(plans.length?plans.map(p=>'<button class="mini tap" data-act="drill" data-v="clientes" data-f="'+esc(JSON.stringify({clientStatus:'Activo',clientPlan:p.k}))+'"><b class="num">'+p.v+'</b><span>'+esc(p.k)+'</span></button>').join(''):'<div class="mini" style="grid-column:1/-1"><span>Sin clientes activos todavía</span></div>')+'</div>'
    +'<div class="btnrow"><button class="btn dark" data-act="addClient">'+ico('users')+'Nuevo cliente</button><button class="btn ghost" data-act="nav" data-v="reportes">'+ico('chart')+'Reportes</button></div></article>'
  +'<div class="kpis">'
    +'<div class="kpi sg hero tap rev" style="--d:2"'+tapA('clientes',{clientStatus:'Activo'},'Ver clientes activos')+'><div class="top2"><span class="lbl">Clientes activos</span><span class="ico">'+ico('users')+'</span></div><div class="mid">'+count(active.length,'n')+'</div><div class="flex">'+delta(d.clients.filter(c=>c.status!=='Inactivo').length,prevActive)+'</div></div>'
    +'<div class="kpi sg tap rev" style="--d:3"'+tapA('movimientos',{txType:'ingreso',txMonth:ck},'Ver ingresos del mes')+'><div class="top2"><span class="lbl">Ingresos</span><span class="ico">'+ico('in')+'</span></div><div class="mid">'+count(cur.inc)+'</div>'+delta(cur.inc,prev.inc)+'</div>'
    +'<div class="kpi sg tap rev" style="--d:4"'+tapA('movimientos',{txType:'egreso',txMonth:ck},'Ver egresos del mes')+'><div class="top2"><span class="lbl">Egresos</span><span class="ico">'+ico('out')+'</span></div><div class="mid">'+count(cur.exp)+'</div>'+delta(cur.exp,prev.exp,true)+'</div>'
    +'<div class="kpi sg tap rev" style="--d:5"'+tapA('movimientos',{txType:'ingreso',txStatus:'Pendiente'},'Ver pagos pendientes')+'><div class="top2"><span class="lbl">Por cobrar</span><span class="ico">'+ico('clock')+'</span></div><div class="mid">'+count(pendSum)+'</div><span class="sub">'+pend.length+(pend.length===1?' pago pendiente':' pagos pendientes')+'</span></div>'
  +'</div>'
  +'<article class="card sg s4 rev" style="--d:3"><div class="flex sb wrap"><h2 class="ct">Ingresos vs egresos</h2><div class="legend"><span><i style="background:var(--c1)"></i>Ingresos</span><span><i style="background:var(--c5)"></i>Egresos</span></div></div><p class="sub" style="margin:2px 0 8px">Toca o desliza para ver cada día</p>'+barChart(ms)+'</article>'
  +'<div class="s4 stack">'
    +'<article class="card sg rev" style="--d:4"><div class="flex sb"><div class="lbl">'+ico('target')+'Meta de ingresos del mes</div><button class="btn sm ghost" data-act="editGoal">Editar</button></div><div class="bar"><i style="--w:'+pct+'%"></i></div><div class="flex sb"><b class="num">'+cop(cur.inc)+'</b><span class="sub num">de '+cop(meta_)+' · '+pct+'%</span></div></article>'
    +'<article class="card sg rev" style="--d:5"><div class="lbl up" style="margin-bottom:6px">Próximos cobros</div>'
      +(due.length?'<div class="ul">'+due.map(x=>'<div class="li" data-act="openClient" data-id="'+x.c.id+'" tabindex="0">'+avHtml(x.c)+'<div class="grow"><b>'+esc(x.c.name)+'</b><small>'+cop(x.c.fee)+' · '+esc(x.c.plan)+'</small></div><span class="pill '+x.i.cls+'">'+x.i.txt+'</span><button class="iconbtn sm" data-act="payClient" data-id="'+x.c.id+'" aria-label="Registrar pago de '+esc(x.c.name)+'" data-tip="Registrar pago">'+ico('tick')+'</button></div>').join('')+'</div>':'<div class="empty" style="padding:18px 0"><b>Todo al día</b>No hay cobros en los próximos 10 días.</div>')
    +'</article></div>'
  +'<article class="card sg s8 rev" style="--d:6"><div class="flex sb" style="margin-bottom:8px"><h2 class="ct">Actividad reciente</h2><button class="btn sm ghost" data-act="drill" data-v="movimientos" data-f="{}">Ver todo</button></div>'
    +'<div class="tbl"><div class="tr th rc"><div>Concepto</div><div class="c-cat">Categoría</div><div>Monto</div><div class="c-st">Estado</div><div class="c-date">Fecha</div></div>'
    +(recent.length?recent.map(x=>txRow(x,'rc')).join(''):'<div class="empty"><b>Aún no hay movimientos</b>Registra tu primer ingreso o egreso para verlo aquí.<br><button class="btn pri" data-act="addTx" data-type="ingreso">'+ico('plus')+'Registrar ingreso</button></div>')+'</div></article>'
  +'</div>';
};

/* clientes */
const planList=()=>[...new Set(D().clients.map(c=>c.plan).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'es'));
function filtClients(){
  const q=ui.clientQ.trim().toLowerCase();
  let list=D().clients.filter(c=>(ui.clientStatus==='todos'||c.status===ui.clientStatus)&&(ui.clientPlan==='todos'||c.plan===ui.clientPlan)&&(!q||(c.name+' '+(c.phone||'')+' '+(c.email||'')+' '+(c.plan||'')+' '+(c.alias||'')+' '+(c.code||'')).toLowerCase().includes(q)));
  const s=ui.clientSort;
  list=list.slice().sort((a,b)=>s==='fee'?(b.fee||0)-(a.fee||0):s==='due'?(a.nextPay||'9999').localeCompare(b.nextPay||'9999'):s==='new'?b.joined.localeCompare(a.joined):a.name.localeCompare(b.name,'es'));
  return list;
}
function fbarHtml(items){return items.length?items.map(i=>'<span class="fchip">'+esc(i[1])+'<button data-act="clearF" data-k="'+i[0]+'" aria-label="Quitar filtro">'+ico('x')+'</button></span>').join('')+'<button class="fchip clear" data-act="clearAll">Limpiar todo</button>':''}
function clientFbar(){const a=[];if(ui.clientQ.trim())a.push(['clientQ','Búsqueda: '+ui.clientQ.trim()]);if(ui.clientPlan!=='todos')a.push(['clientPlan','Plan: '+ui.clientPlan]);return fbarHtml(a)}
function clientList(){
  const all=filtClients(),list=all.slice(0,ui.lim.c),d=D();
  return '<div class="tbl"><div class="tr th cl"><div>Cliente</div><div class="c-plan">Plan</div><div class="c-fee">Cuota</div><div class="c-st">Estado</div><div class="c-next">Próximo pago</div><div class="c-act"></div></div>'
  +(list.length?list.map(c=>{const i=dueInfo(c);return '<div class="tr cl" data-act="openClient" data-id="'+c.id+'" tabindex="0"><div class="who">'+avHtml(c)+'<div><b>'+esc(c.name)+'</b><small>'+(c.code?'<span class="ccode">'+esc(c.code)+'</span> · ':'')+esc(c.alias||c.phone||c.email||'Sin contacto')+' '+clipHtml('client:'+c.id)+'</small></div></div>'
    +'<div class="cell c-plan"><span class="ent-mini">'+(c.payEntity?logoHtml(c.payEntity,24):'')+'<span class="tag">'+esc(c.plan||'—')+'</span></span></div><div class="cell c-fee amt">'+cop(c.fee||0)+'</div><div class="c-st">'+statusPill(c.status)+'</div>'
    +'<div class="cell c-next">'+(i?'<span class="pill '+i.cls+'">'+i.txt+'</span>':'<span class="mut">—</span>')+'</div>'
    +'<div class="c-sub"><span class="tag">'+esc(c.plan||'Sin plan')+'</span><span class="amt">'+cop(c.fee||0)+'</span>'+(i?'<span class="pill '+i.cls+'">'+i.txt+'</span>':'')+'</div>'
    +'<div class="c-act mut c-chev">'+ico('chevR')+'</div></div>'}).join(''):'<div class="empty"><b>'+(d.clients.length?'Sin resultados':'Aún no tienes clientes')+'</b>'+(d.clients.length?'Prueba con otro nombre o cambia los filtros.':'Agrega tu primer cliente para empezar a llevar su historial.')+'<br>'+(d.clients.length?'<button class="btn ghost" data-act="clearAll">Limpiar filtros</button>':'<button class="btn pri" data-act="addClient">'+ico('plus')+'Nuevo cliente</button>')+'</div>')
  +'</div>'+(all.length>list.length?'<div class="more"><button class="btn ghost" data-act="more" data-k="c">Ver más ('+(all.length-list.length)+')</button></div>':'');
}
V.clientes=function(){
  const d=D();
  const act=d.clients.filter(c=>c.status==='Activo'),mrr=act.reduce((a,b)=>a+(+b.fee||0),0);
  const cnt=s=>d.clients.filter(c=>c.status===s).length;
  const plans=planList();
  const kp=[['Total',d.clients.length,'users',{clientStatus:'todos'},'n'],['Activos',cnt('Activo'),'check',{clientStatus:'Activo'},'n'],['Pendientes',cnt('Pendiente'),'clock',{clientStatus:'Pendiente'},'n'],['Ingreso recurrente',mrr,'wallet',null,'cop']];
  return head('Clientes',d.clients.length+(d.clients.length===1?' cliente registrado':' clientes registrados')+' · cuotas recurrentes de '+cop(mrr)+' al mes','<button class="btn ghost" data-act="export" data-k="clients">'+ico('download')+'Exportar</button><button class="btn pri" data-act="addClient">'+ico('plus')+'Nuevo cliente</button>')
  +demoBanner()
  +(window.EUKOX&&EUKOX.cobroStrip?EUKOX.cobroStrip():'')
  +'<div class="grid" style="margin-bottom:14px">'
    +kp.map((k,i)=>'<div class="card sg s3 tap rev" style="--d:'+(i+1)+';padding:16px"'+(k[3]?tapA('clientes',Object.assign({clientPlan:'todos',clientQ:''},k[3]),'Filtrar: '+k[0]):tapA('reportes',{},'Ver reportes'))+'><div class="flex sb"><span class="lbl">'+k[0]+'</span><span style="color:var(--fg2)">'+ico(k[2])+'</span></div><div class="mid">'+count(k[1],k[4])+'</div></div>').join('')
  +'</div>'
  +'<article class="card sg rev" style="--d:5"><div class="tools"><label class="field" aria-label="Buscar cliente">'+ico('search')+'<input id="clientQ" data-bind="clientQ" type="search" value="'+esc(ui.clientQ)+'" placeholder="Buscar por nombre, teléfono o plan" autocomplete="off"></label>'
    +'<div class="chips">'+['todos','Activo','Pendiente','Inactivo'].map(s=>'<button class="chip'+(ui.clientStatus===s?' on':'')+'" data-act="set" data-k="clientStatus" data-v="'+s+'">'+(s==='todos'?'Todos':s)+'</button>').join('')+'</div>'
    +(plans.length?'<select class="sel" data-bind="clientPlan" aria-label="Filtrar por plan"><option value="todos">Todos los planes</option>'+plans.map(p=>'<option'+(ui.clientPlan===p?' selected':'')+' value="'+esc(p)+'">'+esc(p)+'</option>').join('')+'</select>':'')
    +'<select class="sel" data-bind="clientSort" aria-label="Ordenar"><option value="name"'+(ui.clientSort==='name'?' selected':'')+'>Orden: nombre</option><option value="fee"'+(ui.clientSort==='fee'?' selected':'')+'>Orden: mayor cuota</option><option value="due"'+(ui.clientSort==='due'?' selected':'')+'>Orden: próximo pago</option><option value="new"'+(ui.clientSort==='new'?' selected':'')+'>Orden: más recientes</option></select></div>'
    +'<div class="fbar" id="cfbar">'+clientFbar()+'</div><div id="clist">'+clientList()+'</div></article>';
};

/* movimientos */
function filtTx(){
  const q=ui.txQ.trim().toLowerCase();
  return D().transactions.filter(x=>(ui.txType==='todos'||x.type===ui.txType)&&(ui.txMonth==='todos'||monthKey(x.date)===ui.txMonth)&&(!ui.txFrom||x.date>=ui.txFrom)&&(!ui.txTo||x.date<=ui.txTo)&&(ui.txDow===''||new Date(x.date+'T12:00:00').getDay()===+ui.txDow)&&(ui.txStatus==='todos'||x.status===ui.txStatus)&&(ui.txCat==='todos'||x.category===ui.txCat)&&(ui.txEnt==='todos'||(ui.txEnt==='_none'?!x.entity:x.entity===ui.txEnt))&&(!q||(x.concept+' '+x.category+' '+cname(x.clientId)).toLowerCase().includes(q))).sort((a,b)=>b.date.localeCompare(a.date)||b.id.localeCompare(a.id));
}
const rangeLbl=(f,t)=>f&&t?(f===t?dShort(f):'Del '+dTiny(f)+' al '+dTiny(t)):f?'Desde '+dTiny(f):'Hasta '+dTiny(t);
function txFbar(){const a=[];if(ui.txQ.trim())a.push(['txQ','Búsqueda: '+ui.txQ.trim()]);if(ui.txMonth!=='todos')a.push(['txMonth',mlong(ui.txMonth)]);if(ui.txFrom||ui.txTo)a.push(['txRange',rangeLbl(ui.txFrom,ui.txTo)]);if(ui.txDow!=='')a.push(['txDow','Solo '+['domingos','lunes','martes','miércoles','jueves','viernes','sábados'][+ui.txDow]]);if(ui.txCat!=='todos')a.push(['txCat','Categoría: '+ui.txCat]);if(ui.txStatus!=='todos')a.push(['txStatus','Estado: '+ui.txStatus]);if(ui.txEnt!=='todos')a.push(['txEnt','Cuenta: '+(ui.txEnt==='_none'?'Sin entidad':entName(ui.txEnt))]);return fbarHtml(a)}
function txSum(list){
  const inc=list.filter(x=>x.type==='ingreso'&&x.status!=='Pendiente').reduce((a,b)=>a+b.amount,0),exp=list.filter(x=>x.type==='egreso'&&x.status!=='Pendiente').reduce((a,b)=>a+b.amount,0);
  const ch=(k,l,v,ic,t)=>'<button type="button" class="sumc-c'+(ui.txType===t?' on':'')+(t==='egreso'?' bad':'')+'" '+drillA('movimientos',{txType:ui.txType===t?'todos':t})+' aria-pressed="'+(ui.txType===t)+'"><span class="sumc-i">'+ico(ic)+'</span><span class="sumc-t"><small>'+l+'</small><b class="num">'+cop(v)+'</b></span></button>';
  return '<article class="card sg s12 rev sumc" style="--d:1"><div class="sumc-h"><span class="lbl">Balance</span><b class="mid num">'+cop(inc-exp)+'</b></div><div class="sumc-r n2">'+ch(0,'Ingresos',inc,'in','ingreso')+ch(1,'Egresos',exp,'out','egreso')+'</div></article>'
}
const MESU=['ENE','FEB','MAR','ABR','MAY','JUN','JUL','AGO','SEP','OCT','NOV','DIC'],DIASN=['domingo','lunes','martes','miércoles','jueves','viernes','sábado'];
/* 2.6.2 · cabecera de día: «DIC 29» separa los movimientos de cada fecha */
function dgHead(dt,n,net){
  const t=parse(dt),yr=t.getFullYear()!==new Date().getFullYear()?' · '+t.getFullYear():'',td=today(),rel=dt===td?'Hoy':dt===addDays(td,-1)?'Ayer':DIASN[t.getDay()];
  return '<div class="dgrp" role="presentation"><b>'+MESU[t.getMonth()]+' '+t.getDate()+yr+'</b><span>'+rel+' · '+n+(n===1?' movimiento':' movimientos')+'</span>'+(net?'<em class="num '+(net>0?'in':'out')+'">'+(net>0?'+':'−')+cop(Math.abs(net))+'</em>':'')+'</div>';
}
function dgGroup(rows,dateOf,netOf,rowFn){
  let out='',cur=null,grp=[];
  const flush=()=>{if(cur!==null){let net=0;grp.forEach(r=>{net+=netOf(r)});out+='<section class="dgs">'+dgHead(cur,grp.length,net)+grp.map(rowFn).join('')+'</section>'}};
  rows.forEach(r=>{const d=dateOf(r);if(d!==cur){flush();cur=d;grp=[]}grp.push(r)});flush();return out;
}
function txList(list){
  const rows=list.slice(0,ui.lim.t),d=D();
  return '<div class="tbl"><div class="tr th tx"><div>Concepto</div><div class="c-cat">Categoría</div><div>Monto</div><div class="c-st">Estado</div><div class="c-date">Fecha</div><div class="c-act"></div></div>'
  +(rows.length?dgGroup(rows,x=>x.date,x=>x.status==='Pendiente'?0:(x.type==='ingreso'?x.amount:-x.amount),x=>txRow(x,'full')):'<div class="empty"><b>'+(d.transactions.length?'Sin resultados':'Aún no hay movimientos')+'</b>'+(d.transactions.length?'Cambia los filtros para ver más.':'Registra tu primer ingreso o egreso.')+'<br>'+(d.transactions.length?'<button class="btn ghost" data-act="clearAll">Limpiar filtros</button>':'<button class="btn pri" data-act="addTx" data-type="ingreso">'+ico('plus')+'Registrar ingreso</button>')+'</div>')+'</div>'
  +(list.length>rows.length?'<div class="more"><button class="btn ghost" data-act="more" data-k="t">Ver más ('+(list.length-rows.length)+')</button></div>':'');
}
V.movimientos=function(){
  const d=D(),list=filtTx();
  const months=[...new Set(d.transactions.map(x=>monthKey(x.date)).concat(ui.txMonth!=='todos'?[ui.txMonth]:[]))].sort().reverse();
  const cats=[...new Set(d.transactions.map(x=>x.category))].sort((a,b)=>a.localeCompare(b,'es'));
  return head('Movimientos','Ingresos y egresos registrados, con filtros','<button class="btn ghost" data-act="export" data-k="tx">'+ico('download')+'Exportar</button><button class="btn ghost" data-act="addTx" data-type="egreso">'+ico('out')+'Egreso</button><button class="btn pri" data-act="addTx" data-type="ingreso">'+ico('plus')+'Ingreso</button>')
  +demoBanner()
  +'<div class="grid" style="margin-bottom:14px" id="tsum">'+txSum(list)+'</div>'
  +'<article class="card sg rev" style="--d:4"><div class="tools"><label class="field" aria-label="Buscar movimiento">'+ico('search')+'<input id="txQ" data-bind="txQ" type="search" value="'+esc(ui.txQ)+'" placeholder="Buscar concepto, categoría o cliente" autocomplete="off"></label>'
    +'<div class="chips">'+[['todos','Todos'],['ingreso','Ingresos'],['egreso','Egresos']].map(s=>'<button class="chip'+(ui.txType===s[0]?' on':'')+'" data-act="set" data-k="txType" data-v="'+s[0]+'">'+s[1]+'</button>').join('')+'</div>'
    +'<div class="drng" role="group" aria-label="Rango de fechas"><label><span>Desde</span><input type="date" data-bind="txFrom" value="'+esc(ui.txFrom)+'" max="'+esc(ui.txTo||'')+'"></label><label><span>Hasta</span><input type="date" data-bind="txTo" value="'+esc(ui.txTo)+'" min="'+esc(ui.txFrom||'')+'"></label></div>'
    +'<select class="sel" data-bind="txMonth" aria-label="Filtrar por mes"><option value="todos">Todos los meses</option>'+months.map(m=>'<option value="'+m+'"'+(ui.txMonth===m?' selected':'')+'>'+mlong(m)+'</option>').join('')+'</select>'
    +'<select class="sel" data-bind="txStatus" aria-label="Filtrar por estado"><option value="todos">Todos los estados</option><option'+(ui.txStatus==='Completado'?' selected':'')+'>Completado</option><option'+(ui.txStatus==='Pendiente'?' selected':'')+'>Pendiente</option></select>'
    +(cats.length?'<select class="sel" data-bind="txCat" aria-label="Filtrar por categoría"><option value="todos">Todas las categorías</option>'+cats.map(c=>'<option value="'+esc(c)+'"'+(ui.txCat===c?' selected':'')+'>'+esc(c)+'</option>').join('')+'</select>':'')+'</div>'
    +'<div class="fbar" id="tfbar">'+txFbar()+'</div><div id="tlist">'+txList(list)+'</div></article>';
};

/* reportes */
V.reportes=function(){
  const d=D(),n=ui.period,keys=monthKeys(n),ms=totals(keys);
  const inc=ms.reduce((a,b)=>a+b.inc,0),exp=ms.reduce((a,b)=>a+b.exp,0),ut=inc-exp,mg=inc?Math.round(ut/inc*100):0;
  const inRange=x=>keys.includes(monthKey(x.date))&&x.status!=='Pendiente';
  const cats=groupBy(d.transactions.filter(x=>x.type==='egreso'&&inRange(x)),x=>x.category).slice(0,6);
  const catTotal=cats.reduce((a,b)=>a+b.v,0);
  const byPlan=groupBy(d.transactions.filter(x=>x.type==='ingreso'&&inRange(x)),x=>{const c=d.clients.find(c=>c.id===x.clientId);return c&&c.plan?c.plan:x.category}).slice(0,5);
  const pmax=Math.max(1,...byPlan.map(p=>p.v));
  const topc=groupBy(d.transactions.filter(x=>x.type==='ingreso'&&x.clientId&&inRange(x)),x=>x.clientId).slice(0,5).map(p=>({id:p.k,k:cname(p.k)||'Cliente eliminado',v:p.v}));
  const tmax=Math.max(1,...topc.map(p=>p.v));
  const catF=it=>({txType:'egreso',txCat:it.k,txMonth:'todos'});
  const planOf=k=>d.clients.some(c=>c.plan===k)?tapA('clientes',{clientPlan:k,clientStatus:'todos'},'Ver clientes del plan '+k):tapA('movimientos',{txType:'ingreso',txCat:k},'Ver ingresos de '+k);
  return head('Reportes','Estado de resultados de los últimos '+n+' meses','<div class="chips">'+[3,6,12].map(p=>'<button class="chip'+(ui.period===p?' on':'')+'" data-act="setNum" data-k="period" data-v="'+p+'">'+p+' meses</button>').join('')+'</div><button class="btn ghost" data-act="print">'+ico('print')+'Imprimir</button><button class="btn pri" data-act="export" data-k="report">'+ico('download')+'Exportar CSV</button>')
  +demoBanner()
  +'<div class="grid">'
   +[['Ingresos',inc,'in',null],['Egresos',exp,'out',null],['Utilidad',ut,'trend',null],['Margen',mg,'target','pct']].map((k,i)=>'<div class="card sg s3 rev" style="--d:'+(i+1)+';padding:16px"><div class="flex sb"><span class="lbl">'+k[0]+'</span><span style="color:var(--fg2)">'+ico(k[2])+'</span></div><div class="mid">'+(k[3]?'<span class="num">'+k[1]+'%</span>':count(k[1]))+'</div></div>').join('')
   +'<article class="card sg s8 rev" style="--d:5"><div class="flex sb wrap"><div><h2 class="ct">Ingresos vs egresos</h2><p class="sub">Velas de balance · toca o desliza para ver cada día</p></div><div class="legend"><span><i style="background:var(--c1)"></i>Ingresos</span><span><i style="background:var(--c5)"></i>Egresos</span></div></div><div style="margin-top:10px">'+lineChart(ms)+'</div></article>'
   +'<article class="card sg s4 rev" style="--d:6"><h2 class="ct">Egresos por categoría</h2><div class="donutwrap">'
     +(cats.length?donut(cats,catTotal,catF)+'<div class="lg">'+cats.map((c,i)=>'<button'+drillA('movimientos',catF(c))+'><i style="background:'+COLORS[i%6]+'"></i><span>'+esc(c.k)+'</span><b class="num">'+Math.round(c.v/catTotal*100)+'%</b></button>').join('')+'</div>':'<div class="empty"><b>Sin egresos</b>No hay egresos en este periodo.</div>')+'</div></article>'
   +'<article class="card sg s6 rev" style="--d:7"><h2 class="ct">Ingresos por plan</h2><p class="sub">Toca una barra para ver el detalle</p><div style="margin-top:8px">'+(byPlan.length?byPlan.map((p,i)=>'<button class="hbar" style="--i:'+i+'"'+planOf(p.k).replace(' role="button" tabindex="0"','')+'><span>'+esc(p.k)+'</span><div class="t"><i style="--w:'+Math.round(p.v/pmax*100)+'%;--c:'+COLORS[i%6]+'"></i></div><b class="num mv">'+kfmt(p.v)+'</b></button>').join(''):'<div class="empty"><b>Sin ingresos</b>Registra ingresos para ver este reporte.</div>')+'</div></article>'
   +'<article class="card sg s6 rev" style="--d:8"><h2 class="ct">Clientes que más aportan</h2><p class="sub">Toca un cliente para abrir su ficha</p><div style="margin-top:8px">'+(topc.length?topc.map((p,i)=>'<button class="hbar" style="--i:'+i+'" data-act="openClient" data-id="'+esc(p.id)+'"><span>'+esc(p.k)+'</span><div class="t"><i style="--w:'+Math.round(p.v/tmax*100)+'%;--c:'+COLORS[(i+1)%6]+'"></i></div><b class="num mv">'+kfmt(p.v)+'</b></button>').join(''):'<div class="empty"><b>Sin datos</b>Asocia tus ingresos a un cliente para ver su aporte.</div>')+'</div></article>'
   +'<article class="card sg s12 rev" style="--d:9"><h2 class="ct" style="margin-bottom:4px">Estado de resultados mensual</h2><p class="sub" style="margin-bottom:6px">Toca un mes para ver sus movimientos</p><div class="rscroll"><table class="rtable"><thead><tr><th>Mes</th><th>Ingresos</th><th>Egresos</th><th>Utilidad</th><th>Margen</th></tr></thead><tbody>'
     +ms.slice().reverse().map(m=>{const u=m.inc-m.exp;return '<tr'+drillA('movimientos',{txMonth:m.key,txType:'todos'})+'><td>'+mlong(m.key)+'</td><td class="num">'+cop(m.inc)+'</td><td class="num">'+cop(m.exp)+'</td><td class="num" style="font-weight:700;color:'+(u>=0?'var(--good)':'var(--bad)')+'">'+cop(u)+'</td><td class="num mut">'+(m.inc?Math.round(u/m.inc*100)+'%':'—')+'</td></tr>'}).join('')
   +'</tbody></table></div></article></div>';
};

/* gestión diaria */
/* 2.5.8 · agenda/calendario también en Personal: las tareas llevan scope:'personal' y cada modo ve solo las suyas */
const modeP=()=>document.documentElement.getAttribute('data-mode')==='personal';
const tasksOf=p=>D().tasks.filter(x=>p?x.scope==='personal':x.scope!=='personal');
const ptxList=()=>(S.fin&&S.fin.ptx)||[];
const TIMERX=/^([01]\d|2[0-3]):[0-5]\d$/;
const taskCmp=(a,b)=>(a.done-b.done)||(a.time||'99:99').localeCompare(b.time||'99:99')||String(a.createdAt||'').localeCompare(String(b.createdAt||''));
const taskSub=x=>{const c=x.clientId&&cname(x.clientId),cl=clipHtml('task:'+x.id),nt=x.note?'<em class="tnote">'+esc(x.note.length>38?x.note.slice(0,38)+'…':x.note)+'</em>':'';const bits=[x.time?'<em class="ttime">'+ico('clock')+x.time+'</em>':'',c?esc(c):'',cl,nt].filter(Boolean);return bits.length?'<small>'+bits.join(' · ')+'</small>':''};
const timeFld='<label class="field tmf" aria-label="Hora del recordatorio">'+'<input type="time" name="time" step="60" aria-label="Hora del recordatorio" title="Hora del recordatorio (opcional)"></label>';
V.agenda=function(){
  const P=ui.view==='p-agenda',d=D(),t=today(),day=ui.day,TK=tasksOf(P);
  const dd=parse(day),dow=(dd.getDay()+6)%7,mon=addDays(day,-dow);
  const tasks=TK.filter(x=>x.date===day).sort(taskCmp);
  const dn=tasks.filter(x=>x.done).length,pct=tasks.length?Math.round(dn/tasks.length*100):0;
  const over=TK.filter(x=>x.date<t&&!x.done).sort((a,b)=>b.date.localeCompare(a.date)).slice(0,6);
  const txs=P?[]:d.transactions.filter(x=>x.date===day),ptxs=P?ptxList().filter(x=>x.date===day):[];
  const cobros=P?[]:d.clients.filter(c=>c.nextPay===day&&c.status!=='Inactivo');
  const week=[...Array(7)].map((_,i)=>{const s=addDays(mon,i);return {s,n:TK.filter(x=>x.date===s).length}});
  const label=day===t?'Hoy':day===addDays(t,1)?'Mañana':day===addDays(t,-1)?'Ayer':DIASL[dd.getDay()];
  const R=40,C=2*Math.PI*R;
  return head('Gestión diaria',label+', '+dd.getDate()+' de '+MESL[dd.getMonth()]+' · '+dn+' de '+tasks.length+' tareas completadas','<button class="btn ghost" data-act="setDay" data-v="'+t+'">Ir a hoy</button>')
  +demoBanner()
  +'<div class="weekhead rev" style="--d:1"><button class="iconbtn" data-act="setDay" data-v="'+addDays(day,-7)+'" aria-label="Semana anterior">'+ico('chevL')+'</button>'
    +'<div class="wl">'+MESL[dd.getMonth()]+' '+dd.getFullYear()+'<label class="iconbtn sm datepick" aria-label="Elegir una fecha">'+ico('calendar')+'<input type="date" data-bind="day" value="'+day+'"></label></div>'
    +'<button class="iconbtn" data-act="setDay" data-v="'+addDays(day,7)+'" aria-label="Semana siguiente">'+ico('chevR')+'</button></div>'
  +'<div class="week rev" style="--d:1">'+week.map((w,i)=>'<button class="dayb'+(w.s===day?' on':'')+(w.s===t?' now':'')+'" data-act="setDay" data-v="'+w.s+'" aria-label="'+DIAS[i]+' '+parse(w.s).getDate()+': '+w.n+' tareas"><span>'+DIAS[i]+'</span><b class="num">'+parse(w.s).getDate()+'</b><span class="dots">'+'<i></i>'.repeat(Math.min(3,w.n))+'</span></button>').join('')+'</div>'
  +'<div class="grid">'
   +'<article class="card sg s8 rev" style="--d:2"><div class="flex sb" style="margin-bottom:8px;gap:16px"><div><h2 class="ct">Tareas de '+label.toLowerCase()+'</h2><p class="sub">Seguimientos, llamadas, cobros y entregas del día</p></div>'
     +'<div class="ring"><svg viewBox="0 0 100 100" width="100%" height="100%"><circle cx="50" cy="50" r="'+R+'" fill="none" stroke="var(--field)" stroke-width="10"/><circle class="seg" style="--i:0" cx="50" cy="50" r="'+R+'" fill="none" stroke="var(--mint)" stroke-width="10" stroke-linecap="round" stroke-dasharray="'+(C*pct/100)+' '+C+'" transform="rotate(-90 50 50)"/></svg><b class="num">'+pct+'%</b></div></div>'
     +(tasks.length?tasks.map(x=>'<div class="task'+(x.done?' done':'')+'"><button class="chk" data-act="toggleTask" data-id="'+x.id+'" aria-label="'+(x.done?'Marcar como pendiente':'Marcar como hecha')+'">'+ico('tick')+'</button><div class="tt2" data-act="editTask" data-id="'+x.id+'" role="button" tabindex="0"><span>'+esc(x.text)+'</span>'+taskSub(x)+'</div><button class="iconbtn sm" data-act="delTask" data-id="'+x.id+'" aria-label="Eliminar tarea">'+ico('trash')+'</button></div>').join(''):'<div class="empty"><b>Sin tareas para este día</b>Agrega la primera abajo.</div>')
     +'<form class="addtask" data-form="task"><label class="field" aria-label="Nueva tarea">'+ico('plus')+'<input id="taskText" name="text" placeholder="'+(P?'Nueva nota o tarea del día':'Nueva tarea, por ejemplo: llamar a un cliente')+'" autocomplete="off" required maxlength="200"></label>'
     +timeFld+'<button type="button" class="iconbtn tk-more" data-act="taskMore" aria-label="Agregar nota o archivo" data-tip="Agregar nota o archivo">'+ico('clip')+'</button>'+(P?'':'<select class="sel" name="clientId" aria-label="Cliente relacionado"><option value="">Sin cliente</option>'+d.clients.filter(c=>c.status!=='Inactivo').map(c=>'<option value="'+esc(c.id)+'">'+esc(c.name)+'</option>').join('')+'</select>')+'<button class="btn pri" type="submit">Agregar</button></form></article>'
   +'<div class="s4 stack">'
     +'<article class="card sg rev" style="--d:3"><div class="lbl up" style="margin-bottom:6px">Seguimiento pendiente</div>'+(over.length?'<div class="ul">'+over.map(x=>'<div class="li"><button class="chk" data-act="toggleTask" data-id="'+x.id+'" aria-label="Marcar como hecha">'+ico('tick')+'</button><div class="grow"><b>'+esc(x.text)+'</b><small>'+fdate(x.date)+(cname(x.clientId)?' · '+esc(cname(x.clientId)):'')+'</small></div><button class="iconbtn sm" data-act="moveTask" data-id="'+x.id+'" aria-label="Pasar a hoy" data-tip="Pasar a hoy">'+ico('calendar')+'</button></div>').join('')+'</div>':'<div class="empty" style="padding:18px 0"><b>Sin pendientes atrasados</b>Buen trabajo.</div>')+'</article>'
     +(P?'':'<article class="card sg rev" style="--d:4"><div class="lbl up" style="margin-bottom:6px">Cobros de este día</div>'+(cobros.length?'<div class="ul">'+cobros.map(c=>'<div class="li" data-act="openClient" data-id="'+c.id+'" tabindex="0">'+avHtml(c)+'<div class="grow"><b>'+esc(c.name)+'</b><small>'+cop(c.fee)+' · '+esc(c.plan)+'</small></div><button class="btn sm pri" data-act="payClient" data-id="'+c.id+'">Cobrar</button></div>').join('')+'</div>':'<div class="empty" style="padding:18px 0"><b>Sin cobros programados</b>Ningún cliente vence este día.</div>')+'</article>')
     +'<article class="card sg rev" style="--d:5"><div class="lbl up" style="margin-bottom:6px">Movimientos del día</div>'+(P?(ptxs.length?'<div class="ul">'+ptxs.map(x=>'<div class="li" data-act="editPTx" data-id="'+x.id+'" tabindex="0"><div class="tico '+(x.type==='ingreso'?'in':'out')+'">'+ico(x.type==='ingreso'?'in':'out')+'</div><div class="grow"><b>'+esc(x.concept||'Movimiento')+'</b><small>'+esc(x.type==='ingreso'?'Ingreso':'Gasto')+'</small></div><span class="amt mv '+(x.type==='ingreso'?'in':'')+'">'+(x.type==='ingreso'?'+':'-')+kfmt(x.amount)+'</span></div>').join('')+'</div>':'<div class="empty" style="padding:18px 0"><b>Sin movimientos</b>No hay gastos ni ingresos este día.</div>'):(txs.length?'<div class="ul">'+txs.map(x=>'<div class="li" data-act="editTx" data-id="'+x.id+'" tabindex="0"><div class="tico '+(x.type==='ingreso'?'in':'out')+'">'+ico(x.type==='ingreso'?'in':'out')+'</div><div class="grow"><b>'+esc(x.concept||x.category)+'</b><small>'+esc(cname(x.clientId)||x.category)+'</small></div><span class="amt mv '+(x.type==='ingreso'?'in':'')+'">'+(x.type==='ingreso'?'+':'-')+kfmt(x.amount)+'</span></div>').join('')+'</div>':'<div class="empty" style="padding:18px 0"><b>Sin movimientos</b>No hay ingresos ni egresos este día.</div>'))+'</article></div></div>';
};

V['p-agenda']=V.agenda;
/* 2.5.8 · reordenar con asa (pointer events): mantén el asa y arrastra, sin clics; con teclado: flechas ↑/↓ sobre el asa */
(function(){
  let D=null;
  const keysOf=l=>[...l.querySelectorAll(':scope>.dkr[data-k]')].map(r=>r.dataset.k);
  function finish(commit){
    if(!D)return;const d=D;D=null;cancelAnimationFrame(d.raf);
    try{d.h.releasePointerCapture(d.id)}catch(e){}
    d.rows.forEach(r=>{r.style.transition='';r.style.transform='';r.classList.remove('shift')});
    d.row.classList.remove('dragging');d.list.classList.remove('drag-on');document.documentElement.classList.remove('dkdrag');
    if(!commit||d.to===d.from)return;
    const ks=keysOf(d.list);const k=ks.splice(d.from,1)[0];ks.splice(d.to,0,k);
    if(d.list.closest('#dkedit'))dkSave(ks);else if(d.list.closest('#hwedit'))hwChange(st=>{st.o=ks});
  }
  function frame(){
    if(!D)return;const d=D;
    const sc=d.sc,r=sc.getBoundingClientRect();let v=0;
    if(d.y<r.top+56)v=-Math.ceil((r.top+56-d.y)/6);else if(d.y>r.bottom-56)v=Math.ceil((d.y-(r.bottom-56))/6);
    if(v){const b=sc.scrollTop;sc.scrollTop+=Math.max(-18,Math.min(18,v));d.off+=sc.scrollTop-b;move()}
    d.raf=requestAnimationFrame(frame)}
  function move(){
    const d=D;if(!d)return;const dy=d.y-d.y0+d.off;
    d.row.style.transform='translate3d(0,'+dy+'px,0) scale(1.02)';
    const mid=d.top0+dy+d.h0/2;let to=d.from;
    d.rects.forEach((q,i)=>{if(i===d.from)return;const c=q.top+q.h/2;if(i>d.from&&mid>c)to=Math.max(to,i);if(i<d.from&&mid<c)to=Math.min(to,i)});
    if(to!==d.to){d.to=to;haptic('tick')}
    const step=d.h0+d.gap;
    d.rows.forEach((r,i)=>{if(r===d.row)return;let s=0;if(d.from<d.to&&i>d.from&&i<=d.to)s=-step;else if(d.from>d.to&&i<d.from&&i>=d.to)s=step;r.style.transform=s?'translate3d(0,'+s+'px,0)':''})}
  document.addEventListener('pointerdown',e=>{
    const h=e.target.closest&&e.target.closest('.dkg');if(!h||(e.pointerType==='mouse'&&e.button!==0))return;
    const row=h.closest('.dkr'),list=row&&row.parentElement;if(!row||!list)return;e.preventDefault();
    const rows=[...list.querySelectorAll(':scope>.dkr[data-k]')],from=rows.indexOf(row);if(from<0||rows.length<2)return;
    const rects=rows.map(r=>{const q=r.getBoundingClientRect();return {top:q.top,h:q.height}});
    const gap=rows.length>1?Math.max(0,rects[1].top-(rects[0].top+rects[0].h)):6;
    const sc=row.closest('.modal')||document.scrollingElement;
    D={h,id:e.pointerId,row,list,rows,from,to:from,rects,gap,h0:rects[from].h,top0:rects[from].top,y0:e.clientY,y:e.clientY,off:0,sc,raf:0};
    try{h.setPointerCapture(e.pointerId)}catch(_){}
    rows.forEach(r=>{if(r!==row){r.classList.add('shift')}});row.classList.add('dragging');list.classList.add('drag-on');document.documentElement.classList.add('dkdrag');
    haptic('tick');D.raf=requestAnimationFrame(frame);move();
  },true);
  document.addEventListener('pointermove',e=>{if(!D||e.pointerId!==D.id)return;D.y=e.clientY;move()},true);
  document.addEventListener('pointerup',e=>{if(D&&e.pointerId===D.id)finish(true)},true);
  document.addEventListener('pointercancel',e=>{if(D&&e.pointerId===D.id)finish(false)},true);
  document.addEventListener('keydown',e=>{
    const h=e.target.closest&&e.target.closest('.dkg');if(!h||(e.key!=='ArrowUp'&&e.key!=='ArrowDown'))return;e.preventDefault();
    const row=h.closest('.dkr'),k=row.dataset.k,ed=row.closest('#dkedit')?'dk':'hw';
    (e.key==='ArrowUp'?ACT[ed+'Up']:ACT[ed+'Dn'])({dataset:{k}});
    setTimeout(()=>{const n=document.querySelector('.dkr[data-k="'+k.replace(/"/g,'\\"')+'"] .dkg');if(n)n.focus()},30)});
})();
/* ===== render ===== */
let rq=0,shown=false;
function scheduleRender(){if(rq)return;rq=requestAnimationFrame(()=>{rq=0;render(false)})}
/* actualiza solo lo que cambió (sin reemplazar toda la pantalla): evita parpadeos y no reinicia animaciones */
function morphKids(old,neu){
  const o=Array.from(old.childNodes),n=Array.from(neu.childNodes),len=Math.max(o.length,n.length);
  for(let i=0;i<len;i++){
    const a=o[i],b=n[i];
    if(!b){a.remove();continue}
    if(!a){old.appendChild(b);continue}
    if(a.nodeType!==b.nodeType||a.nodeName!==b.nodeName){old.replaceChild(b,a);continue}
    if(a.nodeType!==1){if(a.nodeValue!==b.nodeValue)a.nodeValue=b.nodeValue;continue}
    if(a.isEqualNode(b))continue;
    if(/^(INPUT|SELECT|TEXTAREA|CANVAS|svg|IMG|IFRAME|DETAILS)$/i.test(a.nodeName)||a.hasAttribute('data-nomorph')){old.replaceChild(b,a);continue}
    Array.from(a.attributes).forEach(at=>{if(!b.hasAttribute(at.name))a.removeAttribute(at.name)});
    Array.from(b.attributes).forEach(at=>{if(a.getAttribute(at.name)!==at.value)a.setAttribute(at.name,at.value)});
    morphKids(a,b);
  }
}
function morphInto(el,html){const t=document.createElement('template');t.innerHTML=html;morphKids(el,t.content)}
/* ajusta el tamaño de los números grandes para que nunca se corten ni se corran (2.4.2) */
function fitNums(){document.querySelectorAll('.big,.mid,.vw-amt,.cob-n,.mini b,span.mv,.v.num,.wgt-amt').forEach(el=>{if(!el.offsetParent)return;el.style.fontSize='';const w=el.clientWidth;if(!w)return;const cs=parseFloat(getComputedStyle(el).fontSize);let fs=cs;while(el.scrollWidth>w+1&&fs>Math.max(11,cs*.38)){fs-=1;el.style.fontSize=fs+'px'}})}
let fitT=0;function fitNumsSoon(){clearTimeout(fitT);fitT=setTimeout(()=>{fitNums();setTimeout(fitNums,950)},60)}
addEventListener('resize',fitNumsSoon);
/* 2.5.6 · marquee solo cuando el texto realmente desborda (ResizeObserver, con limpieza al cambiar de vista) */
const MQSEL='.tr .who b,.tr .who small,.li .grow b,.li .grow small,.wk-mo span,.wk-tabs button,.cc-h b,#txpill .tp-t,.dock button span,.card .lbl,.chip';
let mqRO=null,mqT=0;
function mqClear(){if(mqRO){mqRO.disconnect();mqRO=null}document.querySelectorAll('.is-overflowing').forEach(el=>{el.classList.remove('is-overflowing');el.style.removeProperty('--mq');const i=el.querySelector(':scope>.mq-in');if(i){while(i.firstChild)el.insertBefore(i.firstChild,i);i.remove()}})}
function mqCheck(el){if(!el.isConnected||!el.offsetParent)return;const inn=el.querySelector(':scope>.mq-in');const w=inn?inn.scrollWidth:el.scrollWidth,c=el.clientWidth;
  if(w>c+1&&c>0&&!reduced()){if(!inn){const s=document.createElement('span');s.className='mq-in';while(el.firstChild)s.appendChild(el.firstChild);el.appendChild(s)}el.style.setProperty('--mq',(c-w-6)+'px');el.classList.add('is-overflowing')}
  else if(el.classList.contains('is-overflowing')&&w<=c){el.classList.remove('is-overflowing');el.style.removeProperty('--mq');if(inn){while(inn.firstChild)el.insertBefore(inn.firstChild,inn);inn.remove()}}}
function mqScan(){mqClear();if(!window.ResizeObserver)return;mqRO=new ResizeObserver(es=>es.forEach(e=>mqCheck(e.target)));document.querySelectorAll(MQSEL).forEach(el=>{mqRO.observe(el);mqCheck(el)})}
function mqSoon(){clearTimeout(mqT);mqT=setTimeout(mqScan,350)}
addEventListener('resize',mqSoon);
/* 2.5.6 · teclado virtual: el dock no se monta sobre el teclado (solo comportamiento, no cambia su diseño) */
(function(){const vv=window.visualViewport;if(!vv)return;let t=0;const chk=()=>{const kb=matchMedia('(pointer:coarse)').matches&&(innerHeight-vv.height>140);document.documentElement.classList.toggle('kb-open',kb)};vv.addEventListener('resize',()=>{clearTimeout(t);t=setTimeout(chk,60)})})();
function render(animate){
  const view=$('#view');
  const ae=document.activeElement;const fid=ae&&ae.id&&view.contains(ae)?ae.id:null;const pos=fid&&ae.selectionStart!=null?ae.selectionStart:null;
  const sy=window.scrollY;
  if(!shown){animate=true;shown=true}
  let html;calcFC();
  try{html=V[ui.view]()}catch(err){console.error(err);html='<div class="empty"><b>No se pudo mostrar esta sección</b>Tus datos siguen guardados. Recarga la página para intentarlo de nuevo.<br><button class="btn pri" data-act="reload">Recargar</button></div>'}
  const same=!animate&&view.firstElementChild&&view.dataset.v===ui.view&&!reduced0;
  view.className='view'+(animate?' enter':'');
  if(same){try{morphInto(view,html)}catch(err){view.innerHTML=html}}else view.innerHTML=html;
  view.dataset.v=ui.view;
  try{applyHome(view)}catch(e){}
  navUI();
  if(window.EUKOX&&EUKOX.afterRender){try{EUKOX.afterRender()}catch(e){}}
  fitNumsSoon();mqSoon();
  try{applyPins();swSchedule()}catch(e){}
  if(animate)runCounts();
  if(fid){const el=document.getElementById(fid);if(el){el.focus({preventScroll:true});if(pos!=null&&el.setSelectionRange)try{el.setSelectionRange(pos,pos)}catch(e){}}}
  if(!animate)window.scrollTo(0,sy);
  if(curPanel)refreshPanel();
}
function runCounts(){
  if(reduced())return;
  const els=Array.from(document.querySelectorAll('[data-count]'));if(!els.length)return;
  /* reserva el ancho final: el número crece sin mover el widget ni la página */
  els.forEach(el=>{const to=+el.dataset.count,f=el.dataset.fmt;el.textContent=f==='n'?to:copRaw(to);const w=el.getBoundingClientRect().width,h=el.getBoundingClientRect().height;if(w){if(getComputedStyle(el).display==='inline')el.style.display='inline-block';el.style.minWidth=Math.ceil(w)+'px';el.style.textAlign=getComputedStyle(el.parentNode).textAlign==='right'||getComputedStyle(el.parentNode).textAlign==='end'?'right':'left';el.style.whiteSpace='nowrap'}el.textContent=f==='n'?0:copRaw(0)});
  const t0=performance.now(),dur=850;
  const unlock=()=>els.forEach(el=>{el.style.display=el.style.minWidth=el.style.textAlign=el.style.whiteSpace=el.style.minHeight=''});
  const step=t=>{const p=Math.min(1,(t-t0)/dur),e=1-Math.pow(1-p,4);
    els.forEach(el=>{if(!el.isConnected)return;const to=+el.dataset.count,f=el.dataset.fmt,v=to*e;el.textContent=f==='n'?Math.round(v):copRaw(v)});
    if(p<1)requestAnimationFrame(step);else{els.forEach(el=>{if(el.isConnected){const to=+el.dataset.count;el.textContent=el.dataset.fmt==='n'?to:copRaw(to)}});unlock()}};
  requestAnimationFrame(step);
}
function refreshClients(){const a=$('#clist'),b=$('#cfbar');if(!a){return render(false)}a.innerHTML=clientList();b.innerHTML=clientFbar()}
function refreshTx(){const a=$('#tlist');if(!a){return render(false)}const l=filtTx();$('#tsum').innerHTML=txSum(l);a.innerHTML=txList(l);$('#tfbar').innerHTML=txFbar()}
function refreshFilters(){ui.lim={c:30,t:30};const g=$('#gsearch');if(g&&document.activeElement!==g)g.value=ui.clientQ;ui.view==='clientes'?refreshClients():ui.view==='movimientos'?refreshTx():render(false)}

/* navegación (menú lateral y barra inferior se crean una sola vez) */
const curViews=()=>window.EUKOX&&EUKOX.views?EUKOX.views():VIEWS;
const panelKeys=()=>window.EUKOX&&EUKOX.panelKeys?EUKOX.panelKeys():Object.keys(PANELS);
/* barra inferior personalizable (por modo de trabajo, se guarda en este dispositivo) */
const DK_MAX=5,DK_MIN=2,PSHORT={agenda:'Agenda',inbox:'Bandeja',cobros:'Cobros',metas:'Metas',diagnostico:'Salud',categorias:'Etiquetas',cuentas:'Cuentas',calendario:'Calendario',outbox:'Salida'};
const dkKey=()=>'euko-dock-'+(document.documentElement.getAttribute('data-mode')||'negocio');
function dkCatalog(){
  const vs=curViews().map(v=>({k:'v:'+v.id,t:'v',id:v.id,label:v.label,short:v.short,icon:v.icon}));
  const ps=panelKeys().filter(k=>k!=='respaldo'&&PANELS[k]).map(k=>({k:'p:'+k,t:'p',id:k,label:PANELS[k].label,short:PSHORT[k]||PANELS[k].label,icon:PANELS[k].icon}));
  return vs.concat(ps);
}
function dkSaved(){try{const a=JSON.parse(localStorage.getItem(dkKey())||'null');return Array.isArray(a)?a.filter(x=>typeof x==='string'):null}catch(e){return null}}
function dkItems(){
  const cat=dkCatalog(),def=cat.filter(x=>x.t==='v').slice(0,DK_MAX),sv=dkSaved();if(!sv)return def;
  const m={};cat.forEach(x=>m[x.k]=x);const out=[];sv.forEach(k=>{if(m[k]&&!out.includes(m[k]))out.push(m[k])});
  return out.length>=DK_MIN?out.slice(0,DK_MAX):def;
}
function dkSave(keys){try{localStorage.setItem(dkKey(),JSON.stringify(keys))}catch(e){}buildNav();navUI();const b=$('#dkedit');if(b)b.innerHTML=dkEditHtml()}
function dkEditHtml(){
  const cur=dkItems(),inb=new Set(cur.map(x=>x.k)),rest=dkCatalog().filter(x=>!inb.has(x.k)),full=cur.length>=DK_MAX;
  const md=document.documentElement.getAttribute('data-mode')||'negocio',mn={negocio:'Negocio',personal:'Personal',global:'Global'}[md]||'';
  const row=(x,i)=>'<div class="dkr" data-k="'+x.k+'">'+'<span class="dkg" data-drag role="button" tabindex="0" aria-label="Arrastrar para reordenar" aria-roledescription="asa para reordenar"><svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><circle cx="9" cy="6" r="1.6"/><circle cx="15" cy="6" r="1.6"/><circle cx="9" cy="12" r="1.6"/><circle cx="15" cy="12" r="1.6"/><circle cx="9" cy="18" r="1.6"/><circle cx="15" cy="18" r="1.6"/></svg></span>'+'<span class="dki">'+ico(x.icon)+'</span><span class="dkl"><b>'+esc(x.short)+'</b><small>'+esc(x.label)+'</small></span>'
    +'<span class="dkb"><button type="button" class="iconbtn sm" data-act="dkDel" data-k="'+x.k+'" aria-label="Quitar"'+(cur.length<=DK_MIN?' disabled':'')+'>'+ico('x')+'</button></span></div>';
  const add=x=>'<div class="dkr"><span class="dki">'+ico(x.icon)+'</span><span class="dkl"><b>'+esc(x.short)+'</b><small>'+esc(x.label)+'</small></span><span class="dkb"><button type="button" class="iconbtn sm" data-act="dkAdd" data-k="'+x.k+'" aria-label="Añadir"'+(full?' disabled':'')+'>'+ico('plus')+'</button></span></div>';
  return '<h3>Barra inferior · '+mn+'</h3><p>Elige qué botones van en la barra, en qué orden y cuáles se quitan. Cada modo de trabajo guarda la suya. El botón + siempre queda.</p>'
   +'<div class="dkprev" aria-hidden="true">'+cur.map(x=>'<span>'+ico(x.icon)+'<i>'+esc(x.short)+'</i></span>').join('')+'<span class="pl">'+ico('plus')+'</span></div>'
   +'<div class="dklist">'+cur.map(row).join('')+'</div>'
   +'<div class="dkcnt">'+cur.length+' de '+DK_MAX+' botones</div>'
   +(rest.length?'<h4 class="dkh">Disponibles</h4><div class="dklist">'+rest.map(add).join('')+'</div><p class="dknote">Lo que no esté en la barra sigue disponible dentro del botón +.</p>':'')
   +'<div class="setrow" style="margin-top:12px"><button type="button" class="btn ghost" data-act="dkReset">Restablecer barra</button></div>';
}
function buildNav(){
  const dki=dkItems(),dkk=new Set(dki.map(x=>x.k));
  $('#dock').innerHTML='<span class="lens" aria-hidden="true"></span>'+dki.map(x=>x.t==='v'?'<button class="dk" data-act="nav" data-v="'+x.id+'" aria-label="'+esc(x.label)+'">'+ico(x.icon)+'<span class="lb">'+esc(x.short)+'</span></button>':'<button class="dk" data-act="panel" data-p="'+x.id+'" aria-label="'+esc(x.label)+'" aria-haspopup="dialog">'+ico(x.icon)+'<span class="lb">'+esc(x.short)+'</span></button>').join('')
    +'<div class="plusw"><button class="plus" id="plusbtn" data-act="quick" aria-label="Agregar" aria-expanded="false" aria-haspopup="menu">'+ico('plus')+'</button></div>';
  let dw=$('#dock').parentNode;
  if(!dw.classList.contains('dockin')){const d=document.createElement('div');d.className='dockin';dw.insertBefore(d,$('#dock'));d.appendChild($('#dock'));dw=d}
  const oldq=$('#quick');if(oldq)oldq.remove();
  const qd=document.createElement('div');qd.className='quick';qd.id='quick';qd.setAttribute('role','menu');
  qd.innerHTML=(window.EUKOX&&EUKOX.quickTop?EUKOX.quickTop():'<button data-act="addClient" role="menuitem">'+ico('users')+'Nuevo cliente</button><button data-act="addTx" data-type="ingreso" role="menuitem">'+ico('in')+'Registrar ingreso</button><button data-act="addTx" data-type="egreso" role="menuitem">'+ico('out')+'Registrar egreso</button><button data-act="quickTask" role="menuitem">'+ico('check')+'Tarea de hoy</button>')
    +'<div class="qtools"><div class="qsep">Herramientas</div>'+curViews().filter(v=>!dkk.has('v:'+v.id)).map(v=>'<button data-act="nav" data-v="'+v.id+'" role="menuitem">'+ico(v.icon)+v.label+'</button>').join('')+panelKeys().filter(k=>k!=='respaldo'&&!dkk.has('p:'+k)).map(k=>'<button data-act="panel" data-p="'+k+'" role="menuitem">'+ico(PANELS[k].icon)+PANELS[k].label+'</button>').join('')+'</div>';
  dw.appendChild(qd);
  $('#rail').innerHTML='<span class="lens" aria-hidden="true"></span><span class="logo-m" style="--h:26px;margin:6px 0 8px" role="img" aria-label="EUKO"><i class="ld"></i><i class="ll"></i></span>'+panelKeys().filter(k=>k!=='respaldo').map(k=>'<button class="rbtn" data-act="panel" data-p="'+k+'" aria-label="'+PANELS[k].label+'" aria-haspopup="dialog" aria-expanded="false">'+ico(PANELS[k].icon)+'<span class="tt">'+PANELS[k].label+'</span></button>').join('')
    ;
  railApply();
}
/* orden personalizado de la barra lateral (se guarda en este dispositivo) */
const RKEY='euko-rail';
function railOrder(){try{const o=JSON.parse(localStorage.getItem(RKEY)||'[]');return Array.isArray(o)?o.filter(k=>typeof k==='string'):[]}catch(e){return[]}}
function railKey(b){return b.dataset.p||b.dataset.act||''}
function railApply(){
  const rail=$('#rail');if(!rail)return;const saved=railOrder();if(!saved.length)return;
  const btns=[...rail.querySelectorAll('.rbtn')],ix=k=>{const i=saved.indexOf(k);return i<0?1000:i};
  const sorted=btns.map((b,i)=>[b,i]).sort((a,b)=>ix(railKey(a[0]))-ix(railKey(b[0]))||a[1]-b[1]).map(x=>x[0]);
  const sep=rail.querySelector('.sep');sorted.forEach(b=>rail.appendChild(b));
  if(sep){const f=sorted.findIndex(b=>!b.dataset.p);if(f>0)rail.insertBefore(sep,sorted[f]);else rail.insertBefore(sep,sorted[0])}
}
function placeLens(nav,sel){
  const lens=nav.querySelector('.lens'),on=nav.querySelector(sel+'.on');
  if(lens&&!on){lens.style.opacity='0';return}
  if(!lens||!on.offsetWidth)return;
  lens.style.opacity='';lens.style.left='0';lens.style.top='0';
  lens.style.width=on.offsetWidth+'px';lens.style.height=on.offsetHeight+'px';
  const pv=lens._p,nv=on.offsetLeft+','+on.offsetTop;
  if(pv&&pv!==nv&&window.lgStretch){const q=pv.split(','),dx=on.offsetLeft-q[0],dy=on.offsetTop-q[1];window.lgStretch(lens,nav.id==='rail',Math.abs(dy)>Math.abs(dx)?dy:dx)}
  lens._p=nv;
  lens.style.transform='translate3d('+on.offsetLeft+'px,'+on.offsetTop+'px,0)';
  if(!lens.classList.contains('ready'))requestAnimationFrame(()=>lens.classList.add('ready'));
}
function navUI(){
  document.querySelectorAll('#dock .dk').forEach(b=>{const on=b.dataset.v===ui.view;b.classList.toggle('on',on);if(on)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});
  const po=isOpen(PANE()?ovR:ov)?curPanel:'';
  document.querySelectorAll('#rail .rbtn[data-p]').forEach(b=>{const on=!!po&&b.dataset.p===po;b.classList.toggle('on',on);b.setAttribute('aria-expanded',on?'true':'false')});
  placeLens($('#dock'),'.dk');placeLens($('#rail'),'.rbtn[data-p]');railDots();
  const rh=$('#railhide');if(rh){rh.className='rbtn'+(HIDE?' on2':'');rh.innerHTML=ico(HIDE?'eyeOff':'eye')+'<span class="tt">'+(HIDE?'Mostrar valores':'Ocultar valores')+'</span>';rh.setAttribute('aria-label',HIDE?'Mostrar valores':'Ocultar valores')}
}
function show(v){
  if(ui.view===v&&!navT){render(true);window.scrollTo({top:0});return}
  /* 2.5.8 · si el hash ya vale v (la vista se cambió con navigate() directo, p.ej. al venir de una gráfica o tarjeta) no habría hashchange: navegar a mano */
  if(location.hash.slice(1)===v){navigate(v);return}
  location.hash=v;
}
let navT=0;
function navigate(v){
  if(!V[v])v='resumen';
  /* 2.5.8 · una navegación pendiente (150 ms de salida) se cancela: gana siempre el último destino */
  if(navT){clearTimeout(navT);navT=0}
  const el=$('#view');
  if(v===ui.view){el.classList.remove('leaving');navUI();return}
  closeOverlay(true,'L');closeQuick();hideTip();
  try{if(location.hash.slice(1)!==v)history.replaceState(null,'','#'+v)}catch(e){}
  const go=()=>{navT=0;ui.view=v;render(true);window.scrollTo(0,0)};
  if(reduced()){go();return}
  el.classList.add('leaving');navT=setTimeout(go,150);
}

/* ===== ventanas y formularios ===== */
const ov=$('#overlay');
let ovOpener=null,ovDirty=false,ovArmed=false,curPanel='',calM='',ovCloseCb=null;
let lastPX=0,lastPY=0,lastPT0=0,curSide='';
const ovR=$('#overlayR');
const PANE=()=>matchMedia('(min-width:1300px)').matches;
const isOpen=h=>!!h&&h.classList.contains('open');
const paneW=()=>Math.max(340,Math.min(440,innerWidth*.3));
const fitsBoth=()=>innerWidth-88-2*(paneW()+12)>=780;
function killGhost(k){document.querySelectorAll('.ovg'+(k?'[data-h="'+k+'"]':'')).forEach(g=>g.remove())}
const EZ_BUB='cubic-bezier(.2,.9,.18,1)';
function railBtnFor(k){if(!k)return null;return k==='settings'?document.querySelector('#themebtn'):document.querySelector('#rail .rbtn[data-p="'+k+'"]')}
function bubbleGeo(m,btn){
  const r=btn.getBoundingClientRect(),b=m.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;
  const ox=cx-b.left,oy=cy-b.top;
  const R=Math.ceil(Math.hypot(Math.max(ox,b.width-ox),Math.max(oy,b.height-oy)));
  return{ox,oy,R,r0:Math.max(14,r.height/2)};
}
/* los cajones salen de la barra lateral (izquierda) o del borde (derecha) y vuelven a esconderse ahí */
const EZ_SL='cubic-bezier(.22,1,.36,1)',EZ_SL_OUT='cubic-bezier(.5,0,.2,1)';
function slideX(m,right){const w=m.getBoundingClientRect().width;return (right?1:-1)*(w+18)}
function bubbleIn(h,k,right){
  const m=h.firstElementChild;if(!m||reduced()||!m.animate)return false;
  m.classList.remove('fresh','swap');m.style.animation='none';
  const d=slideX(m,!!right);
  const a=m.animate([
    {transform:'translate3d('+d+'px,0,0)',opacity:0},
    {opacity:1,offset:.22},
    {transform:'translate3d(0,0,0)',opacity:1}
  ],{duration:640,easing:EZ_SL,fill:'backwards'});
  return true;
}
function ghostOverlay(h,swap){
  if(noGhost||reduced()||!h.firstElementChild)return;
  const k=h===ovR?'R':'L';killGhost(k);
  const g=h.cloneNode(true);g.removeAttribute('id');g.className='ovg '+(h.classList.contains('drawer')?'drawer ':'')+(PANE()?'pane p'+k.toLowerCase():'');g.dataset.h=k;g.removeAttribute('aria-modal');
  g.querySelectorAll('[id]').forEach(e=>e.removeAttribute('id'));g.querySelectorAll('[name],[data-act],[data-form],[for],[tabindex]').forEach(e=>{e.removeAttribute('name');e.removeAttribute('data-act');e.removeAttribute('data-form');e.removeAttribute('for');e.removeAttribute('tabindex')});
  g.setAttribute('aria-hidden','true');g.inert=true;document.body.appendChild(g);
  const gm=g.firstElementChild;let done=false;
  if(gm&&gm.animate&&PANE()){
    gm.style.animation='none';
    if(swap){gm.animate([{opacity:1},{opacity:0,transform:'scale(.985)'}],{duration:220,easing:'ease-out',fill:'forwards'});setTimeout(()=>g.remove(),240)}
    else{
      const d=slideX(h.firstElementChild||gm,h!==ovR);
      gm.animate([{transform:'translate3d(0,0,0)',opacity:1},{opacity:1,offset:.8},{transform:'translate3d('+d+'px,0,0)',opacity:0}],{duration:520,easing:EZ_SL_OUT,fill:'forwards'});
      setTimeout(()=>g.remove(),540);
    }
    done=true;
  }
  if(!done)setTimeout(()=>g.remove(),420);
}
function paneClasses(){
  /* se anima solo el contenido (.shell): la barra lateral es fixed y no puede quedar dentro de un transform */
  const p=PANE(),b=document.body,app=document.querySelector('.shell'),r0=p&&app?app.getBoundingClientRect():null;
  b.classList.toggle('pf',p&&isOpen(ov));const hadPP=b.classList.contains('pp');b.classList.toggle('pp',p&&isOpen(ovR));
  if(b.classList.contains('pp')){clearTimeout(paneClasses.t);b.classList.remove('ppx')}
  else if(hadPP){b.classList.add('ppx');clearTimeout(paneClasses.t);paneClasses.t=setTimeout(()=>b.classList.remove('ppx'),640)}
  if(!r0||reduced()||!app.animate)return;
  const r1=app.getBoundingClientRect(),dl=r0.left-r1.left;
  if(Math.abs(dl)<2&&Math.abs(r0.right-r1.right)<2)return;
  app.getAnimations().forEach(a=>a.cancel());
  app.animate([{transform:'translate3d('+dl+'px,0,0)'},{transform:'translate3d(0,0,0)'}],{duration:560,easing:'cubic-bezier(.22,1,.36,1)'});
}
function openOverlay(html,drawer,panel,side){
  const pane=PANE(),R=pane&&(side==='R'||!!panel),h=R?ovR:ov;
  killGhost(R?'R':'L');
  if(pane){const other=R?ov:ovR;if(isOpen(other)&&!fitsBoth())closeOverlay(true,R?'L':'R',true)}
  const was=isOpen(h);
  if(was&&R&&pane)ghostOverlay(h,true);
  if(!was&&!R)ovOpener=document.activeElement;
  if(!R){ovDirty=false;ovArmed=false}
  if(R||!pane)curPanel=panel||'';
  if(!R&&!pane&&!panel)curPanel='';
  if(html.indexOf('id="filesbox"')<0&&!R){fOwner='';draft=[]}
  h.className='open'+(drawer?' drawer':'');h.innerHTML='<div class="modal glass'+(pane?(was?' swap':' fresh'):'')+'" role="document"><div class="grab" aria-hidden="true"></div>'+html+'</div>';
  if(pane)h.firstElementChild.scrollTop=0;
  if(R)h.dataset.k=panel||'settings';
  if(!pane)document.body.classList.add('lock');
  paneClasses();
  if(pane&&!was)bubbleIn(h,h.dataset.k,!R);
  {const m=h.firstElementChild;if(m&&!drawer&&!pane&&!reduced()&&innerWidth>600&&performance.now()-lastPT0<4000){const r=m.getBoundingClientRect();m.style.transformOrigin=Math.round(Math.max(0,Math.min(r.width,lastPX-r.left)))+'px '+Math.round(Math.max(0,Math.min(r.height,lastPY-r.top)))+'px'}}
  if(h.querySelector('#filesbox'))hydrateThumbs();
  navUI();
  if(matchMedia('(hover:hover)').matches){const f=h.querySelector('input:not([type=hidden]):not([type=file]),select,textarea');if(f)setTimeout(()=>f.focus({preventScroll:true}),pane?220:60)}
}
function closeOverlay(force,side,quiet){
  side=side||curSide||'L';
  if(side==='A'){const a=closeOverlay(force,'L',quiet),b=closeOverlay(force,'R',quiet);return a&&b}
  const R=side==='R'&&PANE(),h=R?ovR:ov;
  if(!isOpen(h))return true;
  if(!R&&!force&&ovDirty&&!ovArmed){ovArmed=true;toast('Tienes cambios sin guardar. Cierra otra vez para descartarlos.');return false}
  ghostOverlay(h);
  if(R||!PANE())curPanel='';
  h.className='';h.innerHTML='';
  if(!R){const cb=ovCloseCb;ovCloseCb=null;if(cb)setTimeout(cb,0)}
  if(!isOpen(ov)&&!isOpen(ovR)&&!$('#viewer').classList.contains('open'))document.body.classList.remove('lock');
  paneClasses();
  if(!R){ovDirty=false;ovArmed=false;urlCache.forEach(u=>URL.revokeObjectURL(u));urlCache.clear();draft=[];fOwner=''}
  if(R||!PANE()){pendingImport=null;pendingData={}}
  if(!R&&ovOpener&&ovOpener.isConnected&&ovOpener.focus&&!quiet){try{ovOpener.focus({preventScroll:true})}catch(e){}}
  if(!R)ovOpener=null;
  navUI();
  return true;
}
const dl=(id,items)=>'<datalist id="'+id+'">'+items.map(i=>'<option value="'+esc(i)+'">').join('')+'</datalist>';
const xbtn='<button class="iconbtn sm" data-act="close" aria-label="Cerrar" type="button">'+ico('x')+'</button>';

/* ===== paneles de la barra lateral: cobros, metas, respaldo, cuentas, calendario ===== */
const PANELS={
  cobros:{label:'Cobros y cartera',icon:'wallet'},
  metas:{label:'Metas y presupuestos',icon:'target'},
  respaldo:{label:'Exportar / respaldo',icon:'save'},
  cuentas:{label:'Cuentas',icon:'bank'},
  calendario:{label:'Calendario',icon:'calendar'},
  agenda:{label:'Agenda del día',icon:'check'}
};
const LB='euko-lastbackup';
const lastBackup=()=>{try{const v=localStorage.getItem(LB)||'';return isDate(v)?v:''}catch(e){return ''}};
const pnSec=(t,n,body)=>'<div class="setsec"><h3>'+t+(n!=null?' <span class="sub">('+n+')</span>':'')+'</h3>'+body+'</div>';
const pnK=(l,v,cls)=>'<div class="pn-k'+(cls?' '+cls:'')+'"><span>'+l+'</span><b class="num">'+v+'</b></div>';
const pnEmpty=t=>'<p class="pn-empty">'+t+'</p>';
function dueRows(){
  return D().clients.map(c=>({c,i:dueInfo(c)})).filter(x=>x.i);
}
function railDots(){
  const st={},rows=dueRows(),t=today();
  const over=rows.filter(x=>x.i.d<0).length,soon=rows.filter(x=>x.i.d>=0&&x.i.d<=3).length,wk=rows.filter(x=>x.i.d>3&&x.i.d<=7).length;
  st.cobros=over?'bad':soon?'warn':wk?'ok':'';
  const lb=lastBackup(),has=S.clients.length+S.transactions.length>0;
  st.respaldo=has&&(!lb||diffDays(t,lb)>30)?'warn':'';
  const tk=tasksOf(modeP()).filter(k=>!k.done&&k.date);
  st.calendario=tk.some(k=>diffDays(k.date,t)<0)?'bad':tk.some(k=>diffDays(k.date,t)===0)?'warn':tk.some(k=>diffDays(k.date,t)<=3)?'ok':'';
  try{const ck=monthKeys(1)[0],ms=totals([ck])[0],g=S.settings.goal||0;if(g&&ms.inc>=g)st.metas='ok'}catch(e){}
  if(meta.saveErr||meta.noStorage)st.settings='bad';
  const X=window.EUKOX&&window.EUKOX.railState;if(X){try{Object.assign(st,X()||{})}catch(e){}}
  document.querySelectorAll('#rail .rbtn[data-p]').forEach(b=>{const k=b.dataset.p;if(k==='inbox')return;const v=st[k]||'';if(v)b.setAttribute('data-dot',v);else b.removeAttribute('data-dot')});
  const g=document.querySelector('#themebtn');if(g){if(st.settings)g.setAttribute('data-dot',st.settings);else g.removeAttribute('data-dot')}
}
function clientDueRow(x){
  const c=x.c,wa=waLink(c.phone);
  return '<div class="li">'+avHtml(c)+'<div class="grow" data-act="openClient" data-id="'+esc(c.id)+'" tabindex="0" role="button"><b>'+esc(c.name)+'</b><small>'+cop(c.fee)+' · '+esc(c.plan||'Sin plan')+' · <span class="due '+x.i.cls+'">'+esc(x.i.txt)+'</span></small></div>'
   +(wa?'<a class="iconbtn sm" href="'+wa+'" target="_blank" rel="noopener" aria-label="Escribir por WhatsApp" data-tip="WhatsApp">'+icChat+'</a>':'')
   +'<button class="btn sm pri" data-act="payClient" data-id="'+esc(c.id)+'">Cobrar</button></div>';
}
function cobrosHtml(){
  const rows=dueRows(),over=rows.filter(x=>x.i.d<0).sort((a,b)=>a.i.d-b.i.d),soon=rows.filter(x=>x.i.d>=0&&x.i.d<=7).sort((a,b)=>a.i.d-b.i.d);
  const pend=pending().sort((a,b)=>a.date.localeCompare(b.date));
  const sum=l=>l.reduce((a,x)=>a+(+x.c.fee||0),0),pSum=pend.reduce((a,b)=>a+b.amount,0);
  const pr=x=>'<div class="li"><div class="tico in">'+ico('in')+'</div><div class="grow" data-act="editTx" data-id="'+esc(x.id)+'" tabindex="0" role="button"><b>'+esc(x.concept||x.category)+'</b><small>'+esc(cname(x.clientId)||'Sin cliente')+' · '+fdate(x.date)+'</small></div><b class="amt in num">'+cop(x.amount)+'</b><button class="iconbtn sm" data-act="markPaid" data-id="'+esc(x.id)+'" aria-label="Marcar como cobrado" data-tip="Marcar como cobrado">'+ico('tick')+'</button></div>';
  return '<div class="pn-kpis">'+pnK('Por cobrar',cop(pSum+sum(over)),'')+pnK('Vencidos',over.length+' · '+cop(sum(over)),over.length?'bad':'')+pnK('Próx. 7 días',soon.length+' · '+cop(sum(soon)),'')+'</div>'
   +pnSec('Vencidos',over.length,over.length?'<div class="ul">'+over.map(clientDueRow).join('')+'</div>':pnEmpty('Nadie tiene pagos vencidos. 👌'))
   +pnSec('Próximos 7 días',soon.length,soon.length?'<div class="ul">'+soon.map(clientDueRow).join('')+'</div>':pnEmpty('No hay cobros programados para esta semana.'))
   +pnSec('Movimientos pendientes',pend.length,pend.length?'<div class="ul">'+pend.map(pr).join('')+'</div>':pnEmpty('No hay ingresos marcados como pendientes.'));
}
function metasHtml(){
  const d=D(),ck=monthKeys(1)[0],ms=totals([ck])[0],goal=S.settings.goal||0,pct=goal?Math.min(100,Math.round(ms.inc/goal*100)):0,bud=S.settings.budgets||{};
  const spent={};d.transactions.forEach(x=>{if(x.type==='egreso'&&x.status!=='Pendiente'&&monthKey(x.date)===ck)spent[x.category]=(spent[x.category]||0)+x.amount});
  const cats=[...new Set(Object.keys(bud).concat(d.transactions.filter(x=>x.type==='egreso').map(x=>x.category)))].sort((a,b)=>a.localeCompare(b,'es'));
  const tb=Object.keys(bud).reduce((a,k)=>a+bud[k],0),ts=Object.keys(bud).reduce((a,k)=>a+(spent[k]||0),0);
  const goalBox=goal?'<div class="pbar" role="img" aria-label="'+pct+'% de la meta"><i style="--w:'+pct+'%"></i></div><p class="pn-line"><b class="num">'+cop(ms.inc)+'</b> de '+cop(goal)+' · <b>'+pct+'%</b>'+(ms.inc<goal?' · faltan '+cop(goal-ms.inc):' · ¡meta lograda!')+'</p>':'<p class="pn-line">Aún no defines una meta mensual.</p>';
  const brow=cats.map(k=>{const s=spent[k]||0,b=bud[k]||0,p=b?Math.min(100,Math.round(s/b*100)):0,st=!b?'':s>b?'bad':s>=b*.8?'warn':'ok';
    return '<div class="brow"><div class="bl"><b>'+esc(k)+'</b><small>'+(b?'Gastado '+cop(s)+' · '+(s>b?'excedido por '+cop(s-b):'quedan '+cop(b-s)):'Gastado este mes '+cop(s)+' · sin límite')+'</small>'+(b?'<div class="pbar sm '+st+'"><i style="--w:'+p+'%"></i></div>':'')+'</div>'
     +'<input class="inp" name="b::'+esc(k)+'" data-money inputmode="numeric" placeholder="Sin límite" value="'+(b?group(b):'')+'" aria-label="Presupuesto mensual de '+esc(k)+'"></div>'}).join('');
  return pnSec('Meta de ingresos de '+MESL[+ck.split('-')[1]-1],null,goalBox+'<div class="setrow"><button class="btn ghost" data-act="editGoal">'+ico('target')+'Cambiar meta</button><button class="btn ghost" data-act="drill" data-v="reportes">'+ico('chart')+'Ver reportes</button></div>')
   +pnSec('Presupuestos mensuales por categoría',null,'<p class="pn-line">Define cuánto quieres gastar al mes en cada categoría. Te avisamos con color cuando te acercas (80%) o te pasas.'+(tb?' Total presupuestado: <b>'+cop(tb)+'</b> · gastado en esas categorías: <b>'+cop(ts)+'</b>.':'')+'</p>'
    +'<form data-form="budgets" autocomplete="off"><div class="blist">'+(brow||pnEmpty('Cuando registres egresos aparecerán aquí sus categorías.'))+'</div>'
    +'<div class="brow new"><div class="bl"><b>Nueva categoría</b></div><input class="inp" name="newcat" maxlength="40" placeholder="Nombre" aria-label="Nueva categoría"><input class="inp" name="newamt" data-money inputmode="numeric" placeholder="Monto" aria-label="Presupuesto de la nueva categoría"></div>'
    +'<div class="setrow" style="margin-top:12px"><button class="btn pri" type="submit">'+ico('tick')+'Guardar presupuestos</button></div></form>');
}
function respaldoHtml(){
  const lb=lastBackup(),dd=lb?diffDays(today(),lb):null,has=S.clients.length+S.transactions.length+S.tasks.length>0;
  const st=!has?'<div class="pn-note">Todavía no tienes datos propios para respaldar.</div>':!lb?'<div class="pn-note warn">'+ico('warn')+'<span>Aún no has descargado ningún respaldo. Hazlo ahora: tus datos viven solo en este navegador.</span></div>':dd>30?'<div class="pn-note warn">'+ico('warn')+'<span>Tu último respaldo fue el <b>'+fdate(lb)+'</b> (hace '+dd+' días). Conviene actualizarlo.</span></div>':'<div class="pn-note ok">'+ico('tick')+'<span>Último respaldo: <b>'+(dd===0?'hoy':fdate(lb))+'</b>.</span></div>';
  let hasBak=false;try{hasBak=!!localStorage.getItem(LSB)}catch(e){}
  return st+pnSec('Respaldo completo',null,'<p class="pn-line">'+S.clients.length+' clientes · '+S.transactions.length+' movimientos · '+S.tasks.length+' tareas · '+S.files.length+' soportes. El archivo .json incluye los comprobantes y sirve para llevar todo a otro dispositivo.</p><div class="setrow"><button class="btn pri" data-act="exportJson">'+ico('download')+'Descargar respaldo (.json)</button><label class="btn ghost" style="cursor:pointer">'+ico('upload')+'Restaurar desde archivo<input type="file" id="impfile" accept=".json,application/json" class="vh"></label></div><div id="impres"></div>'+(hasBak?'<div class="setrow" style="margin-top:8px"><button class="btn ghost" data-act="restoreBak">Recuperar copia automática</button></div>':''))
   +pnSec('Exportar a Excel (CSV)',null,'<div class="exgrid"><button class="btn ghost" data-act="export" data-k="all">'+ico('download')+'Todo junto</button><button class="btn ghost" data-act="export" data-k="clientsAll">'+ico('users')+'Clientes</button><button class="btn ghost" data-act="export" data-k="txAll">'+ico('swap')+'Movimientos</button><button class="btn ghost" data-act="export" data-k="report">'+ico('chart')+'Reporte mensual</button></div><p class="pn-line" style="margin-top:10px">Se abren directo en Excel o Google Sheets.</p>');
}
function cuentasHtml(){
  const d=D(),m={};let ti=0,te=0;
  d.transactions.forEach(x=>{if(x.status==='Pendiente')return;const k=x.entity||'_none',o=m[k]||(m[k]={k,inc:0,exp:0,n:0,cred:0});if(x.type==='ingreso'){o.inc+=x.amount;ti+=x.amount}else{o.exp+=x.amount;te+=x.amount;if(x.method==='Crédito')o.cred+=x.amount}o.n++});
  const list=Object.keys(m).map(k=>m[k]).sort((a,b)=>(b.inc+b.exp)-(a.inc+a.exp));
  const row=o=>{const bal=o.inc-o.exp;return '<div class="li"'+drillA('movimientos',{txEnt:o.k})+' role="button" tabindex="0" aria-label="Ver movimientos de '+esc(o.k==='_none'?'sin entidad':entName(o.k))+'">'+(o.k==='_none'?'<div class="tico in">'+ico('wallet')+'</div>':logoHtml(o.k,38))
    +'<div class="grow"><b>'+(o.k==='_none'?'Efectivo / sin entidad':esc(entName(o.k)))+'</b><small>'+o.n+(o.n===1?' movimiento':' movimientos')+' · <span class="in">+'+cop(o.inc)+'</span> · <span class="out">-'+cop(o.exp)+'</span>'+(o.cred?' · crédito '+cop(o.cred):'')+'</small></div><b class="amt num '+(bal<0?'out':'in')+'">'+cop(bal)+'</b><span class="mut">'+ico('chevR')+'</span></div>'};
  return '<div class="pn-kpis">'+pnK('Entradas',cop(ti),'')+pnK('Salidas',cop(te),'')+pnK('Balance',cop(ti-te),ti-te<0?'bad':'')+'</div>'
   +pnSec('Por banco, billetera o plataforma',list.length,list.length?'<div class="ul">'+list.map(row).join('')+'</div><p class="pn-line" style="margin-top:10px">Solo cuenta movimientos completados. Toca una cuenta para ver sus movimientos.</p>':pnEmpty('Cuando registres movimientos con una entidad (Nequi, Bancolombia, Betano…) verás aquí cuánto entra y sale por cada una.'));
}
function calHtml(){
  if(!calM)calM=today().slice(0,7)+'-01';
  const d=D(),first=parse(calM),y=first.getFullYear(),mo=first.getMonth(),nd=new Date(y,mo+1,0).getDate(),off=(first.getDay()+6)%7,mk=calM.slice(0,7),t=today();
  const inc={},exp={},due={},tk={};let ti=0,te=0,cb=0,cs=0;
  const PP=modeP();(PP?ptxList():d.transactions).forEach(x=>{if(monthKey(x.date)!==mk)return;if(x.type==='ingreso'){inc[x.date]=1;if(x.status!=='Pendiente')ti+=x.amount}else{exp[x.date]=1;if(x.status!=='Pendiente')te+=x.amount}});
  if(!PP)d.clients.forEach(c=>{if(c.nextPay&&c.status!=='Inactivo'&&monthKey(c.nextPay)===mk){due[c.nextPay]=(due[c.nextPay]||0)+1;cb++;cs+=+c.fee||0}});
  tasksOf(PP).forEach(k=>{if(!k.done&&monthKey(k.date)===mk)tk[k.date]=1});
  let cells=DIAS.map(n=>'<span class="ch">'+n+'</span>').join('');
  for(let i=0;i<off;i++)cells+='<span class="cd none"></span>';
  for(let n=1;n<=nd;n++){const ds=mk+'-'+pad(n),dots=(inc[ds]?'<i class="dt in"></i>':'')+(exp[ds]?'<i class="dt out"></i>':'')+(due[ds]?'<i class="dt due"></i>':'')+(tk[ds]?'<i class="dt tk"></i>':'');
    const lab=n+' de '+MESL[mo]+(inc[ds]?', ingresos':'')+(exp[ds]?', egresos':'')+(due[ds]?', cobros programados':'')+(tk[ds]?', tareas':'');
    cells+='<button class="cd'+(ds===t?' today':'')+(ds===ui.day?' sel':'')+'" data-act="calDay" data-v="'+ds+'" aria-label="'+esc(lab)+'"><span>'+n+'</span><span class="dots">'+dots+'</span></button>'}
  return '<div class="calhead"><button class="iconbtn sm" data-act="calNav" data-n="-1" aria-label="Mes anterior">'+ico('chevL')+'</button><b>'+MESL[mo]+' '+y+'</b><button class="iconbtn sm" data-act="calNav" data-n="1" aria-label="Mes siguiente">'+ico('chevR')+'</button><button class="btn sm ghost" data-act="calNav" data-n="0">Hoy</button></div>'
   +'<div class="calgrid">'+cells+'</div>'
   +'<div class="callegend"><span><i class="dt in"></i>Ingresos</span><span><i class="dt out"></i>Egresos</span>'+(PP?'':'<span><i class="dt due"></i>Cobros</span>')+'<span><i class="dt tk"></i>Tareas</span></div>'
   +'<div class="pn-kpis" style="margin-top:14px">'+pnK('Ingresos',cop(ti),'')+pnK('Egresos',cop(te),'')+(PP?'':pnK('Cobros',cb+' · '+cop(cs),''))+'</div><p class="pn-line" style="margin-top:10px">Toca un día para abrirlo en Gestión diaria.</p>';
}
/* 2.5.9 · Agenda del día como panel (PC y móvil) + recordatorios por hora */
function agendaPanel(){
  const P=modeP(),t=today(),TK=tasksOf(P),tasks=TK.filter(x=>x.date===t).sort(taskCmp),over=TK.filter(x=>x.date<t&&!x.done).sort((a,b)=>b.date.localeCompare(a.date)).slice(0,5);
  const dn=tasks.filter(x=>x.done).length,row=x=>'<div class="task'+(x.done?' done':'')+'"><button class="chk" data-act="toggleTask" data-id="'+x.id+'" aria-label="'+(x.done?'Marcar como pendiente':'Marcar como hecha')+'">'+ico('tick')+'</button><div class="tt2" data-act="editTask" data-id="'+x.id+'" role="button" tabindex="0"><span>'+esc(x.text)+'</span>'+(x.date<t?'<small>'+esc(fdate(x.date))+(x.time?' · '+x.time:'')+'</small>':taskSub(x))+'</div><button class="iconbtn sm" data-act="delTask" data-id="'+x.id+'" aria-label="Eliminar tarea">'+ico('trash')+'</button></div>';
  return '<p class="pn-line">'+(P?'Tus notas y tareas personales':'Las tareas del negocio')+' · '+dn+' de '+tasks.length+' hechas hoy</p>'
   +(tasks.length?tasks.map(row).join(''):'<div class="empty" style="padding:14px 0"><b>Sin tareas para hoy</b>Agrega la primera abajo.</div>')
   +(over.length?'<div class="lbl up" style="margin:12px 0 4px">Atrasadas</div>'+over.map(row).join(''):'')
   +'<form class="addtask" data-form="task"><label class="field" aria-label="Nueva tarea">'+ico('plus')+'<input name="text" placeholder="'+(P?'Nueva nota o tarea':'Nueva tarea')+'" autocomplete="off" required maxlength="200"></label>'+timeFld+'<button type="button" class="iconbtn tk-more" data-act="taskMore" aria-label="Agregar nota o archivo" data-tip="Agregar nota o archivo">'+ico('clip')+'</button><button class="btn pri" type="submit">Agregar</button></form>'
   +'<div class="mf" style="margin-top:12px"><button class="btn ghost" data-act="nav" data-v="'+(P?'p-agenda':'agenda')+'">'+ico('calendar')+'Abrir agenda completa</button></div>';
}
const pad2=n=>String(n).padStart(2,'0');
function remAsk(){try{if('Notification' in window&&Notification.permission==='default')Notification.requestPermission()}catch(e){}}
function remCheck(){
  let list;try{const n=new Date(),hm=pad2(n.getHours())+':'+pad2(n.getMinutes()),t=today();list=D().tasks.filter(k=>!k.done&&k.time&&!k.notified&&(k.date<t||(k.date===t&&k.time<=hm)))}catch(e){return}
  if(!list.length)return;
  list.sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));
  list.forEach(k=>{k.notified=1});try{if(list.some(k=>S.tasks.indexOf(k)>=0))save()}catch(e){}
  const k=list[0],msg='⏰ '+k.time+' · '+k.text+(list.length>1?' (+'+(list.length-1)+' más)':'');
  remTarget=k;toast(msg,'Abrir','remOpen');
  try{if('Notification' in window&&Notification.permission==='granted'&&document.hidden)new Notification('EUKO · Recordatorio',{body:k.time+' · '+k.text,tag:'euko-rem'})}catch(e){}
  try{navigator.vibrate&&navigator.vibrate([60,40,60])}catch(e){}
}
let remTarget=null;
setTimeout(remCheck,1800);setInterval(remCheck,30000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)remCheck()});
function panelHtml(p){
  const pre=window.EUKOX&&EUKOX.panelPre&&EUKOX.panelPre[p]?EUKOX.panelPre[p]():'';const body=pre+(window.EUKOX&&EUKOX.panels&&EUKOX.panels[p]?EUKOX.panels[p]():p==='cobros'?cobrosHtml():p==='metas'?metasHtml():p==='respaldo'?respaldoHtml():p==='cuentas'?cuentasHtml():p==='agenda'?agendaPanel():calHtml());
  return '<div data-panel="'+p+'"><div class="mh"><h2>'+PANELS[p].label+'</h2>'+xbtn+'</div>'+body+'</div>';
}
function openPanel(p){
  if(!PANELS[p])return;
  if(PANE()){if(isOpen(ovR)&&curPanel===p){closeOverlay(true,'R');return}}
  else if(ov.classList.contains('open')){if(curPanel===p){closeOverlay(true);return}if(!closeOverlay(false))return}
  if(p==='calendario')calM=today().slice(0,7)+'-01';
  openOverlay(panelHtml(p),true,p);
}
function refreshPanel(){
  const H=PANE()?ovR:ov;if(!curPanel||!isOpen(H))return;
  const w=H.querySelector('[data-panel="'+curPanel+'"]');if(!w)return;
  const a=document.activeElement;if(a&&H.contains(a)&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName))return;
  const h=document.createElement('div');h.innerHTML=panelHtml(curPanel);w.replaceWith(h.firstChild);
}
const icChat='<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 11.5a8.4 8.4 0 0 1-12.3 7.4L3 20.5l1.7-5.5A8.4 8.4 0 1 1 21 11.5z"/></svg>';
function waLink(p){const n=String(p||'').replace(/\D/g,'');if(n.length<7)return '';return 'https://wa.me/'+(n.length===10&&n[0]==='3'?'57'+n:n)}

/* ----- teléfono con código de país, plan y validaciones de cliente ----- */
const CCS=[['CO','Colombia','57',10],['MX','México','52',10],['US','Estados Unidos / Canadá','1',10],['ES','España','34',9],['AR','Argentina','54',10],['CL','Chile','56',9],['PE','Perú','51',9],['EC','Ecuador','593',9],['VE','Venezuela','58',10],['PA','Panamá','507',8],['CR','Costa Rica','506',8],['GT','Guatemala','502',8],['DO','Rep. Dominicana','1809',7],['BR','Brasil','55',11],['UY','Uruguay','598',8],['BO','Bolivia','591',8],['PY','Paraguay','595',9],['GB','Reino Unido','44',10],['FR','Francia','33',9],['IT','Italia','39',10],['PT','Portugal','351',9],['DE','Alemania','49',11]];
const ccOf=d=>CCS.find(x=>x[2]===String(d))||CCS[0];
function phoneParse(p){
  const raw=String(p||'').trim();if(!raw)return {cc:'57',num:''};
  const dg=raw.replace(/\D/g,'');
  if(raw[0]==='+'){const m=CCS.slice().sort((a,b)=>b[2].length-a[2].length).find(x=>dg.indexOf(x[2])===0);if(m)return {cc:m[2],num:dg.slice(m[2].length)}}
  if(dg.length===12&&dg.indexOf('57')===0)return {cc:'57',num:dg.slice(2)};
  return {cc:'57',num:dg.slice(-10)};
}
function phoneGroup(num,max){const n=String(num).replace(/\D/g,'').slice(0,max);return max===10?[n.slice(0,3),n.slice(3,6),n.slice(6)].filter(Boolean).join(' '):n.replace(/(\d{3})(?=\d)/g,'$1 ')}
function phoneField(val){
  const q=phoneParse(val),c=ccOf(q.cc);
  return '<div class="phw full"><label class="fl phc">País<select name="cc">'+CCS.map(x=>'<option value="'+x[2]+'"'+(x[2]===q.cc?' selected':'')+'>'+x[0]+' · +'+x[2]+'</option>').join('')+'</select></label>'
   +'<label class="fl">Teléfono<input name="phone" inputmode="tel" autocomplete="off" value="'+esc(phoneGroup(q.num,c[3]))+'" data-max="'+c[3]+'" placeholder="'+(c[3]===10?'300 000 0000':'0'.repeat(c[3]))+'"></label></div>'
   +'<small class="phh full">'+esc(c[1])+' · '+c[3]+' dígitos</small>';
}
function phoneVal(v){const dg=String(v.phone||'').replace(/\D/g,'');if(!dg)return '';const c=ccOf(v.cc||'57');return '+'+c[2]+' '+phoneGroup(dg,c[3])}
const planOpts=()=>[...new Set(['Básico','Pro','VIP'].concat(D().clients.map(x=>x.plan).filter(Boolean)))];
function planField(cur){
  const pl=planOpts(),has=cur&&pl.indexOf(cur)>=0;
  return '<label class="fl">Plan<select name="plan_sel"><option value="">Sin plan</option>'+pl.map(x=>'<option'+(x===cur?' selected':'')+'>'+esc(x)+'</option>').join('')+'<option value="__other">Otro plan…</option></select></label>'
   +'<label class="fl planx" hidden>Nombre del plan<input name="plan_other" maxlength="40" placeholder="Ej. Premium"></label>'
}
const planVal=v=>v.plan_sel==='__other'?String(v.plan_other||'').trim().slice(0,40):String(v.plan_sel||'');
function fErr(inp,msg){
  const l=inp.closest('label')||inp.parentNode;l.classList.add('has-err');
  let e=l.querySelector(':scope>.ferr');if(!e){e=document.createElement('small');e.className='ferr';e.setAttribute('role','alert');l.appendChild(e)}
  e.textContent=msg;
}
function fOk(inp){const l=inp.closest('label')||inp.parentNode;l.classList.remove('has-err');const e=l.querySelector(':scope>.ferr');if(e)e.remove()}
function checkDates(f,quiet){
  const j=f.querySelector('[name=joined]'),n=f.querySelector('[name=nextPay]');if(!j||!n)return true;
  n.min=j.value||'';
  if(n.value&&j.value&&n.value<j.value){fErr(n,'No puede ser anterior a la fecha de ingreso ('+fdate(j.value)+')');return false}
  fOk(n);return true;
}
function checkPhone(f){
  const ph=f.querySelector('[name=phone]'),cc=f.querySelector('[name=cc]');if(!ph||!cc)return true;
  const dg=ph.value.replace(/\D/g,''),c=ccOf(cc.value);
  if(dg&&dg.length!==c[3]){fErr(ph,c[1]+': el teléfono debe tener '+c[3]+' dígitos'+(dg.length<c[3]?' (faltan '+(c[3]-dg.length)+')':''));return false}
  fOk(ph);return true;
}
function validateClient(f){
  const a=checkPhone(f),b=checkDates(f);
  if(!a||!b){const bad=f.querySelector('.has-err input');if(bad){bad.scrollIntoView({block:'center',behavior:'smooth'});try{bad.focus({preventScroll:true})}catch(e){}}toast(!a?'Revisa el teléfono':'Revisa las fechas');haptic('warn');return false}
  return true;
}
document.addEventListener('input',e=>{
  const t=e.target;if(!t||!t.matches)return;
  if(t.matches('input[name=phone][data-max]')){const mx=+t.dataset.max;t.value=phoneGroup(t.value,mx);fOk(t)}
  if(t.matches('[name=joined],[name=nextPay]')&&t.form)checkDates(t.form,true);
});
document.addEventListener('change',e=>{
  const t=e.target;if(!t||!t.matches)return;
  if(t.matches('select[name=cc]')){const f=t.form||t.closest('form'),ph=f&&f.querySelector('input[name=phone]');if(ph){const c=ccOf(t.value);ph.dataset.max=c[3];ph.value=phoneGroup(ph.value,c[3]);ph.placeholder=c[3]===10?'300 000 0000':'0'.repeat(c[3]);const h=f.querySelector('.phh');if(h)h.textContent=c[1]+' · '+c[3]+' dígitos';fOk(ph)}}
  if(t.matches('select[name=plan_sel]')){const f=t.form||t.closest('form'),x=f&&f.querySelector('.planx');if(x){x.hidden=t.value!=='__other';if(!x.hidden){const i=x.querySelector('input');setTimeout(()=>{try{i.focus()}catch(e){}},50)}}}
  if(t.matches('[name=joined],[name=nextPay]')&&t.form)checkDates(t.form,true);
});

/* ----- soportes en formularios ----- */
let fOwner='',draft=[];const urlCache=new Map();
function thumbHtml(f,isDraft){
  const img=/^image\//.test(f.mime),dr=isDraft?' data-draft="1"':'';
  return '<div class="fthumb" data-act="viewFile" data-id="'+f.id+'"'+dr+' role="button" tabindex="0" aria-label="Ver '+esc(f.name)+'">'+(img?'<img data-fid="'+f.id+'" alt="">':'<div class="pdf">'+ico('doc')+'PDF</div>')
   +'<span class="fk">'+esc(f.kind)+'</span><button type="button" class="fx" data-act="delFile" data-id="'+f.id+'"'+dr+' aria-label="Quitar soporte">'+ico('x')+'</button></div>';
}
function filesInner(kindDef){
  const saved=fOwner?S.files.filter(f=>f.owner===fOwner):[];
  return '<div class="fh"><h3>'+ico('clip')+'Soportes <span class="sub">('+(saved.length+draft.length)+')</span></h3><select class="sel" id="fkind" aria-label="Tipo de soporte">'+FKINDS.map(k=>'<option'+(k===kindDef?' selected':'')+'>'+k+'</option>').join('')+'</select></div>'
   +'<div class="fgrid">'+saved.map(f=>thumbHtml(f,false)).join('')+draft.map(f=>thumbHtml(f,true)).join('')+'<label class="fadd">'+ico('plus')+'<span>Agregar</span><input type="file" id="fileinp" accept="image/*,application/pdf" multiple></label></div>'
   +'<p class="hint">Foto o PDF del comprobante de pago, del pendiente o del crédito.'+(fOwner?' Se guardan al instante en este navegador.':' Se guardan al presionar Guardar.')+'</p>';
}
const noteSec=v=>'<section class="vw-sec fsec nohead tx-note"><label class="fl full">Nota (opcional)<textarea name="note" rows="2" maxlength="240" placeholder="Algo que quieras recordar de este movimiento…">'+esc(v||'')+'</textarea></label></section>';
const filesBox=kindDef=>'<div class="files" id="filesbox" data-kind="'+esc(kindDef)+'">'+filesInner(kindDef)+'</div>';
async function thumbUrl(id,blob){if(urlCache.has(id))return urlCache.get(id);const b=blob||await fget(id);if(!b)return '';const u=URL.createObjectURL(b);urlCache.set(id,u);return u}
function hydrateThumbs(){document.querySelectorAll('#filesbox img[data-fid]').forEach(async im=>{const id=im.dataset.fid,d=draft.find(x=>x.id===id);try{const u=await thumbUrl(id,d&&d.blob);if(u&&im.isConnected)im.src=u}catch(e){}})}
function refreshFiles(){const b=$('#filesbox');if(!b)return;const k=($('#fkind')||{}).value||b.dataset.kind;b.innerHTML=filesInner(k);hydrateThumbs()}
async function addFiles(list){
  list=Array.from(list||[]);if(!list.length)return;
  const key=fOwner,kind=($('#fkind')||{}).value||FKINDS[0];
  let n=0,bad=0,total=(key?S.files.filter(f=>f.owner===key).length:0)+draft.length;
  for(const f of list){
    if(total>=12){toast('Máximo 12 soportes por registro');break}
    const p=await prepFile(f);if(!p){bad++;continue}
    const base=String(f.name||'soporte').replace(/\.[^.]+$/,'').slice(0,60)||'soporte';
    const meta={id:uid(),name:base+'.'+p.ext,mime:p.mime,size:p.blob.size,kind,date:today()};
    if(key){
      try{await fput(meta.id,p.blob);haptic('success')}catch(e){toast('Este navegador no permite guardar archivos');return}
      if(!n)snap();S.files.push(Object.assign(meta,{owner:key}));
    }else draft.push(Object.assign(meta,{blob:p.blob}));
    n++;total++;
  }
  if(n){if(key){save();render(false)}else ovDirty=true}
  refreshFiles();
  if(n&&key)toast('Soporte guardado','Deshacer','undo');
  if(bad)toast(bad+(bad===1?' archivo no se pudo agregar':' archivos no se pudieron agregar')+' (usa fotos o PDF de hasta 4 MB)');
}
async function flushDraft(owner){
  const out=[];
  for(const d of draft){try{await fput(d.id,d.blob);out.push({id:d.id,owner,name:d.name,mime:d.mime,size:d.size,kind:d.kind,date:d.date})}catch(e){toast('No se pudo guardar un soporte en este navegador')}}
  return out;
}
let viewerUrl='';
async function viewFile(id,isDraft){
  const f=isDraft?draft.find(x=>x.id===id):S.files.find(x=>x.id===id);if(!f)return;
  let blob=null;try{blob=isDraft?f.blob:await fget(id)}catch(e){}
  if(!blob&&!isDraft&&window.EUKOCloud&&cloudSession()){toast('Descargando de la nube…');try{if(await EUKOCloud.fetchFile(id))blob=await fget(id)}catch(e){}}
  if(!blob){toast(window.EUKOCloud&&cloudSession()?'Aún no está en la nube. Ábrelo una vez en el dispositivo donde lo subiste.':'No se encontró el archivo en este navegador');return}
  closeViewer();viewerUrl=URL.createObjectURL(blob);
  const v=$('#viewer');
  v.innerHTML='<div class="vbar"><div class="grow"><b>'+esc(f.name)+'</b><small>'+esc(f.kind)+' · '+fdate(f.date)+' · '+fsize(f.size)+'</small></div><a class="iconbtn" href="'+viewerUrl+'" download="'+esc(f.name)+'" aria-label="Descargar">'+ico('download')+'</a><button class="iconbtn" data-act="closeViewer" aria-label="Cerrar">'+ico('x')+'</button></div>'
   +'<div class="vbody">'+(f.mime==='application/pdf'?'<iframe src="'+viewerUrl+'" title="'+esc(f.name)+'"></iframe>':'<img src="'+viewerUrl+'" alt="'+esc(f.name)+'">')+'</div>';
  v.classList.add('open');document.body.classList.add('lock');
}
function closeViewer(){const v=$('#viewer');if(!v||!v.classList.contains('open')){return false}v.classList.remove('open');v.innerHTML='';if(viewerUrl){URL.revokeObjectURL(viewerUrl);viewerUrl=''}if(!ov.classList.contains('open'))document.body.classList.remove('lock');return true}

function ncSecs(){
  const plans=[...new Set(['Básico','Pro','VIP'].concat(D().clients.map(x=>x.plan).filter(Boolean)))];
  return clientSecs(null,true,false,plans).replace(/name="(status|notes|name)"/g,'name="ncl_$1"').replace(/ required/g,'');
}
function clientSecs(c,isNew,demoView,plans){
  c=c||{};
  return ''
  +fsec('Identidad',(demoView?'':'<div class="full">'+photoPicker(c.photo,c.name)+'</div>')
    +'<label class="fl full">Nombre completo<input name="name" required maxlength="80" value="'+esc(c.name)+'" placeholder="Nombre y apellido"></label>'
    +(demoView?'':'<label class="fl">Nombre interno<input name="alias" maxlength="40" value="'+esc(c.alias||'')+'" placeholder="Cómo lo identificas"></label><label class="fl">Código interno<input name="code" maxlength="24" value="'+esc(c.code||(isNew?nextCode():''))+'" placeholder="CL-001"></label>'))
  +fsec('Contacto',phoneField(c.phone)
    +'<label class="fl full">Correo<input name="email" type="email" maxlength="80" value="'+esc(c.email)+'" placeholder="cliente@correo.com"></label>')
  +fsec('Plan y cobro',planField(c.plan||'')
    +'<label class="fl">Cuota mensual (COP)<input name="fee" data-money inputmode="numeric" value="'+(c.fee?group(c.fee):'')+'" placeholder="250.000"></label>'
    +'<label class="fl">Estado<select name="status">'+STATUS_C.map(s=>'<option'+((c.status||'Activo')===s?' selected':'')+'>'+s+'</option>').join('')+'</select></label>'
    +'<label class="fl">Fecha de ingreso<input name="joined" type="date" value="'+(c.joined||today())+'"></label>'
    +'<label class="fl full">Próximo pago<input name="nextPay" type="date" value="'+(c.nextPay||'')+'"></label>'
    +(!demoView&&window.EUKOX&&EUKOX.cobroField?EUKOX.cobroField(c,isNew):'')+entPicker('payEntity',c.payEntity,{label:'Medio de pago habitual del cliente',ph:'Escribe: Nequi, Bancolombia, Daviplata…'}))
  +fsec('Notas','<label class="fl full">Notas<textarea name="notes" maxlength="1000" placeholder="Preferencias, acuerdos, observaciones…">'+esc(c.notes)+'</textarea></label>')
}

function clientCard(c){
  const d=D(),demo=isDemoId(c.id);
  const hist=d.transactions.filter(x=>x.clientId===c.id).sort((a,b)=>b.date.localeCompare(a.date));
  const total=hist.filter(x=>x.type==='ingreso'&&x.status!=='Pendiente').reduce((a,x)=>a+x.amount,0);
  const tel=String(c.phone||'').replace(/[^\d+]/g,''),wa=waLink(c.phone),di=dueInfo(c);
  const row=(k,v)=>v?'<div class="cc-r"><span>'+k+'</span><b>'+v+'</b></div>':'';
  return '<div class="mh"><h2>Ficha del cliente</h2>'+xbtn+'</div>'
  +'<div class="ef-form"><div class="ef"><div class="ccard"><div class="cc-top">'+avHtml(c,'cc-av')+'<div class="cc-nm"><h3>'+esc(c.name)+'</h3>'+(c.alias||c.code?'<small>'+esc([c.alias,c.code].filter(Boolean).join(' · '))+'</small>':'')
  +'<div class="cc-tags">'+statusPill(c.status)+(c.plan?'<span class="pill off">'+esc(c.plan)+'</span>':'')+(c.payEntity?'<span class="cc-ent">'+logoHtml(c.payEntity,18)+esc(entName(c.payEntity))+'</span>':'')+'</div></div></div>'
  +'<div class="cc-act">'
   +'<'+(tel?'a href="tel:'+esc(tel)+'"':'button disabled type="button"')+' class="btn ghost">'+ico('phone')+'Llamar</'+(tel?'a':'button')+'>'
   +'<'+(wa?'a href="'+esc(wa)+'" target="_blank" rel="noopener"':'button disabled type="button"')+' class="btn ghost">'+icChat+'WhatsApp</'+(wa?'a':'button')+'>'
   +'<'+(c.email?'a href="mailto:'+esc(c.email)+'"':'button disabled type="button"')+' class="btn ghost">'+ico('mail')+'Correo</'+(c.email?'a':'button')+'>'
  +'</div>'
  +'<div class="cc-kp"><div><small>Cuota mensual</small><b>'+(c.fee?cop(c.fee):'—')+'</b></div><div><small>Total aportado</small><b>'+cop(total)+'</b></div></div>'
  +'<div class="cc-info">'+row('Teléfono',esc(c.phone||''))+row('Correo',esc(c.email||''))+row('Ingreso',c.joined?fdate(c.joined):'')+row('Próximo pago',c.nextPay?fdate(c.nextPay)+(di&&di.d<=7?' · <i class="'+di.cls+'">'+esc(di.txt)+'</i>':''):'')+(c.notes?'<div class="cc-n"><span>Notas</span><p>'+esc(c.notes)+'</p></div>':'')+'</div>'
  +'</div>'
  +'<div class="hist cc-h"><h3>Movimientos'+(hist.length?' <small>('+hist.length+')</small>':'')+'</h3>'+(hist.length?'<div class="ul">'+hist.slice(0,10).map(x=>'<div class="li"><div class="tico '+(x.type==='ingreso'?'in':'out')+'">'+ico(x.type==='ingreso'?'in':'out')+'</div><div class="grow"><b>'+esc(x.concept||x.category)+'</b><small>'+fdate(x.date)+(x.entity?' · '+esc(entName(x.entity)):'')+'</small></div><span class="amt '+(x.type==='ingreso'?'in':'out')+'">'+cop(x.amount)+'</span>'+statusPill(x.status)+'</div>').join('')+'</div>':'<div class="empty sm"><b>Sin movimientos todavía</b></div>')+'</div></div>'
  +'<div class="mf cc-f"><button type="button" class="btn ghost danger" data-act="delClient" data-id="'+esc(c.id)+'">'+ico('trash')+'Eliminar</button><div class="flex">'
  +(demo?'':'<button type="button" class="btn dark" data-act="payClient" data-id="'+esc(c.id)+'">'+ico('card')+'Registrar pago</button>')
  +'<button type="button" class="btn pri" data-act="editClient" data-id="'+esc(c.id)+'">'+ico('edit')+'Editar</button></div></div></div>';
}
function clientForm(c,demoView){
  const d=D(),isNew=!c;c=c||{};
  const plans=[...new Set(['Básico','Pro','VIP'].concat(d.clients.map(x=>x.plan).filter(Boolean)))];
  const hist=c.id?d.transactions.filter(x=>x.clientId===c.id).sort((a,b)=>b.date.localeCompare(a.date)).slice(0,8):[];
  const tel=String(c.phone||'').replace(/[^\d+]/g,''),wa=waLink(c.phone);
  if(!demoView){fOwner=c.id?'client:'+c.id:'';draft=[]}
  return '<div class="mh"><h2 class="flex" style="gap:12px">'+(c.payEntity?logoHtml(c.payEntity,34):'')+'<span>'+(isNew?'Nuevo cliente':esc(c.name))+'</span></h2>'+xbtn+'</div>'
  +(!isNew&&(tel||wa||c.email)?'<div class="qa">'+(tel?'<a class="btn sm ghost" href="tel:'+esc(tel)+'">'+ico('phone')+'Llamar</a>':'')+(wa?'<a class="btn sm ghost" href="'+esc(wa)+'" target="_blank" rel="noopener">'+icChat+'WhatsApp</a>':'')+(c.email?'<a class="btn sm ghost" href="mailto:'+esc(c.email)+'">'+ico('mail')+'Correo</a>':'')+'</div>':'')
  +(demoView?'<div class="banner" style="margin-bottom:12px"><span><b>Dato de ejemplo.</b> Solo lectura.</span></div>':'')
  +'<form class="ef-form" data-form="'+(demoView?'demo':'client')+'" data-id="'+esc(c.id||'')+'" autocomplete="off"><div class="ef">'
  +clientSecs(c,isNew,demoView,plans)
  +(demoView?'':'<section class="vw-sec fsec nohead">'+filesBox('Comprobante de pago')+'</section>')+'</div>'
  +'<div class="mf">'+(isNew?'<span></span>':'<button type="button" class="btn ghost danger" data-act="delClient" data-id="'+esc(c.id)+'">'+ico('trash')+'Eliminar</button>')
  +'<div class="flex">'+(isNew?'':'<button type="button" class="btn dark" data-act="payClient" data-id="'+esc(c.id)+'">'+ico('card')+'Registrar pago</button>')+'<button class="btn pri" type="submit">Guardar</button></div></div></form>'
  +(hist.length?'<div class="hist"><h3>Historial de movimientos</h3><div class="ul">'+hist.map(x=>'<div class="li"><div class="tico '+(x.type==='ingreso'?'in':'out')+'">'+ico(x.type==='ingreso'?'in':'out')+'</div><div class="grow"><b>'+esc(x.concept||x.category)+'</b><small>'+fdate(x.date)+(x.entity?' · '+esc(entName(x.entity)):'')+'</small></div><span class="amt in">'+cop(x.amount)+'</span>'+statusPill(x.status)+'</div>').join('')+'</div></div>':'');
}
const fsec=(t,inner,cls)=>'<section class="vw-sec fsec '+(cls||'')+'"><h3>'+t+'</h3><div class="fg">'+inner+'</div></section>';
const fhero=o=>'<div class="ef-hero">'+(o.seg?'<div class="seg2 ef-seg" role="group" aria-label="Tipo">'+o.seg+'</div>':'<div class="ef-cap">'+(o.cap||'Monto')+'</div>')
  +'<label class="ef-amt"><span class="cur">$</span><input name="amount" data-money required inputmode="numeric" value="'+(o.amount?group(o.amount):'')+'" placeholder="0" aria-label="Monto en pesos"></label>'
  +'<div class="ef-row"><label class="fl">Fecha<input name="date" type="date" required value="'+esc(o.date||today())+'"></label></div></div>';
function txForm(x,type){
  const d=D(),isNew=!x.id;type=x.type||type||'ingreso';
  const method=x.method||(isNew?'Transferencia':'Efectivo');
  fOwner=x.id?'tx:'+x.id:'';draft=[];
  const kindDef=method==='Crédito'?'Crédito':(x.status==='Pendiente'?'Pendiente por cobrar':'Comprobante de pago');
  const cats=[...new Set(['Membresías','Asesorías','Herramientas','Publicidad','Servicios','Impuestos','Otros'].concat(d.transactions.map(t=>t.category).filter(Boolean)).concat(window.EUKOX&&EUKOX.catNames?EUKOX.catNames('negocio'):[]))];
  const isCred=method==='Crédito',isPay=method==='Transferencia'||method==='Tarjeta';
  const xe=window.EUKOX&&EUKOX.txExtra?EUKOX.txExtra(x):null,xo=xe&&typeof xe==='object'?xe:{acct:xe||'',code:'',nc:''};
  return '<div class="mh"><h2>'+(isNew?'Nuevo movimiento':'Editar movimiento')+'</h2>'+xbtn+'</div>'
  +'<form class="ef-form" data-form="tx" data-id="'+esc(x.id||'')+'" autocomplete="off"><input type="hidden" name="type" value="'+type+'"><input type="hidden" name="method" value="'+method+'"><div class="ef">'
  +fhero({seg:'<button type="button" class="'+(type==='ingreso'?'on in':'')+'" data-act="txType" data-v="ingreso">Ingreso</button><button type="button" class="'+(type==='egreso'?'on out':'')+'" data-act="txType" data-v="egreso">Egreso</button>',amount:x.amount,date:x.date})
  +fsec('Detalles','<label class="fl full">Concepto<input name="concept" maxlength="120" value="'+esc(x.concept)+'" placeholder="Ej. Membresía de octubre"></label>'
    +'<div class="full catq"><label class="fl">Categoría<input name="category" data-catq maxlength="40" value="'+esc(x.category||'')+'" placeholder="Escribe o elige: Membresías, Publicidad…" autocomplete="off"></label><div class="catrow" role="group" aria-label="Categorías">'+cats.map(c=>'<button type="button" class="catchip'+((x.category||'')===c?' on':'')+'" data-act="catChip" data-v="'+esc(c)+'">'+esc(c)+'</button>').join('')+'</div></div>'+xo.nc
    +'<label class="fl full">Cliente (opcional)<select name="clientId"><option value="">Sin cliente</option>'+d.clients.map(c=>'<option value="'+esc(c.id)+'"'+(x.clientId===c.id?' selected':'')+'>'+esc(c.name)+'</option>').join('')+'</select></label>'
    +(isNew?'<div class="full newcli-w"><button type="button" class="catchip addc" data-act="newCli" aria-expanded="false">'+ico('plus')+'Nuevo cliente</button><div class="newcli" hidden><div class="nc-h">Cliente nuevo<button type="button" class="nc-x" data-act="newCli" aria-label="Cancelar">'+ico('x')+'</button></div><div class="nc-secs">'+ncSecs()+'</div></div></div>':''))
  +fsec('Cuenta y estado',xo.acct+'<label class="fl">Estado<select name="status">'+['Completado','Pendiente'].map(s=>'<option'+((x.status||'Completado')===s?' selected':'')+'>'+s+'</option>').join('')+'</select></label>'+xo.code)
  +fsec('Método de pago','<div class="full"><div class="seg4" role="group" aria-label="Método de pago">'+METHODS.map(m=>'<button type="button" class="'+(method===m?'on':'')+'" data-act="method" data-v="'+m+'">'+(m==='Transferencia'?'Transfer.':m)+'</button>').join('')+'</div></div>'
    +'<div class="full" id="payWrap"'+(isPay?'':' hidden')+'>'+entPicker('entity',isPay?x.entity:'',{label:'Banco, billetera o comercio'})+'</div>'
    +'<div class="credit-box full" id="credWrap"'+(isCred?'':' hidden')+'><div class="cb-h">'+ico('card')+'Crédito<span class="pill warn">Casilla de crédito</span></div>'
      +entPicker('credEntity',isCred?x.entity:'',{credit:true,label:'Entidad del crédito',ph:'Escribe: Addi, Sistecrédito, Falabella…'})
      +'<label class="fl">Número de cuotas<input name="installments" inputmode="numeric" maxlength="2" value="'+(x.installments||'')+'" placeholder="Ej. 6"></label></div>')
  +'<section class="vw-sec fsec nohead">'+filesBox(kindDef)+'</section>'+noteSec(x.note)+'</div>'
  +'<div class="mf">'+(isNew?'<span></span>':'<button type="button" class="btn ghost danger" data-act="delTx" data-id="'+esc(x.id)+'">'+ico('trash')+'Eliminar</button>')+'<div class="flex">'+(isNew?'':'<button type="button" class="btn ghost" data-act="expRow" data-k="n" data-id="'+esc(x.id)+'">'+ico('download')+'Comprobante</button>')+(!isNew&&x.type==='ingreso'&&x.status==='Pendiente'?'<button type="button" class="btn dark" data-act="markPaid" data-id="'+esc(x.id)+'">'+ico('tick')+'Marcar cobrado</button>':'')+'<button class="btn pri" type="submit">Guardar</button></div></div></form>';
}
function goalForm(){
  return '<div class="mh"><h2>Meta de ingresos</h2>'+xbtn+'</div><form data-form="goal" autocomplete="off"><label class="fl">Meta mensual (COP)<input name="goal" data-money inputmode="numeric" required value="'+(S.settings.goal?group(S.settings.goal):'')+'" placeholder="8.000.000"></label><div class="mf"><span></span><button class="btn pri" type="submit">Guardar meta</button></div></form>';
}
function taskForm(t){
  const d=D(),isNew=!t.id;fOwner=isNew?'':'task:'+t.id;draft=[];
  return '<div class="mh"><h2>'+(isNew?'Nueva tarea':'Editar tarea')+'</h2>'+xbtn+'</div><form data-form="taskedit" data-id="'+esc(t.id||'')+'" autocomplete="off"><input type="hidden" name="scope" value="'+(t.scope==='personal'?'personal':'')+'"><div class="fg">'
  +'<label class="fl full">Tarea<input name="text" required maxlength="200" value="'+esc(t.text||'')+'"></label>'
  +'<label class="fl">Fecha<input name="date" type="date" required value="'+t.date+'"></label>'
  +'<label class="fl">Hora del recordatorio<input name="time" type="time" value="'+esc(t.time||'')+'"></label>'
  +(t.scope==='personal'?'':'<label class="fl full">Cliente<select name="clientId"><option value="">Sin cliente</option>'+d.clients.map(c=>'<option value="'+esc(c.id)+'"'+(t.clientId===c.id?' selected':'')+'>'+esc(c.name)+'</option>').join('')+'</select></label>')+'</div>'
  +noteSec(t.note).replace('Algo que quieras recordar de este movimiento…','Algo que quieras recordar de esta tarea…')
  +'<section class="vw-sec fsec nohead">'+filesBox('Otro')+'</section>'
  +'<div class="mf">'+(isNew?'<span></span>':'<button type="button" class="btn ghost danger" data-act="delTask" data-id="'+esc(t.id)+'" data-close="1">'+ico('trash')+'Eliminar</button>')+'<button class="btn pri" type="submit">Guardar</button></div></form>';
}
const SFIL=[['todo','Todo'],['clientes','Clientes'],['cuentas','Cuentas'],['mov','Movimientos'],['ing','Ingresos'],['gas','Gastos']];
let sfil='todo';
function searchChips(){return SFIL.map(f=>'<button type="button" class="chip'+(f[0]===sfil?' on':'')+'" data-act="sfil" data-v="'+f[0]+'">'+f[1]+'</button>').join('')}
function searchSheet(){
  sfil='todo';
  return '<div class="mh"><h2>Buscar</h2>'+xbtn+'</div><label class="field" style="max-width:none;margin-bottom:10px">'+ico('search')+'<input id="msq" type="search" placeholder="Cliente, cuenta, teléfono, número o monto" autocomplete="off" inputmode="search"></label><div class="chips sfil" id="msf" role="group" aria-label="Filtros">'+searchChips()+'</div><div id="msr" class="ul"></div>';
}
function searchResults(q){
  q=String(q||'').trim();const ql=q.toLowerCase(),dg=q.replace(/\D/g,''),isNum=!!q&&/^[\d\s.,$+\-()]+$/.test(q)&&dg.length>0;
  const d=D(),F=d.fin||{},em=ql;
  const hit=(arr)=>!ql||arr.some(v=>String(v==null?'':v).toLowerCase().includes(ql));
  const hitN=(arr)=>isNum&&arr.some(v=>{const t=String(v==null?'':v).replace(/\D/g,'');return t&&t.includes(dg)});
  const want=k=>sfil==='todo'||sfil===k;
  const sec=(t,n,h)=>n?'<div class="sr-h">'+t+' <small>'+n+'</small></div>'+h:'';
  let out='';
  if(want('clientes')){
    const l=d.clients.filter(c=>hit([c.name,c.phone,c.plan,c.email,c.alias,c.code,c.status,c.notes])||hitN([c.phone,c.fee])||(isNum&&+dg===c.fee)).sort((a,b)=>a.name.localeCompare(b.name,'es'));
    out+=sec('Clientes',l.length,l.slice(0,q?8:5).map(c=>'<div class="li" data-act="openClient" data-id="'+esc(c.id)+'" tabindex="0">'+avHtml(c)+'<div class="grow"><b>'+esc(c.name)+'</b><small>'+esc(c.plan||'Sin plan')+' · '+esc(c.status)+(c.phone?' · '+esc(c.phone):'')+'</small></div>'+ico('chevR')+'</div>').join(''));
  }
  if(want('cuentas')){
    const l=(F.acc||[]).filter(a=>hit([a.name,a.num,a.llave,a.tipo,a.titular,a.code,a.doc,entName(a.ent)])||hitN([a.num,a.llave,a.doc]));
    out+=sec('Cuentas',l.length,l.slice(0,q?8:5).map(a=>'<div class="li" data-act="editAcc" data-id="'+esc(a.id)+'" tabindex="0"><span class="sr-ic">'+esc(a.ic||'🏦')+'</span><div class="grow"><b>'+esc(a.name)+'</b><small>'+esc([entName(a.ent),a.tipo,a.num?'Nº '+a.num:''].filter(Boolean).join(' · '))+'</small></div>'+ico('chevR')+'</div>').join(''));
  }
  if(want('mov')||want('ing')||want('gas')){
    let l=d.transactions.slice();
    if(sfil==='ing')l=l.filter(x=>x.type==='ingreso');else if(sfil==='gas')l=l.filter(x=>x.type!=='ingreso');
    l=l.filter(x=>hit([x.concept,x.category,entName(x.entity),x.status,x.date,fdate(x.date)])||(isNum&&(+dg===x.amount||(dg.length>=3&&String(x.amount).includes(dg))))).sort((a,b)=>b.date.localeCompare(a.date));
    out+=sec('Movimientos',l.length,l.slice(0,q?10:5).map(x=>'<div class="li" data-act="editTx" data-id="'+esc(x.id)+'" tabindex="0"><div class="tico '+(x.type==='ingreso'?'in':'out')+'">'+ico(x.type==='ingreso'?'in':'out')+'</div><div class="grow"><b>'+esc(x.concept||x.category)+'</b><small>'+fdate(x.date)+' · '+esc(x.category||'')+'</small></div><span class="amt '+(x.type==='ingreso'?'in':'out')+'">'+cop(x.amount)+'</span></div>').join(''));
  }
  if(want('mov')||want('ing')||want('gas')){
    const cn=id=>{const c=(F.cats||[]).find(k=>k.id===id);return c?c.name:''};
    let l=(F.ptx||[]).slice();
    if(sfil==='ing')l=l.filter(x=>x.type==='ingreso');else if(sfil==='gas')l=l.filter(x=>x.type!=='ingreso');
    l=l.filter(x=>hit([x.concept,cn(x.cat),x.status,x.date,fdate(x.date)])||(isNum&&(+dg===x.amount||(dg.length>=3&&String(x.amount).includes(dg))))).sort((a,b)=>b.date.localeCompare(a.date));
    if(q||sfil!=='todo')out+=sec('Personal · gastos e ingresos',l.length,l.slice(0,q?10:5).map(x=>'<div class="li" data-act="editPTx" data-id="'+esc(x.id)+'" tabindex="0"><div class="tico '+(x.type==='ingreso'?'in':'out')+'">'+ico(x.type==='ingreso'?'in':'out')+'</div><div class="grow"><b>'+esc(x.concept||cn(x.cat)||'Movimiento')+'</b><small>'+esc(cn(x.cat))+(x.date?' · '+esc(fdate(x.date)):'')+'</small></div><span class="amt mv '+(x.type==='ingreso'?'in':'')+'">'+(x.type==='ingreso'?'+':'-')+kfmt(x.amount)+'</span></div>').join(''));
  }
  return out||'<div class="empty" style="padding:18px 0"><b>Sin resultados</b>Prueba con otro nombre, número o monto.</div>';
}
/* 2.5.8 · buscador de PC: desplegable con las mismas búsquedas que en móvil (clientes, cuentas, movimientos, personal) */
function gresEl(){let g=document.getElementById('gres');if(!g){g=document.createElement('div');g.id='gres';g.hidden=true;g.setAttribute('role','listbox');document.body.appendChild(g);
  g.addEventListener('click',e=>{if(e.target.closest('[data-act]:not([data-act=sfil])')){gresHide();mSearchClose()}})}return g}
/* 2.5.9 · búsqueda móvil directa: la píldora se vuelve un campo de texto y los resultados salen debajo, sin segundo toque */
function mresShow(q){const w=document.getElementById('msi');if(!w||w.hidden)return;sfil=sfil||'todo';const g=gresEl(),r=w.getBoundingClientRect(),vh=(window.visualViewport?visualViewport.height:innerHeight);
  g.classList.add('m');g.style.left='8px';g.style.right='8px';g.style.width='auto';g.style.top=(r.bottom+8)+'px';g.style.maxHeight=Math.max(160,vh-r.bottom-20)+'px';
  g.innerHTML='<div class="chips sfil" id="gresf">'+searchChips()+'</div><div id="gresr">'+searchResults(q)+'</div>';g.hidden=false}
function mSearchOpen(){const b=$('#searchbtn');if(!b)return;sfil='todo';let w=document.getElementById('msi');
  if(!w){w=document.createElement('label');w.id='msi';w.className='field msi';w.innerHTML=ico('search')+'<input id="msq2" type="search" placeholder="Buscar…" autocomplete="off" inputmode="search" enterkeyhint="search" aria-label="Buscar en todo"><button type="button" class="iconbtn sm" data-act="msiClose" aria-label="Cerrar búsqueda">'+ico('x')+'</button>';document.body.appendChild(w)}
  const r=b.getBoundingClientRect();w.style.left=r.left+'px';w.style.top=r.top+'px';w.style.width=r.width+'px';w.style.height=r.height+'px';w.hidden=false;
  const i=w.querySelector('input');i.value='';i.focus();mresShow('')}
function mSearchClose(){const w=document.getElementById('msi');if(w)w.hidden=true;gresHide();const g=document.getElementById('gres');if(g)g.classList.remove('m')}
document.addEventListener('pointerdown',e=>{const w=document.getElementById('msi');if(w&&!w.hidden&&!e.target.closest('#msi,#gres,#searchbtn'))mSearchClose()},true);
document.addEventListener('keydown',e=>{if(e.key==='Escape')mSearchClose()},true);
function gresHide(){const g=document.getElementById('gres');if(g)g.hidden=true}
function gresShow(q){const inp=$('#gsearch');if(!inp||matchMedia('(max-width:700px)').matches)return;const g=gresEl(),r=inp.closest('label').getBoundingClientRect();g.classList.remove('m');g.style.right='auto';g.style.maxHeight='';
  g.style.left=Math.max(12,r.left)+'px';g.style.top=(r.bottom+8)+'px';g.style.width=Math.min(560,Math.max(r.width,420))+'px';
  g.innerHTML='<div class="chips sfil" id="gresf">'+searchChips()+'</div><div id="gresr">'+searchResults(q)+'</div>';g.hidden=false}
document.addEventListener('pointerdown',e=>{const g=document.getElementById('gres');if(g&&!g.hidden&&!e.target.closest('#gres,.gsearch'))gresHide()},true);
document.addEventListener('keydown',e=>{if(e.key==='Escape')gresHide()},true);
document.addEventListener('focusin',e=>{if(e.target&&e.target.id==='gsearch'&&e.target.value.trim())gresShow(e.target.value)});

/* ajustes y respaldo */
let pendingImport=null,pendingData={};
function swSettings(){
  const sel=(k,opts,v)=>'<select class="swsel" data-swc="'+k+'" aria-label="'+k+'">'+Object.keys(opts).map(o=>'<option value="'+o+'"'+(o===v?' selected':'')+'>'+(opts[o].n||opts[o])+'</option>').join('')+'</select>';
  const tg=(k,t,v)=>'<button type="button" class="btn ghost" data-act="swTog" data-k="'+k+'">'+t+': '+(v?'activado':'desactivado')+'</button>';
  const side=(k,t,c)=>'<div class="swcfg"><b>'+t+'</b><label>Acción'+sel(k+'.act',{del:SW_ACT.del,pin:SW_ACT.pin,edit:SW_ACT.edit,off:SW_ACT.off},c.act)+'</label><label>Efecto'+sel(k+'.fx',SW_FX,c.fx)+'</label></div>';
  return '<div class="setsec" id="swbox"><h3>Gestos al deslizar</h3><p>Desliza una fila (movimientos, clientes, tareas) para actuar rápido. Elige qué acción y qué efecto va a cada lado: Card swipe, Swipe to pin, Peel hint o Liquid delete. En PC funciona arrastrando con el mouse o con dos dedos en el panel táctil.</p>'
   +side('l','Deslizar a la izquierda',SWC.l)+side('r','Deslizar a la derecha',SWC.r)
   +'<div class="setrow">'+tg('on','Gestos',SWC.on)+tg('pc','En PC',SWC.pc)+tg('hint','Pista al abrir',SWC.hint)+'<button type="button" class="btn ghost" data-act="swTry">Probar gesto</button></div>'
   +'</div>';
}
function pzBehHtml(){
  const vol=tcVol(),hd=barOn('euko-hdd');
  return '<h3>Comportamiento</h3><div class="setrow"><button type="button" class="btn ghost" data-act="pzBar" data-v="dock">'+ico('chevD')+'Barra inferior: '+(hd?'se oculta al desplazar':'siempre visible')+'</button><button type="button" class="btn ghost" data-act="pzVol">'+ico('chart')+'Gráficas: '+(vol?'con barras de volumen':'solo velas')+'</button></div>';
}
/* ===== inicio personalizable: orden y visibilidad de los widgets (por modo, en este dispositivo) ===== */
const HOMEV={negocio:'resumen',personal:'p-resumen',global:'g-resumen'};
const hwView=()=>HOMEV[document.documentElement.getAttribute('data-mode')||'negocio']||'resumen';
const hwKey=v=>'euko-home-'+v;
function hwLoad(v){try{const o=JSON.parse(localStorage.getItem(hwKey(v))||'null');return o&&typeof o==='object'?{o:Array.isArray(o.o)?o.o:[],h:Array.isArray(o.h)?o.h:[]}:{o:[],h:[]}}catch(e){return {o:[],h:[]}}}
function hwSaveS(v,st){try{if(!st.o.length&&!st.h.length)localStorage.removeItem(hwKey(v));else localStorage.setItem(hwKey(v),JSON.stringify(st))}catch(e){}}
function hwKeyOf(el,i){
  if(el.classList.contains('kpis'))return {k:'kpis',l:'Saldo, ingresos y gastos'};
  const t=el.querySelector('.ct,.lbl,h2,h3');let l=t?t.textContent.replace(/\s+/g,' ').trim():'';
  if(!l)l='Widget '+(i+1);
  l=l.slice(0,42);
  return {k:l.toLowerCase().replace(/[^a-z0-9áéíóúñ]+/g,'-').replace(/^-|-$/g,'')||('w'+i),l};
}
function hwItems(g){return [...g.children].filter(e=>e.nodeType===1).map((e,i)=>Object.assign({el:e},hwKeyOf(e,i)))}
function hwOrdered(items,st){
  const m=new Map(items.map(x=>[x.k,x])),out=[];st.o.forEach(k=>{if(m.has(k)){out.push(m.get(k));m.delete(k)}});items.forEach(x=>{if(m.has(x.k))out.push(x)});return out;
}
function applyHome(root){
  const v=ui.view;if(!Object.values(HOMEV).includes(v))return;
  const g=(root||$('#view')).querySelector('.grid');if(!g)return;
  const st=hwLoad(v),items=hwItems(g),has=st.o.length||st.h.length;
  g.classList.toggle('hcust',!!has);
  const ord=hwOrdered(items,st);
  ord.forEach((x,i)=>{x.el.style.order=has?String(i):'';x.el.classList.toggle('hw-off',st.h.includes(x.k))});
}
function hwList(v){
  const t=document.createElement('template');try{t.innerHTML=V[v]()}catch(e){return []}
  const g=t.content.querySelector('.grid');if(!g)return [];const st=hwLoad(v);
  return hwOrdered(hwItems(g),st).map(x=>({k:x.k,l:x.l,off:st.h.includes(x.k)}));
}
function hwEditHtml(){
  const v=hwView(),md=document.documentElement.getAttribute('data-mode')||'negocio',mn={negocio:'Negocio',personal:'Personal',global:'Global'}[md]||'',L=hwList(v);
  const row=(x,i)=>'<div class="dkr'+(x.off?' off':'')+'" data-k="'+x.k+'">'+'<span class="dkg" data-drag role="button" tabindex="0" aria-label="Arrastrar para reordenar" aria-roledescription="asa para reordenar"><svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><circle cx="9" cy="6" r="1.6"/><circle cx="15" cy="6" r="1.6"/><circle cx="9" cy="12" r="1.6"/><circle cx="15" cy="12" r="1.6"/><circle cx="9" cy="18" r="1.6"/><circle cx="15" cy="18" r="1.6"/></svg></span>'+'<span class="dkl"><b>'+esc(x.l)+'</b><small>'+(x.off?'Oculto':'Visible')+'</small></span><span class="dkb"><button type="button" class="iconbtn sm" data-act="hwTog" data-k="'+x.k+'" aria-label="'+(x.off?'Mostrar':'Ocultar')+'">'+ico(x.off?'eyeOff':'eye')+'</button></span></div>';
  return '<h3>Inicio · '+mn+'</h3><p>Ordena los widgets de tu pantalla de inicio y oculta los que no uses. Cada modo guarda el suyo.</p><div class="dklist">'+L.map(row).join('')+'</div><div class="setrow" style="margin-top:12px"><button type="button" class="btn ghost" data-act="hwReset">Restablecer inicio</button></div>';
}
function hwChange(fn){const v=hwView(),L=hwList(v),st={o:L.map(x=>x.k),h:L.filter(x=>x.off).map(x=>x.k)};fn(st);hwSaveS(v,st);if(ui.view===v)applyHome();const b=$('#hwedit');if(b)b.innerHTML=hwEditHtml()}
function personalForm(){
  return '<div class="mh"><h2>Personalización</h2>'+xbtn+'</div>'
  +'<div class="setsec" id="hwedit">'+hwEditHtml()+'</div>'
  +'<div class="setsec" id="dkedit">'+dkEditHtml()+'</div>'
  +'<div class="setsec" id="pzbeh">'+pzBehHtml()+'</div>'
  +'<div class="setsec"><h3>Apariencia</h3><p>Elige el tema y la tipografía de todo el panel.</p><div class="thmenu thin open" id="setthm">'+themeMenuHtml()+'</div></div>'
  +'<div class="setsec"><h3>Barra lateral (PC)</h3><p>Mantén pulsado cualquier botón de la barra lateral y arrástralo para cambiarlo de lugar. El orden se guarda en este dispositivo.</p><div class="setrow"><button type="button" class="btn ghost" data-act="railReset">Restablecer orden</button></div></div>';
}
function settingsForm(){
  const fs=S.files.reduce((a,f)=>a+(f.size||0),0),n=S.clients.length+' clientes · '+S.transactions.length+' movimientos · '+S.tasks.length+' tareas · '+S.files.length+' soportes'+(S.files.length?' ('+fsize(fs)+')':'');
  let size='';try{size=Math.max(1,Math.round(snapshotJSON().length/1024))+' KB'}catch(e){}
  let hasBak=false;try{hasBak=!!localStorage.getItem(LSB)}catch(e){}
  const wasDemo=S.settings.hideDemo&&!S.clients.length&&!S.transactions.length&&!S.tasks.length;
  return '<div class="mh"><h2>Configuración</h2>'+xbtn+'</div>'
  +(meta.noStorage||meta.saveErr?'<div class="banner"><span><b>Atención.</b> Este navegador no está guardando los datos (¿modo privado o sin espacio?). Descarga un respaldo para no perderlos.</span></div>':'')
  +'<div class="setsec"><h3>Personalización</h3><p>Barra inferior, tema, tipografía y comportamiento del panel.</p><div class="setrow"><button class="btn ghost" data-act="personal">'+ico('palette')+'Abrir personalización</button></div></div>'
  +'<div class="setsec"><h3>Valores en pantalla</h3><p>Oculta los montos cuando alguien más esté mirando tu pantalla. Los porcentajes siguen visibles.</p><div class="setrow"><button class="btn ghost" data-act="hide" data-hidebtn>'+ico(HIDE?'eyeOff':'eye')+(HIDE?'Mostrar valores':'Ocultar valores')+'</button></div></div>'
  +'<div class="setsec"><h3>Meta de ingresos</h3><p>Meta mensual actual: <b class="num">'+cop(S.settings.goal||0)+'</b></p><div class="setrow"><button class="btn ghost" data-act="editGoal">'+ico('target')+'Cambiar meta</button></div></div>'
  +'<div class="setsec" id="cloudbox">'+cloudBoxInner()+'</div>'
  +swSettings()
  +'<div class="setsec"><h3>Respuesta háptica</h3><p>Vibración leve al tocar botones, menús, casillas y al mover las gráficas (celulares compatibles).</p><div class="setrow"><button class="btn ghost" data-act="haptic">'+(HAP?'Activada · toca para desactivar':'Desactivada · toca para activar')+'</button></div></div>'
  +'<div class="setsec"><h3>Respaldo de tus datos</h3><p>Tus datos se guardan en este navegador ('+n+(size?' · '+size:'')+'). Descarga un respaldo con frecuencia (incluye los comprobantes) y úsalo para llevarlos a otro dispositivo.</p>'
  +'<div class="setrow"><button class="btn pri" data-act="exportJson">'+ico('download')+'Descargar respaldo (.json)</button><label class="btn ghost" style="cursor:pointer">'+ico('upload')+'Restaurar desde archivo<input type="file" id="impfile" accept=".json,application/json" class="vh"></label></div>'
  +'<div class="setrow" style="margin-top:8px"><button class="btn ghost" data-act="export" data-k="all">'+ico('download')+'Exportar todo a CSV</button>'+'<button class="btn ghost" data-act="panel" data-p="respaldo">'+ico('save')+'Exportar / respaldo</button>'+(hasBak?'<button class="btn ghost" data-act="restoreBak">Recuperar copia automática</button>':'')+'</div><div id="impres"></div></div>'
  +(wasDemo?'<div class="setsec"><h3>Datos de ejemplo</h3><p>Los ocultaste. Puedes volver a mostrarlos mientras no tengas datos propios.</p><div class="setrow"><button class="btn ghost" data-act="showDemo">Mostrar ejemplos</button></div></div>':'')
  +'<div class="setsec demosec"><h3>Modo demo'+(DEMO_ON?' <span class="pill">Activo</span>':'')+'</h3>'+(DEMO_ON
    ?'<p>Estás viendo datos inventados de Negocio, Personal y Global. Lo que cambies aquí no afecta tus datos reales y no se sincroniza con la nube.</p><div class="setrow"><button class="btn pri" data-act="demoExit">Salir del modo demo</button><button class="btn ghost" data-act="demoReset">Regenerar datos demo</button></div>'
    :'<p>Carga un montón de datos inventados (clientes, ingresos, gastos, cuentas, tarjetas y metas) en Negocio, Personal y Global para mostrar el panel a otras personas. Tus datos reales no se tocan ni se sincronizan con la nube mientras esté activo.</p><div class="setrow"><button class="btn ghost" data-act="demoStart">Activar modo demo</button></div>')+'</div>'
  +'<div class="setsec"><h3>Zona de cuidado</h3><p>Borra todos los clientes, movimientos y tareas de este navegador. Puedes deshacerlo justo después.</p><div class="setrow"><button class="btn ghost danger" data-act="wipe">'+ico('trash')+'Borrar todos los datos</button></div></div>';
}
function importSummary(p){
  const total=p.clients.length+p.transactions.length+p.tasks.length+p.files.length;
  if(!total)return '<div class="impbox">El archivo no contiene datos válidos.</div>';
  return '<div class="impbox"><b>Archivo listo</b><br>'+p.clients.length+' clientes · '+p.transactions.length+' movimientos · '+p.tasks.length+' tareas · '+p.files.length+' soportes<div class="setrow" style="margin-top:12px"><button class="btn pri" data-act="importMerge">Combinar con mis datos</button><button class="btn ghost danger" data-act="importReplace">Reemplazar todo</button></div></div>';
}

/* ===== exportar ===== */
function download(name,mime,text){
  try{const b=new Blob([text],{type:mime});const u=URL.createObjectURL(b);const a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),5000);return true}catch(e){console.error(e);return false}
}
const csvCell=v=>{if(typeof v==='number')return String(v);v=String(v==null?'':v);if(/^[=+\-@\t\r]/.test(v))v="'"+v;return '"'+v.replace(/"/g,'""')+'"'};
function exportCsv(kind){
  const d=D(),rows=[];
  const cl=list=>[['Nombre','Teléfono','Correo','Plan','Cuota','Estado','Ingreso','Próximo pago','Medio de pago','Notas']].concat(list.map(c=>[c.name,c.phone,c.email,c.plan,c.fee,c.status,c.joined,c.nextPay,c.payEntity?entName(c.payEntity):'',c.notes]));
  const tx=list=>[['Fecha','Tipo','Concepto','Categoría','Cliente','Monto','Estado','Método','Entidad','Cuotas']].concat(list.map(x=>[x.date,x.type,x.concept,x.category,cname(x.clientId),x.amount,x.status,x.method||'',x.entity?entName(x.entity):'',x.installments||'']));
  let name='euko-datos';
  if(kind==='clients'||kind==='clientsAll'){rows.push(...cl(kind==='clients'?filtClients():d.clients));name='euko-clientes'}
  else if(kind==='tx'||kind==='txAll'){rows.push(...tx(kind==='tx'?filtTx():d.transactions.slice().sort((a,b)=>b.date.localeCompare(a.date))));name='euko-movimientos'}
  else if(kind==='report'){const ms=totals(monthKeys(ui.period));rows.push(['Mes','Ingresos','Egresos','Utilidad','Margen %']);ms.forEach(m=>rows.push([mlong(m.key),m.inc,m.exp,m.inc-m.exp,m.inc?Math.round((m.inc-m.exp)/m.inc*100):0]));name='euko-reporte'}
  else{rows.push(['CLIENTES'],...cl(d.clients),[],['MOVIMIENTOS'],...tx(d.transactions.slice().sort((a,b)=>b.date.localeCompare(a.date))),[],['TAREAS'],['Fecha','Tarea','Hecha','Cliente'],...d.tasks.map(t=>[t.date,t.text,t.done?'Sí':'No',cname(t.clientId)]))}
  if(rows.length<=1&&kind!=='report'){toast('No hay datos para exportar');return}
  const ok=download(name+'-'+today()+'.csv','text/csv;charset=utf-8','﻿'+rows.map(r=>r.map(csvCell).join(';')).join('\r\n'));
  toast(ok?'Archivo descargado':'No se pudo descargar el archivo');
}
async function exportJson(){
  toast('Preparando respaldo…');
  const files=[];
  for(const f of S.files){try{const b=await fget(f.id);if(b)files.push(Object.assign({},f,{data:await blobToDataUrl(b)}))}catch(e){}}
  const ok=download('euko-respaldo-'+today()+'.json','application/json',JSON.stringify({app:'euko',version:2,exportedAt:new Date().toISOString(),data:{clients:S.clients,transactions:S.transactions,tasks:S.tasks,files,settings:S.settings,fin:S.fin}}));
  if(ok){try{localStorage.setItem(LB,today())}catch(e){}navUI();if(curPanel==='respaldo')refreshPanel()}
  toast(ok?'Respaldo descargado'+(files.length?' con '+files.length+' soportes':'')+'. Guárdalo en un lugar seguro':'No se pudo descargar el respaldo');
}
async function putImportBlob(id){const u=pendingData[id];if(!u)return false;const b=dataUrlToBlob(u);if(!b)return false;try{await fput(id,b);return true}catch(e){return false}}
function readFile(f){return f.text?f.text():new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=rej;r.readAsText(f)})}

/* ===== acciones ===== */
const guardDemo=()=>{if(demoOn()){toast('Son datos de ejemplo. Registra tu primer dato para empezar con los tuyos.');return true}return false};
function closeQuick(){const q=$('#quick'),b=$('#plusbtn');if(q){q.classList.remove('open');b&&b.classList.remove('open');b&&b.setAttribute('aria-expanded','false')}}
function nextPayFor(c){const t=today();return addMonths(c.nextPay&&c.nextPay>t?c.nextPay:t,1)}
const ACT={
  nav:el=>{closeQuick();show(el.dataset.v)},
  tcVer:el=>{const id=el.dataset.id,st=TC[id],b=st&&st.bk&&st.bk[+el.dataset.i];if(!b)return;let f=b.s,t=b.e,dow='';
    if(st.wd){dow=String(b.w);const ks=(st.keys||[]).slice().sort();if(ks.length&&ks[0].length>7){f=ks[0];t=ks[ks.length-1]}else if(ks.length){f=ks[0]+'-01';const L=ks[ks.length-1].split('-');t=ks[ks.length-1]+'-'+String(new Date(+L[0],+L[1],0).getDate()).padStart(2,'0')}else{f='';t=''}}
    tcBigClose();
    if(st.scope==='negocio'||!IXT||!IXT.fxRange){resetFilters();ui.txFrom=f;ui.txTo=t;ui.txDow=dow;closeOverlay(true);if(ui.view==='movimientos')render(false);else show('movimientos');window.scrollTo(0,0);return}
    closeOverlay(true);IXT.fxRange(st.scope,f,t,dow)},
  drill:el=>{let f={};try{f=JSON.parse(el.dataset.f||'{}')}catch(e){}resetFilters();Object.assign(ui,f);closeOverlay(true);show(el.dataset.v)},
  set:el=>{ui[el.dataset.k]=el.dataset.v;ui.lim={c:30,t:30};render(false)},
  setNum:el=>{ui[el.dataset.k]=+el.dataset.v;saveUi();render(true)},
  setDay:el=>{if(isDate(el.dataset.v)){ui.day=el.dataset.v;render(false)}},
  more:el=>{ui.lim[el.dataset.k]+=30;ui.view==='clientes'?refreshClients():refreshTx()},
  clearF:el=>{if(el.dataset.k==='txRange'){ui.txFrom='';ui.txTo='';render(false);return}if(el.dataset.k==='txDow'){ui.txDow='';render(false);return}ui[el.dataset.k]=el.dataset.k==='clientQ'||el.dataset.k==='txQ'?'':'todos';const q=$('#clientQ')||$('#txQ');if(q&&(el.dataset.k==='clientQ'||el.dataset.k==='txQ'))q.value='';render(false)},
  clearAll:()=>{resetFilters();render(false)},
  theme:()=>themeMenu(),
  pickFont:el=>{try{localStorage.setItem('euko-font',el.dataset.v)}catch(e){}applyFont(el.dataset.v);thmRefresh();haptic('nav')},
  toggleBar:el=>{const k=el.dataset.v==='dock'?'euko-hdd':'euko-hdt';let on=barOn(k);try{localStorage.setItem(k,on?'0':'1')}catch(e){}if(on)document.documentElement.classList.remove(k==='euko-hdd'?'hd-dock':'hd-top');toast((k==='euko-hdd'?'Barra inferior':'Barra superior')+(on?': siempre visible':': se oculta al desplazar'))},
  pickTheme:el=>{pickTheme(el.dataset.v);thmRefresh();haptic('nav');setTimeout(()=>themeMenu(false),260)},
  hide:()=>{HIDE=!HIDE;try{localStorage.setItem('euko-hide',HIDE?'1':'0')}catch(e){}applyHide();navUI();document.querySelectorAll('[data-hidebtn]').forEach(b=>{b.innerHTML=ico(HIDE?'eyeOff':'eye')+(HIDE?'Mostrar valores':'Ocultar valores')});toast(HIDE?'Valores ocultos. Los porcentajes siguen visibles':'Valores visibles')},
  close:()=>{if(!closeOverlay(false))return},
  reload:()=>location.reload(),
  print:()=>window.print(),
  undo:()=>doUndo(),
  quick:()=>{const q=$('#quick'),b=$('#plusbtn');const o=!q.classList.contains('open');q.classList.toggle('open',o);b.classList.toggle('open',o);b.setAttribute('aria-expanded',o)},
  hwUp:el=>hwChange(st=>{const i=st.o.indexOf(el.dataset.k);if(i>0){[st.o[i-1],st.o[i]]=[st.o[i],st.o[i-1]]}}),
  hwDn:el=>hwChange(st=>{const i=st.o.indexOf(el.dataset.k);if(i>=0&&i<st.o.length-1){[st.o[i+1],st.o[i]]=[st.o[i],st.o[i+1]]}}),
  hwTog:el=>hwChange(st=>{const k=el.dataset.k,i=st.h.indexOf(k);if(i>=0)st.h.splice(i,1);else st.h.push(k)}),
  hwReset:()=>{try{localStorage.removeItem(hwKey(hwView()))}catch(e){}if(ui.view===hwView())applyHome();const b=$('#hwedit');if(b)b.innerHTML=hwEditHtml();toast('Inicio restablecido')},
  personal:()=>{closeQuick();if(PANE()&&isOpen(ovR)&&!curPanel&&$('#dkedit')){closeOverlay(true,'R');return}openOverlay(personalForm(),true,'','R')},
  pzGpu:()=>{const on=!(window.__sgpu&&window.__sgpu());try{localStorage.setItem('euko-sgpu',on?'1':'0')}catch(e){}document.documentElement.classList.toggle('sgpu',on);if(!on)document.dispatchEvent(new Event('euko-lgx'));else document.documentElement.classList.remove('lgx');const b=$('#pzbeh');if(b)b.innerHTML=pzBehHtml();toast(on?'Modo compatible activado':'Modo compatible desactivado')},
  pzBar:el=>{ACT.toggleBar(el);const b=$('#pzbeh');if(b)b.innerHTML=pzBehHtml()},
  pzVol:()=>{ACT.toggleVol();const b=$('#pzbeh');if(b)b.innerHTML=pzBehHtml()},
  dkUp:el=>{const a=dkItems().map(x=>x.k),i=a.indexOf(el.dataset.k);if(i>0){[a[i-1],a[i]]=[a[i],a[i-1]];dkSave(a)}},
  dkDn:el=>{const a=dkItems().map(x=>x.k),i=a.indexOf(el.dataset.k);if(i>=0&&i<a.length-1){[a[i+1],a[i]]=[a[i],a[i+1]];dkSave(a)}},
  dkDel:el=>{const a=dkItems().map(x=>x.k);if(a.length<=DK_MIN)return;dkSave(a.filter(k=>k!==el.dataset.k))},
  dkAdd:el=>{const a=dkItems().map(x=>x.k);if(a.length>=DK_MAX||a.includes(el.dataset.k))return;a.push(el.dataset.k);dkSave(a)},
  dkReset:()=>{try{localStorage.removeItem(dkKey())}catch(e){}dkSave(dkCatalog().filter(x=>x.t==='v').map(x=>x.k));try{localStorage.removeItem(dkKey())}catch(e){}toast('Barra inferior restablecida')},
  settings:()=>{closeQuick();if(PANE()&&isOpen(ovR)&&!curPanel&&!$('#dkedit')){closeOverlay(true,'R');return}openOverlay(settingsForm(),true,'','R')},
  panel:el=>{closeQuick();openPanel(el.dataset.p)},
  remOpen:()=>{const k=remTarget;if(!k)return;const P=k.scope==='personal';ui.day=k.date;const v=P?'p-agenda':'agenda';if(window.EUKOX&&EUKOX.viewMode)EUKOX.viewMode(v);show(v)},
  syncChoice:el=>{const f=pendingChoice;pendingChoice=null;ovCloseCb=null;closeOverlay(true);if(f)f(el.dataset.v)},
  cloudNow:()=>{if(window.EUKOCloud)EUKOCloud.syncNow();toast('Sincronizando…')},
  photoClear:el=>{const p=el.closest('.phpick');if(!p)return;p.querySelector('[name=photo]').value='';const pv=p.querySelector('.phprev');pv.textContent=pv.dataset.ini||'?';ovDirty=true},
  haptic:el=>{HAP=!HAP;try{localStorage.setItem('euko-haptic',HAP?'1':'0')}catch(e){}el.textContent=HAP?'Activada · toca para desactivar':'Desactivada · toca para activar';if(HAP){lastHap=0;haptic('success')}},
  calNav:el=>{const n=+el.dataset.n;calM=n?addMonths(calM||today().slice(0,7)+'-01',n):today().slice(0,7)+'-01';refreshPanel()},
  calDay:el=>{if(!isDate(el.dataset.v))return;closeOverlay(true);ui.day=el.dataset.v;show(modeP()?'p-agenda':'agenda')},
  sfil:el=>{sfil=el.dataset.v||'todo';const f=$('#msf');if(f)f.innerHTML=searchChips();const r=$('#msr'),i=$('#msq');if(r)r.innerHTML=searchResults(i?i.value:'');const gf=$('#gresf');if(gf){gf.innerHTML=searchChips();const gi=$('#msq2')||$('#gsearch'),gr=$('#gresr');if(gr)gr.innerHTML=searchResults(gi?gi.value:'')}},
  searchm:()=>mSearchOpen(),
  msiClose:()=>mSearchClose(),
  addClient:()=>{closeQuick();openOverlay(clientForm(null),true)},
  openClient:el=>{const c=D().clients.find(x=>x.id===el.dataset.id);if(!c){toast('No se encontró el cliente');return}closeOverlay(true);openOverlay(clientCard(c),true)},
  editClient:el=>{const c=D().clients.find(x=>x.id===el.dataset.id);if(!c){toast('No se encontró el cliente');return}closeOverlay(true);openOverlay(clientForm(c,isDemoId(c.id)),true)},
  addTx:el=>{closeQuick();openOverlay(txForm({},el.dataset.type))},
  editTx:el=>{const x=D().transactions.find(t=>t.id===el.dataset.id);if(x){if(guardDemo())return;openOverlay(txForm(x))}},
  txType:el=>{const f=el.closest('form');f.elements.type.value=el.dataset.v;f.querySelectorAll('.seg2 button').forEach(b=>{b.className=b.dataset.v===el.dataset.v?'on '+(b.dataset.v==='ingreso'?'in':'out'):''});ovDirty=true},
  editGoal:()=>{if(guardDemo())return;closeOverlay(true);openOverlay(goalForm())},
  catChip:el=>{const f=el.closest('.catq'),i=f.querySelector('[data-catq]');i.value=el.dataset.v;f.querySelectorAll('.catchip').forEach(b=>b.classList.toggle('on',b===el));i.dispatchEvent(new Event('input',{bubbles:true}));haptic('tap')},
  newCli:el=>{const w=el.closest('.newcli-w'),box=w.querySelector('.newcli'),btn=w.querySelector('.addc'),open=box.hidden;box.hidden=!open;btn.setAttribute('aria-expanded',open?'true':'false');btn.classList.toggle('on',open);
    const sel=w.parentNode.querySelector('select[name=clientId]');if(open){if(sel){sel.value='';sel.dispatchEvent(new Event('change',{bubbles:true}))}box.classList.remove('in');void box.offsetWidth;box.classList.add('in');const i=box.querySelector('[name=ncl_name]');if(i)setTimeout(()=>i.focus({preventScroll:false}),60)}else{box.querySelectorAll('input[name=ncl_name]').forEach(i=>i.value='')}haptic('tap')},
  demoStart:()=>{try{localStorage.setItem('euko-demo','1')}catch(e){toast('No se pudo activar el modo demo');return}toast('Activando modo demo…');setTimeout(()=>location.reload(),350)},
  demoExit:()=>{try{localStorage.removeItem('euko-demo')}catch(e){}toast('Volviendo a tus datos…');setTimeout(()=>location.reload(),350)},
  demoReset:()=>{try{localStorage.removeItem(LS);localStorage.removeItem(LSB)}catch(e){}toast('Regenerando datos demo…');setTimeout(()=>location.reload(),350)},
  hideDemo:()=>{snap();S.settings.hideDemo=true;commit('Ejemplos ocultos',true)},
  showDemo:()=>{S.settings.hideDemo=false;save();closeOverlay(true);render(false);toast('Ejemplos visibles')},
  toggleTask:el=>{if(guardDemo())return;const t=S.tasks.find(x=>x.id===el.dataset.id);if(t){snap();t.done=!t.done;commit('')}},
  swTog:el=>{const k=el.dataset.k;SWC[k]=!SWC[k];swSave();const b=$('#swbox');if(b){const t=b.querySelector('.setrow');if(t)b.outerHTML=swSettings()}haptic('tap')},
  moreTop:()=>{if(PANE()){moreMenu();return}openWork()},
  wkMode:el=>{window.__euWork=1;try{ACT.setMode(el)}finally{window.__euWork=0}refreshWork()},
  wkGo:el=>{const t=document.querySelector(el.dataset.t),m=t&&t.closest('.modal');if(t&&m)m.scrollTo({top:t.offsetTop-m.offsetTop-6,behavior:'smooth'})},
  logoTop:()=>window.__topToggle&&window.__topToggle(),
  railReset:()=>{try{localStorage.removeItem(RKEY)}catch(e){}buildNav();navUI();toast('Orden de la barra restablecido')},
  swTry:()=>{if(!PANE())closeOverlay(true);setTimeout(()=>{swHint(true)},PANE()?80:520)},
  taskMore:el=>{if(guardDemo())return;const f=el.closest('form');const g=n=>f&&f.querySelector('[name='+n+']');const tx=g('text'),tm=g('time'),cl=g('clientId'),P=modeP()||ui.view==='p-agenda'||!!f.closest('[data-panel]')&&modeP();openOverlay(taskForm({id:'',text:tx?tx.value.trim():'',date:ui.day||today(),time:tm&&TIMERX.test(tm.value)?tm.value:'',clientId:cl?cl.value:'',scope:P?'personal':''}));if(tx)tx.value='';if(tm)tm.value=''},
  delTask:el=>{if(guardDemo())return;snap();removeItem('tasks',el.dataset.id);dropFilesOf('task:'+el.dataset.id);if(el.dataset.close)closeOverlay(true);commit('Tarea eliminada',true)},
  moveTask:el=>{if(guardDemo())return;const t=S.tasks.find(x=>x.id===el.dataset.id);if(t){snap();t.date=today();ui.day=today();commit('Tarea movida a hoy',true)}},
  editTask:el=>{if(guardDemo())return;const t=S.tasks.find(x=>x.id===el.dataset.id);if(t)openOverlay(taskForm(t))},
  quickTask:()=>{closeQuick();ui.day=today();if(ui.view!=='agenda')location.hash='agenda';else render(false);setTimeout(()=>{const i=$('#taskText');if(i){i.scrollIntoView({block:'center',behavior:reduced()?'auto':'smooth'});i.focus({preventScroll:true})}},400)},
  delClient:el=>{const id=el.dataset.id;if(isDemoId(id))return toast('Son datos de ejemplo');
    if(el.dataset.sure!=='1'){el.dataset.sure='1';el.textContent='Toca de nuevo para confirmar';return}
    snap();removeItem('clients',id);dropFilesOf('client:'+id);S.tasks.forEach(t=>{if(t.clientId===id)t.clientId=''});S.transactions.forEach(x=>{if(x.clientId===id)x.clientId=''});closeOverlay(true);commit('Cliente eliminado',true)},
  delTx:el=>{if(el.dataset.sure!=='1'){el.dataset.sure='1';el.textContent='Toca de nuevo para confirmar';return}snap();removeItem('transactions',el.dataset.id);dropFilesOf('tx:'+el.dataset.id);closeOverlay(true);commit('Movimiento eliminado',true)},
  markPaid:el=>{if(guardDemo())return;const x=S.transactions.find(t=>t.id===el.dataset.id);if(!x)return;snap();x.status='Completado';if(!curPanel||(PANE()&&curSide!=='R'))closeOverlay(true);commit('Marcado como cobrado',true)},
  payClient:el=>{
    if(demoOn())return guardDemo();
    const c=S.clients.find(x=>x.id===el.dataset.id);if(!c){toast('No se encontró el cliente');return}
    const t=today(),next=nextPayFor(c);snap();
    S.transactions.push({id:uid(),type:'ingreso',date:t,amount:+c.fee||0,category:'Membresías',concept:'Membresía '+(c.plan||''),clientId:c.id,method:c.payEntity?'Transferencia':'',entity:c.payEntity||'',account:(window.EUKOX&&EUKOX.cobro&&EUKOX.cobro.clientAcct?EUKOX.cobro.clientAcct(c.id):'')||undefined,installments:0,status:'Completado'});
    c.nextPay=next;c.status='Activo';
    if(!(+c.fee))toast('Pago registrado en $0: define la cuota del cliente');else{}
    if(!curPanel||(PANE()&&curSide!=='R'))closeOverlay(true);commit('Pago registrado. Próximo cobro: '+fdate(next),true);
  },
  method:el=>{const f=el.closest('form'),m=el.dataset.v;f.elements.method.value=m;f.querySelectorAll('.seg4 button').forEach(b=>b.classList.toggle('on',b.dataset.v===m));
    $('#payWrap').hidden=!(m==='Transferencia'||m==='Tarjeta');$('#credWrap').hidden=m!=='Crédito';ovDirty=true;
    const k=$('#fkind');if(k&&m==='Crédito')k.value='Crédito'},
  pickEnt:el=>{const box=el.closest('[data-ent]'),e=entById(el.dataset.id);if(!e)return;box.querySelector('[data-entq]').value=e.n;refreshEnt(box);ovDirty=true},
  clearEnt:el=>{const box=el.closest('[data-ent]'),i=box.querySelector('[data-entq]');i.value='';refreshEnt(box);i.focus();ovDirty=true},
  viewFile:el=>viewFile(el.dataset.id,!!el.dataset.draft),
  closeViewer:()=>closeViewer(),
  delFile:el=>{
    if(el.dataset.draft){draft=draft.filter(x=>x.id!==el.dataset.id);refreshFiles();return}
    snap();S.files=S.files.filter(f=>f.id!==el.dataset.id);save();render(false);refreshFiles();toast('Soporte eliminado','Deshacer','undo')},
  export:el=>exportCsv(el.dataset.k||'all'),
  exportJson:()=>exportJson(),
  restoreBak:()=>{try{const b=readKey(LSB);if(!b)throw 0;const p=sanitize(b);snap();Object.assign(S,p);save();closeOverlay(true);render(false);toast('Copia automática recuperada',  'Deshacer','undo')}catch(e){toast('No hay una copia válida para recuperar')}},
  wipe:el=>{if(el.dataset.sure!=='1'){el.dataset.sure='1';el.lastChild.textContent='Toca de nuevo para confirmar';return}
    snap();save(true);S.clients=[];S.transactions=[];S.tasks=[];S.files=[];S.settings.hideDemo=true;if(window.EUKOX&&EUKOX.san)S.fin=EUKOX.san(null);closeOverlay(true);commit('Todos los datos fueron borrados',true)},
  importMerge:async()=>{if(!pendingImport)return;const p=pendingImport;snap();
    ['clients','transactions','tasks'].forEach(k=>{const have=new Set(S[k].map(x=>x.id));p[k].forEach(x=>{if(!have.has(x.id))S[k].push(x)})});
    if(window.EUKOX&&EUKOX.merge)EUKOX.merge(p.fin);
    const have=new Set(S.files.map(f=>f.id)),owners=new Set(S.clients.map(c=>'client:'+c.id).concat(S.transactions.map(x=>'tx:'+x.id)).concat((S.fin&&S.fin.ptx||[]).map(x=>'ptx:'+x.id)).concat(S.tasks.map(t=>'task:'+t.id)).concat((S.fin&&S.fin.xf||[]).map(x=>'xf:'+x.id)));
    for(const f of p.files){if(have.has(f.id)||!owners.has(f.owner))continue;if(await putImportBlob(f.id))S.files.push(f)}
    pendingImport=null;closeOverlay(true);commit('Datos combinados',true)},
  importReplace:async()=>{if(!pendingImport)return;const p=pendingImport;snap();save(true);const ok=[];
    for(const f of p.files){if(await putImportBlob(f.id))ok.push(f)}
    p.files=ok;Object.assign(S,p);pendingImport=null;closeOverlay(true);commit('Datos restaurados',true)}
};

/* clic global, con ondas y "doble toque" en gráficas táctiles */
let lastPT='mouse',armed=null,armT=0;
document.addEventListener('pointerdown',e=>{
  lastPT=e.pointerType||'mouse';lastPX=e.clientX;lastPY=e.clientY;lastPT0=performance.now();
  const b=e.target.closest&&e.target.closest('.btn,.chip,.iconbtn,.plus,.dayb');
  if(b&&!reduced()&&!b.disabled){const r=b.getBoundingClientRect(),s=Math.max(r.width,r.height)*1.6,sp=document.createElement('span');sp.className='rip';sp.style.cssText='width:'+s+'px;height:'+s+'px;left:'+(e.clientX-r.left-s/2)+'px;top:'+(e.clientY-r.top-s/2)+'px';b.appendChild(sp);setTimeout(()=>sp.remove(),650)}
},true);
function disarm(){if(armed)armed.classList.remove('act');armed=null;clearTimeout(armT)}
['click','submit'].forEach(ty=>document.addEventListener(ty,e=>{const t=e.target;curSide=ovR&&ovR.contains(t)?'R':ov.contains(t)?'L':'';setTimeout(()=>{curSide=''},0)},true));
document.addEventListener('click',e=>{
  if(e.target===ov&&!PANE()){ACT.close();return}
  if(e.target.id==='viewer'||(e.target.classList&&e.target.classList.contains('vbody'))){closeViewer();return}
  const el=e.target.closest('[data-act]');
  if(!el){const q=$('#quick');if(q&&q.classList.contains('open')&&!e.target.closest('#quick'))closeQuick();if(armed&&!e.target.closest('[data-arm]')){disarm();hideTip()}return}
  if(el.hasAttribute('data-arm')&&lastPT!=='mouse'&&e.detail!==0&&armed!==el){
    disarm();armed=el;el.classList.add('act');showTipEl(el,true);armT=setTimeout(()=>{disarm();hideTip()},4500);return}
  disarm();hideTip();
  const f=ACT[el.dataset.act];if(f)f(el);
});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){if(closeViewer()){e.preventDefault();return}if(isOpen(ov)){curSide='L';ACT.close()}else if(isOpen(ovR)){curSide='R';ACT.close()}curSide='';closeQuick();hideTip()}
  if(e.key==='Tab'&&ov.classList.contains('open')&&!PANE()){
    const fs=Array.from(ov.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]):not([type=hidden]),select,textarea,[tabindex="0"]')).filter(x=>x.offsetParent!==null);
    if(fs.length){const a=fs[0],z=fs[fs.length-1];if(e.shiftKey&&document.activeElement===a){e.preventDefault();z.focus()}else if(!e.shiftKey&&document.activeElement===z){e.preventDefault();a.focus()}}
  }
  if((e.key==='Enter'||e.key===' ')&&e.target.matches&&e.target.matches('[role=button][data-act],.tr[data-act],.li[data-act],.bar-g')){e.preventDefault();e.target.click()}
});
document.addEventListener('input',e=>{
  const t=e.target;
  if(ov.contains(t)&&t.form&&t.form.dataset.form)ovDirty=true;
  if(t.hasAttribute&&t.hasAttribute('data-money')){
    const digits=t.value.replace(/\D/g,''),before=t.value.slice(0,t.selectionStart||0).replace(/\D/g,'').length;
    const f=digits?group(+digits):'';t.value=f;let n=0,p=0;if(before>0){for(;p<f.length&&n<before;p++){if(/\d/.test(f[p]))n++}}else p=0;try{t.setSelectionRange(p,p)}catch(x){}
  }
  if(t.hasAttribute&&t.hasAttribute('data-entq')){refreshEnt(t.closest('[data-ent]'));return}
  if(t.id==='msq'){$('#msr').innerHTML=searchResults(t.value);return}
  if(t.id==='msq2'){clearTimeout(t._d);t._d=setTimeout(()=>mresShow(t.value),90);return}
  if(t.dataset&&t.dataset.bind&&t.tagName==='INPUT'){clearTimeout(t._d);t._d=setTimeout(()=>{ui[t.dataset.bind]=t.value;const g=$('#gsearch');if(g&&t.dataset.bind==='clientQ'&&g!==t)g.value=t.value;refreshFilters()},110)}
  if(t.id==='gsearch'){clearTimeout(t._d);t._d=setTimeout(()=>{if(!t.value.trim()&&ui.view!=='clientes'){gresHide();return}gresShow(t.value);if(ui.view==='clientes'){ui.clientQ=t.value;ui.lim.c=30;refreshClients()}},130)}
});
document.addEventListener('change',e=>{
  const t=e.target;
  if(t.classList&&t.classList.contains('phfile')){
    const f=t.files&&t.files[0],box=t.closest('.phpick');if(!f||!box)return;
    prepAvatar(f,box.closest('[data-form=profile]')?256:176).then(u=>{if(!u){toast('No se pudo usar esa imagen. Prueba con otra foto');return}
      box.querySelector('[name=photo]').value=u;box.querySelector('.phprev').innerHTML='<img src="'+u+'" alt="">';ovDirty=true;try{t.value=''}catch(e){}});
    return;
  }
  if(t.id==='fileinp'){addFiles(t.files).then(()=>{try{t.value=''}catch(e){}});return}
  if(t.id==='impfile'){
    const f=t.files&&t.files[0];if(!f)return;
    if(f.size>8*1024*1024){$('#impres').innerHTML='<div class="impbox">El archivo es demasiado grande.</div>';return}
    readFile(f).then(txt=>{const j=JSON.parse(txt),raw=j&&j.data?j.data:j;pendingData={};(Array.isArray(raw.files)?raw.files:[]).forEach(x=>{if(x&&typeof x.data==='string'&&x.data.indexOf('data:')===0&&x.id)pendingData[String(x.id)]=x.data});pendingImport=sanitize(raw);pendingImport.files=pendingImport.files.filter(x=>pendingData[x.id]);$('#impres').innerHTML=importSummary(pendingImport)}).catch(()=>{pendingImport=null;$('#impres').innerHTML='<div class="impbox">No se pudo leer el archivo. Usa un respaldo .json descargado desde este panel.</div>'});
    return;
  }
  if(t.dataset&&t.dataset.bind&&t.tagName==='SELECT'){ui[t.dataset.bind]=t.value;if(t.dataset.bind==='clientSort')saveUi();ui.lim={c:30,t:30};render(false)}
  if(t.dataset&&t.dataset.bind==='day'&&isDate(t.value)){ui.day=t.value;render(false)}
});
document.addEventListener('submit',async e=>{
  const f=e.target.closest('form[data-form]');if(!f)return;e.preventDefault();
  const k=f.dataset.form,v=Object.fromEntries(new FormData(f).entries());
  const str=x=>String(x==null?'':x).trim();
  if(window.EUKOX&&EUKOX.forms&&EUKOX.forms[k]){await EUKOX.forms[k](v,f);return}
  if(k==='demo'){toast('Son datos de ejemplo. Agrega tu primer cliente para empezar.');return}
  if(k==='profile'){
    PF={name:str(v.name).slice(0,40),code:str(v.code).slice(0,24),photo:okPhoto(v.photo)};
    try{localStorage.setItem(PFK,JSON.stringify(PF))}catch(e){toast('No se pudo guardar el perfil en este navegador');return}
    if(!DEMO_ON&&window.EUKOCloud&&cloudSession())EUKOCloud.changed();
    applyProfile();ovDirty=false;closeOverlay(true);toast('Perfil actualizado');haptic('success');return;
  }
  if(k==='budgets'){
    const nb={};Object.keys(v).forEach(key=>{if(key.indexOf('b::')===0){const n=numOnly(v[key]);if(n)nb[key.slice(3)]=n}});
    const nc=str(v.newcat).slice(0,40),na=numOnly(v.newamt);
    if(nc&&na)nb[nc]=na;else if(nc||na){toast('Para agregar una categoría escribe el nombre y el monto');return}
    snap();S.settings.budgets=nb;ovDirty=false;commit('Presupuestos guardados',true);return;
  }
  if(k==='client'){
    const name=str(v.name);if(!name){toast('Escribe el nombre del cliente');return}
    if(v.joined&&!isDate(v.joined)||v.nextPay&&!isDate(v.nextPay)){toast('Revisa las fechas');return}
    if(!validateClient(f))return;
    const old=S.clients.find(c=>c.id===f.dataset.id)||{},cid=f.dataset.id||uid();
    const sb=f.querySelector('[type=submit]');if(sb)sb.disabled=true;
    const metas=draft.length?await flushDraft('client:'+cid):[];
    snap();upsert('clients',Object.assign({},old,{id:cid,name,phone:phoneVal(v),email:str(v.email),plan:planVal(v),fee:numOnly(v.fee),status:STATUS_C.indexOf(v.status)>=0?v.status:'Activo',joined:v.joined||today(),nextPay:v.nextPay||'',notes:str(v.notes),payEntity:resolveEnt(v.payEntity).slice(0,40),photo:okPhoto(v.photo),alias:str(v.alias).slice(0,40),code:str(v.code).slice(0,24)},window.EUKOX&&EUKOX.cobroSave?EUKOX.cobroSave(v,old):{}));
    S.files.push(...metas);
    closeOverlay(true);commit(f.dataset.id?'Cliente actualizado':'Cliente agregado',true);
  }else if(k==='tx'){
    const amt=numOnly(v.amount);if(!amt){toast('Escribe un monto mayor a cero');return}
    if(!isDate(v.date)){toast('Escribe una fecha válida');return}
    if(str(v.ncl_name)&&(v.joined&&!isDate(v.joined)||v.nextPay&&!isDate(v.nextPay))){toast('Revisa las fechas del cliente nuevo');return}
    if(str(v.ncl_name)&&!validateClient(f))return;
    const old=S.transactions.find(c=>c.id===f.dataset.id)||{},tid=f.dataset.id||uid();
    const method=METHODS.indexOf(v.method)>=0?v.method:'';
    const entity=method==='Crédito'?resolveEnt(v.credEntity):(method==='Transferencia'||method==='Tarjeta')?resolveEnt(v.entity):'';
    const sb=f.querySelector('[type=submit]');if(sb)sb.disabled=true;
    let xs={};if(window.EUKOX&&EUKOX.txSave){xs=EUKOX.txSave(v,old,tid);if(xs.error){if(sb)sb.disabled=false;toast(xs.error);return}}
    const metas=draft.length?await flushDraft('tx:'+tid):[];
    snap();let cliId=v.clientId||'';const ncn=str(v.ncl_name).slice(0,80);if(ncn){cliId=uid();upsert('clients',Object.assign({id:cliId,name:ncn,phone:phoneVal(v),email:str(v.email),plan:planVal(v),fee:numOnly(v.fee),status:STATUS_C.indexOf(v.ncl_status)>=0?v.ncl_status:'Activo',joined:v.joined||today(),nextPay:v.nextPay||'',notes:str(v.ncl_notes),payEntity:resolveEnt(v.payEntity).slice(0,40),photo:okPhoto(v.photo),alias:str(v.alias).slice(0,40),code:str(v.code).slice(0,24)},window.EUKOX&&EUKOX.cobroSave?EUKOX.cobroSave(v,{}):{}))}
    upsert('transactions',Object.assign({},old,xs.fields||{},{id:tid,type:v.type==='egreso'?'egreso':'ingreso',amount:amt,date:v.date,concept:str(v.concept),category:str(v.category)||'Otros',status:v.status==='Pendiente'?'Pendiente':'Completado',clientId:cliId,method,entity:entity.slice(0,40),installments:method==='Crédito'?Math.min(60,numOnly(v.installments)):0,note:str(v.note).trim().slice(0,240)}));
    S.files.push(...metas);
    playTxFeedback(v.type==='egreso'?'egreso':'ingreso',{id:tid,act:'editTx',msg:f.dataset.id?'Movimiento actualizado':(ncn?(v.type==='egreso'?'Egreso registrado · cliente creado':'Ingreso registrado · cliente creado'):(v.type==='egreso'?'Egreso registrado':'Ingreso registrado'))});
  }else if(k==='goal'){
    snap();S.settings.goal=numOnly(v.goal);closeOverlay(true);commit('Meta actualizada',true);
  }else if(k==='task'){
    const txt=str(v.text);if(!txt)return;
    snap();const tm=TIMERX.test(str(v.time))?str(v.time):'';S.tasks.push({id:uid(),date:ui.day,text:txt,done:false,clientId:v.clientId||'',createdAt:new Date().toISOString(),...(ui.view==='p-agenda'||modeP()?{scope:'personal'}:{}),...(tm?{time:tm}:{})});
    if(tm)remAsk();save();render(false);refreshPanel();const i=f.closest('[data-panel]')?f.querySelector('input[name=text]'):$('#taskText');if(i)i.focus({preventScroll:true});
  }else if(k==='taskedit'){
    const txt=str(v.text);if(!txt||!isDate(v.date)){toast('Revisa los datos de la tarea');return}
    const tm2=TIMERX.test(str(v.time))?str(v.time):'',nt=str(v.note).trim().slice(0,240);
    const sb=f.querySelector('[type=submit]');if(sb)sb.disabled=true;
    if(!f.dataset.id){
      const tid=uid(),metas=draft.length?await flushDraft('task:'+tid):[];
      snap();S.tasks.push({id:tid,date:v.date,text:txt,done:false,clientId:v.clientId||'',createdAt:new Date().toISOString(),...(v.scope==='personal'||modeP()?{scope:'personal'}:{}),...(tm2?{time:tm2}:{}),...(nt?{note:nt}:{})});
      S.files.push(...metas);if(tm2)remAsk();closeOverlay(true);commit('Tarea agregada',true);return;
    }
    const t=S.tasks.find(x=>x.id===f.dataset.id);if(!t){toast('Revisa los datos de la tarea');return}
    const metas=draft.length?await flushDraft('task:'+t.id):[];
    snap();if(tm2!==(t.time||'')||v.date!==t.date)delete t.notified;if(tm2){t.time=tm2;remAsk()}else delete t.time;
    if(nt)t.note=nt;else delete t.note;
    Object.assign(t,{text:txt,date:v.date,clientId:v.clientId!==undefined?(v.clientId||''):t.clientId});S.files.push(...metas);closeOverlay(true);commit('Tarea actualizada',true);
  }
});

/* PC: clic en una zona vacía de la página cierra los paneles (sin depender de la X) */
document.addEventListener('click',e=>{
  if(!PANE()||e.button||!(isOpen(ov)||isOpen(ovR))||!e.isTrusted)return;
  const t=e.target;if(!t||!t.isConnected||!t.closest)return;
  if(t.closest('.modal,#viewer,.ddmenu,.dpm,.thmenu,.pf-menu,.moremenu,.quick,.toast,#tcbig,.top,.dockwrap,.hecho,[data-act],button,a,input,select,textarea,label,summary,tr,.li,.card,.kpi,.chip,svg'))return;
  if(!t.closest('#view,.stage,.shell,.app,body'))return;
  if(isOpen(ov)){curSide='L';ACT.close()}
  if(isOpen(ovR)){curSide='R';ACT.close()}
  curSide='';
});
/* hoja inferior: se cierra arrastrándola hacia abajo, con inercia (celular) */
let noGhost=false;
(function(){
  const MQ=matchMedia('(max-width:700px)');
  let m=null,y0=0,x0=0,t0=0,dy=0,drag=false,can=false,hist=[],H=0;
  const scrollableUp=(el,root)=>{while(el&&el!==root&&el.nodeType===1){if(el.scrollHeight>el.clientHeight+1){const o=getComputedStyle(el).overflowY;if((o==='auto'||o==='scroll')&&el.scrollTop>0)return true}el=el.parentElement}return root&&root.scrollTop>0};
  const hScroll=el=>{while(el&&el.nodeType===1){if(el.scrollWidth>el.clientWidth+4){const o=getComputedStyle(el).overflowX;if(o==='auto'||o==='scroll')return true}if(el.classList&&el.classList.contains('modal'))break;el=el.parentElement}return false};
  const dim=k=>ov.style.setProperty('--dimk',String(Math.max(0,Math.min(1,k))));
  document.addEventListener('touchstart',e=>{
    m=null;drag=false;if(!MQ.matches||PANE()||!isOpen(ov)||e.touches.length!==1)return;
    const mm=e.target.closest&&e.target.closest('#overlay .modal');if(!mm)return;
    if(e.target.closest('input[type=range],.tcbig,[data-nodrag]'))return;
    m=mm;const t=e.touches[0];y0=t.clientY;x0=t.clientX;t0=performance.now();dy=0;hist=[[t0,y0]];H=m.getBoundingClientRect().height;
    const onGrab=!!e.target.closest('.grab');
    can=onGrab||!scrollableUp(e.target,m);
    if(!onGrab&&hScroll(e.target))can=false;
  },{passive:true});
  document.addEventListener('touchmove',e=>{
    if(!m||!can)return;const t=e.touches[0],ddy=t.clientY-y0,ddx=t.clientX-x0,now=performance.now();
    if(!drag){
      if(ddy<-6||Math.abs(ddx)>Math.abs(ddy)+4&&Math.abs(ddx)>10){can=false;return}
      if(ddy>8){drag=true;m.style.animation='none';m.style.transition='none';m.style.willChange='transform';ov.style.transition='none'}
      else return;
    }
    if(e.cancelable)e.preventDefault();
    dy=Math.max(0,ddy);hist.push([now,t.clientY]);if(hist.length>6)hist.shift();
    m.style.transform='translate3d(0,'+dy+'px,0)';dim(1-dy/Math.max(H,300)*.9);
  },{passive:false});
  const end=()=>{
    if(!m)return;const mm=m;m=null;if(!drag)return;drag=false;
    const now=performance.now(),a=hist[0],b=hist[hist.length-1],v=b&&a&&b[0]>a[0]?(b[1]-a[1])/(b[0]-a[0]):0;
    const far=dy>H*.3,fling=v>.55&&dy>24;
    const back=()=>{mm.style.transition='transform .34s cubic-bezier(.2,1.15,.3,1)';mm.style.transform='';ov.style.transition='background-color .3s';dim(1);setTimeout(()=>{mm.style.willChange='';mm.style.transition='';ov.style.removeProperty('--dimk');ov.style.transition=''},360)};
    if(far||fling){
      if(ovDirty&&!ovArmed){closeOverlay(false);back();return}
      const rest=Math.max(0,H-dy),dur=Math.round(Math.max(110,Math.min(300,rest/Math.max(v,.9))));
      mm.style.transition='transform '+dur+'ms cubic-bezier(.3,.6,.4,1)';mm.style.transform='translate3d(0,'+(H+30)+'px,0)';
      ov.style.transition='background-color '+dur+'ms linear';dim(0);
      setTimeout(()=>{noGhost=true;try{closeOverlay(true)}finally{noGhost=false}ov.style.removeProperty('--dimk');ov.style.transition=''},dur+10);
    }else back();
  };
  document.addEventListener('touchend',end,{passive:true});document.addEventListener('touchcancel',end,{passive:true});
})();

/* brillo del cursor y tooltips */
const tip=$('#tip');
function hideTip(){tip.classList.remove('on')}
function fillTip(el,hint){let t=esc(el.dataset.tip).replace(/\n/g,'<br>');if(HIDE)t=t.replace(/\$ ?[\d.]+/g,'<span class="mv">$&</span>');tip.innerHTML=t+(hint&&el.dataset.hint?'<small>'+esc(el.dataset.hint)+'</small>':'')}
function showTipEl(el,hint){
  fillTip(el,hint);tip.classList.add('on');
  const r=el.getBoundingClientRect(),w=tip.offsetWidth,h=tip.offsetHeight;
  let x=r.left+r.width/2-w/2,y=r.top-h-10;
  x=Math.max(8,Math.min(innerWidth-w-8,x));if(y<8)y=r.bottom+10;
  tip.style.left=x+'px';tip.style.top=y+'px';
}
let mvE=null,mvR=0;
document.addEventListener('pointermove',e=>{
  if(e.pointerType!=='mouse')return;mvE=e;if(mvR)return;
  mvR=requestAnimationFrame(()=>{mvR=0;const e=mvE;if(!e)return;
    const tg=e.target;
    const g=tg.closest&&tg.closest('.glass,.sg');
    if(g){const r=g.getBoundingClientRect();g.style.setProperty('--mx',(e.clientX-r.left)+'px');g.style.setProperty('--my',(e.clientY-r.top)+'px')}
    const rb=tg.closest&&tg.closest('#rail .rbtn,#themebtn,.top .pf-btn');
    if(rb&&document.body.classList.contains('pp')&&!document.activeElement.matches('#gsearch')){const tt=rb.querySelector('.tt');tip.textContent=tt?tt.textContent:(rb.getAttribute('aria-label')||'');tip.classList.add('on');const rr=rb.getBoundingClientRect(),h2=tip.offsetHeight;tip.style.left=(rr.right+12)+'px';tip.style.top=(rr.top+rr.height/2-h2/2)+'px';return}
    const t=tg.closest&&tg.closest('[data-tip]');
    if(t){fillTip(t,false);tip.classList.add('on');const w=tip.offsetWidth,h=tip.offsetHeight;let x=e.clientX+14,y=e.clientY-h-12;if(x+w>innerWidth-8)x=e.clientX-w-14;if(y<8)y=e.clientY+18;tip.style.left=x+'px';tip.style.top=y+'px'}
    else hideTip();
  });
},{passive:true});
document.addEventListener('focusin',e=>{const t=e.target.closest&&e.target.closest('[data-tip]');if(t&&e.target.matches(':focus-visible'))showTipEl(t,false)});
document.addEventListener('focusout',hideTip);
window.addEventListener('scroll',()=>{if(tip.classList.contains('on')&&lastPT!=='mouse')hideTip()},{passive:true});
document.addEventListener('mouseleave',hideTip);

let tt;
let hechoT=0;
function hecho(msg){
  if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;
  let h=document.getElementById('hecho');if(!h){h=document.createElement('div');h.id='hecho';h.setAttribute('role','status');h.innerHTML='<div class="hc-card"><svg viewBox="0 0 80 80" class="hc-svg" aria-hidden="true"><circle class="hc-r" cx="40" cy="40" r="34"/><path class="hc-k" d="M24 41.5l11.5 11.5L57 30"/></svg><b>Hecho</b><span></span></div><i class="hc-p"></i>';document.body.appendChild(h)}
  h.querySelector('span').textContent=msg||'';h.classList.remove('on');void h.offsetWidth;h.classList.add('on');
  try{navigator.vibrate&&navigator.vibrate(14)}catch(e){}
  clearTimeout(hechoT);hechoT=setTimeout(()=>h.classList.remove('on'),1500)}
const OKRX=/(guardad|registrad|cread|actualizad|agregad|añadid|cobrad|pagad|eliminad|transferid|asignad|ajustad|aplicad|editad|completad|marcad|abonad|listo)/i,NOKRX=/(⏰|copiad|error|no se pudo|no puedes|falta|inválid|invalid|ya existe|selecciona|escribe|elige|deshacer)/i;
function toast(m,label,act){if(m&&OKRX.test(m)&&!NOKRX.test(m)){hecho(String(m).slice(0,60));if(!label)return}const t=$('#toast');t.innerHTML='<span></span>'+(label?'<button data-act="'+act+'">'+esc(label)+'</button>':'');t.firstChild.textContent=m;t.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('on'),label?6000:3400)}

/* ocultar valores y tema */
function applyHide(){
  document.documentElement.classList.toggle('hide-money',HIDE);
  const b=$('#hidebtn');if(!b)return;
  b.innerHTML=ico(HIDE?'eyeOff':'eye');b.classList.toggle('on',HIDE);b.setAttribute('aria-pressed',HIDE?'true':'false');
  const l=HIDE?'Mostrar valores':'Ocultar valores';b.setAttribute('aria-label',l);b.title=l;
}
const SKINS={liquid:'Liquid Glass',noir:'Noir',marfil:'Marfil',mozta:'Mozta'};
let TONE='';try{TONE=localStorage.getItem('euko-tone')||''}catch(e){}
if(TONE!=='amoled'&&TONE!=='cielo'&&TONE!=='gcolor')TONE='';
const THEMES=[
  ['liquid-system','Sistema','Liquid Glass · claro u oscuro según tu dispositivo','liquid',''],
  ['liquid-dark','Liquid Glass','Cristal líquido · oscuro','liquid','dark'],
  ['liquid-light','Liquid Glass','Cristal líquido · claro','liquid','light'],
  ['glass-dark','Glass Color','Cristal con color de fondo · oscuro','liquid','dark','gcolor'],
  ['glass-light','Glass Color','Cristal con color de fondo · claro','liquid','light','gcolor'],
  ['noir','Noir','Plano oscuro · verde EUKO','noir'],
  ['marfil','Marfil','Plano claro · esmeralda','marfil'],
  ['mozta','Mozta','Negro puro · detalles violeta','mozta'],
  ['amoled','AMOLED','Negro puro · detalles azules','noir','dark','amoled'],
  ['cielo','Cielo','Plano claro · detalles azules','marfil','light','cielo']
];
let SKIN='liquid';try{const k=localStorage.getItem('euko-skin');if(SKINS[k])SKIN=k}catch(e){}
function curTheme(){
  if(SKIN==='noir'&&TONE==='amoled')return 'amoled';if(SKIN==='marfil'&&TONE==='cielo')return 'cielo';
  if(SKIN!=='liquid')return SKIN;
  let st=null;try{st=localStorage.getItem('euko-theme')}catch(e){}
  if(st!=='dark'&&st!=='light')return 'liquid-system';
  return (TONE==='gcolor'?'glass-':'liquid-')+st;
}
function applySkin(){
  const r=document.documentElement;
  if(SKIN==='liquid')r.removeAttribute('data-skin');else r.setAttribute('data-skin',SKIN);
  if((SKIN==='noir'&&TONE==='amoled')||(SKIN==='marfil'&&TONE==='cielo'))r.setAttribute('data-tone',TONE);else r.removeAttribute('data-tone');
  r.removeAttribute('data-sys');
  if(SKIN==='liquid'&&TONE==='gcolor')r.setAttribute('data-gc','1');else r.removeAttribute('data-gc');
  if(SKIN==='noir'||SKIN==='mozta')setTheme('dark');else if(SKIN==='marfil')setTheme('light');
  else{let t=null;try{t=localStorage.getItem('euko-theme')}catch(e){}
    if(t==='dark'||t==='light')setTheme(t);
    else{r.setAttribute('data-sys','1');setTheme(matchMedia('(prefers-color-scheme: light)').matches?'light':'dark')}}
}
function setTheme(t){
  if(t)document.documentElement.setAttribute('data-theme',t);
  const dark=t?t==='dark':!matchMedia('(prefers-color-scheme: light)').matches;
  const b=$('#themebtn');if(b)b.innerHTML=ico('gear');const pb=$('#perbtn');if(pb)pb.innerHTML=ico('palette');
  const m=document.querySelector('meta[name=theme-color]');if(m)m.content=SKIN==='noir'?(TONE==='amoled'?'#000000':'#090b0a'):SKIN==='mozta'?'#000000':SKIN==='marfil'?(TONE==='cielo'?'#eaf1fc':'#f2efe7'):dark?'#050506':'#e5e7eb';
}
function pickTheme(v){
  const d=THEMES.find(x=>x[0]===v);if(!d)return;
  const r=document.documentElement;r.classList.add('thx');clearTimeout(pickTheme.t);pickTheme.t=setTimeout(()=>r.classList.remove('thx'),520);
  SKIN=d[3];TONE=d[5]||'';try{localStorage.setItem('euko-tone',TONE);localStorage.setItem('euko-skin',SKIN);if(d[4])localStorage.setItem('euko-theme',d[4]);else if(d[4]==='')localStorage.removeItem('euko-theme')}catch(e){}
  applySkin();
}
/* menú de temas: se abre desde el botón de la paleta */
const FONTS=[['inter','Inter','Moderna · predeterminada'],['roboto','Roboto','Clásica y neutra'],['round','Roboto Redondeada','Bordes suaves'],['black','Roboto Black','Números y títulos en negrita'],['mono','Inconsolata','Monoespaciada'],['poppins','Poppins','Geométrica y amable'],['grotesk','Space Grotesk','Estilo terminal de trading']];
function curFont(){let f='inter';try{f=localStorage.getItem('euko-font')||'inter'}catch(e){}return FONTS.some(x=>x[0]===f)?f:'inter'}
function applyFont(f){const r=document.documentElement;if(f&&f!=='inter')r.setAttribute('data-font',f);else r.removeAttribute('data-font');setTimeout(()=>{try{fitNums()}catch(e){}},120)}
function fontsHtml(){const c=curFont();return '<div class="mmh fth">Tipografía</div><div class="ftg" role="group" aria-label="Tipografía">'+FONTS.map(x=>'<button type="button" role="menuitemradio" aria-checked="'+(x[0]===c)+'" class="fto'+(x[0]===c?' on':'')+'" data-act="pickFont" data-v="'+x[0]+'" data-f="'+x[0]+'"><span class="ftp">Aa</span><span class="mdt"><b>'+x[1]+'</b><small>'+x[2]+'</small></span><span class="mdk">'+(x[0]===c?ico('tick'):'')+'</span></button>').join('')+'</div>'}
function thmRefresh(){['#thmenu','#setthm'].forEach(q=>{const m=$(q);if(m)m.innerHTML=themeMenuHtml()})}
function themeMenuHtml(){
  const cur=curTheme();
  return THEMES.map((x,i)=>'<button type="button" role="menuitemradio" aria-checked="'+(x[0]===cur)+'" class="tho'+(x[0]===cur?' on':'')+'" style="--i:'+i+'" data-act="pickTheme" data-v="'+x[0]+'"><span class="skp" data-k="'+x[0]+'"></span><span class="mdt"><b>'+x[1]+'</b><small>'+x[2]+'</small></span><span class="mdk">'+(x[0]===cur?ico('tick'):'')+'</span></button>').join('')+fontsHtml();
}
function themeMenu(open){
  let m=$('#thmenu');
  if(open===false){if(m){m.classList.remove('open');document.body.classList.remove('tm');const b=$('#themebtn');if(b)b.setAttribute('aria-expanded','false')}return}
  if(!m){m=document.createElement('div');m.id='thmenu';m.className='thmenu glass';m.setAttribute('role','menu');m.setAttribute('aria-label','Tema');document.body.appendChild(m)}
  if(m.classList.contains('open')){themeMenu(false);return}
  m.innerHTML=themeMenuHtml();
  let b=$('#themebtn');if(!b.offsetWidth&&$('#morebtn'))b=$('#morebtn');const r=b.getBoundingClientRect(),w=Math.min(310,innerWidth-24);
  m.style.width=w+'px';
  if(innerWidth>900){m.style.left='88px';m.style.right='auto';m.style.top='auto';m.style.bottom=Math.max(12,innerHeight-r.bottom-8)+'px';m.dataset.side='r'}
  else{m.style.left='auto';m.style.right='12px';m.style.bottom='auto';m.style.top=(r.bottom+10)+'px';m.dataset.side='b'}
  void m.offsetWidth;m.classList.add('open');document.body.classList.add('tm');b.setAttribute('aria-expanded','true');
}
document.addEventListener('pointerdown',e=>{const m=$('#thmenu');if(m&&m.classList.contains('open')&&!e.target.closest('#thmenu,#themebtn'))themeMenu(false)},true);
document.addEventListener('keydown',e=>{if(e.key==='Escape')themeMenu(false)},true);
addEventListener('resize',()=>themeMenu(false));
/* en celular: se pausa el fondo animado mientras se desplaza, para que el scroll vaya siempre a 60 fps */
if(matchMedia('(pointer:coarse)').matches){let st=0;addEventListener('scroll',()=>{themeMenu(false);const r=document.documentElement;if(!r.classList.contains('scr'))r.classList.add('scr');clearTimeout(st);st=setTimeout(()=>r.classList.remove('scr'),160)},{passive:true})}

/* ===== deslizar filas: acciones configurables (card swipe, swipe to pin, peel hint, liquid delete) ===== */
const SWK='euko-swipe',PINK='euko-pins';
const SWD={on:true,pc:true,hint:true,l:{act:'del',fx:'liquid'},r:{act:'pin',fx:'pin'}};
let SWC=JSON.parse(JSON.stringify(SWD));
try{const o=JSON.parse(localStorage.getItem(SWK)||'null');if(o&&typeof o==='object'){SWC={...SWD,...o,l:{...SWD.l,...(o.l||{})},r:{...SWD.r,...(o.r||{})}}}}catch(e){}
const swSave=()=>{try{localStorage.setItem(SWK,JSON.stringify(SWC))}catch(e){}};
let PINS={};try{PINS=JSON.parse(localStorage.getItem(PINK)||'{}')||{}}catch(e){}
const pinSave=()=>{try{localStorage.setItem(PINK,JSON.stringify(PINS))}catch(e){}};
const SW_ACT={del:{n:'Eliminar',ic:'trash',c:'#ff453a'},pin:{n:'Fijar',ic:'pin',c:'#f0a500'},edit:{n:'Editar',ic:'edit',c:'#0a84ff'},off:{n:'Ninguna',ic:'x',c:'#8e8e93'}};
const SW_FX={card:'Card swipe',pin:'Swipe to pin',peel:'Peel hint',liquid:'Liquid delete'};
const SW_ROWS='.tr[data-act="editTx"],.tr[data-act="editPTx"],.tr[data-act="openClient"],.task,.li.fx-row[data-act="editTx"],.li.fx-row[data-act="editPTx"],.li.fx-row[data-act="editXfer"]';
function swInfo(row){
  let id=row.dataset.id,kind;
  if(row.classList.contains('task')){const b=row.querySelector('[data-id]');id=b&&b.dataset.id;kind='task'}
  else{const a=row.dataset.act;kind=a==='openClient'?'client':a==='editPTx'?'ptx':a==='editXfer'?'xf':'tx'}
  return id?{id,kind,key:kind+':'+id}:null;
}
/* fijados: suben arriba de su lista y llevan una marca dorada */
function applyPins(){
  const rows=[].slice.call(document.querySelectorAll('#view '+SW_ROWS.split(',').join(',#view ')));
  const parents=new Set();
  rows.forEach(r=>{const i=swInfo(r),p=!!(i&&PINS[i.key]);r.classList.toggle('pinned',p);if(p)parents.add(r.parentNode)});
  parents.forEach(par=>{
    const all=[].slice.call(par.children).filter(c=>c.matches&&c.matches(SW_ROWS));
    const first=all[0];if(!first)return;
    all.filter(r=>r.classList.contains('pinned')).forEach(r=>{if(r!==first&&all.indexOf(r)>0){const prev=r.previousElementSibling;if(prev&&prev.classList.contains('pinned'))return;par.insertBefore(r,first)}});
  });
}
function swPinToggle(row,info){
  const par=row.parentNode,rows=[].slice.call(par.children).filter(c=>c.matches&&c.matches(SW_ROWS));
  const before=new Map(rows.map(r=>[r,r.getBoundingClientRect().top]));
  const on=!PINS[info.key];if(on)PINS[info.key]=1;else delete PINS[info.key];pinSave();
  applyPins();
  if(!reduced()){
    rows.forEach(r=>{const y0=before.get(r),y1=r.getBoundingClientRect().top,d=y0-y1;if(Math.abs(d)>1&&r.animate)r.animate([{transform:'translate3d(0,'+d+'px,0)'},{transform:'translate3d(0,0,0)'}],{duration:520,easing:'cubic-bezier(.22,1,.36,1)'})});
    if(row.animate&&on)row.animate([{filter:'brightness(1.5)'},{filter:'brightness(1)'}],{duration:600,easing:'ease-out'});
  }
  haptic('success');toast(on?'Fijado arriba':'Ya no está fijado');
}
const swSvg=()=>{if(document.getElementById('swgoo'))return;const d=document.createElement('div');d.innerHTML='<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><filter id="swgoo" x="-30%" y="-80%" width="160%" height="260%" color-interpolation-filters="sRGB"><feGaussianBlur in="SourceGraphic" stdDeviation="6.5" result="b"/><feColorMatrix in="b" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -9"/></filter></svg>';document.body.appendChild(d.firstChild)};
const sw={st:null,open:null,sup:0,hintN:0};
const swCfg=dx=>dx<0?SWC.l:SWC.r;
function swMk(row,rect){
  swSvg();
  const u=document.createElement('div');u.className='swu';
  u.innerHTML='<div class="swbg"></div><div class="swliq"><i class="swb"></i><i class="swd"></i></div><div class="swg"><span class="swi"></span><span class="swl"></span></div>';
  u.style.cssText='left:'+rect.left+'px;top:'+rect.top+'px;height:'+rect.height+'px;width:0px;border-radius:'+(getComputedStyle(row).borderRadius||'16px');
  document.body.appendChild(u);return u;
}
/* pinta la fila y la capa de abajo para un desplazamiento dx */
function swPaint(s,dx){
  const row=s.row,u=s.u,w=s.rect.width,h=s.rect.height,cfg=swCfg(dx),A=SW_ACT[cfg.act]||SW_ACT.off,fx=cfg.fx;
  const sg=dx<0?-1:1;let ad=Math.abs(dx);
  const lim=w*.9;if(ad>lim)ad=lim+(ad-lim)*.1;
  if(cfg.act==='off')ad=Math.min(ad*.25,22);
  const p=ad/s.th;let gap=ad;
  if(fx==='peel'){
    const a=Math.min(ad*.2,38),rad=a*Math.PI/180;
    row.style.transformOrigin=sg<0?'100% 50%':'0% 50%';
    row.style.transform='perspective(760px) translate3d('+sg*ad*.6+'px,0,0) rotateY('+(sg<0?a:-a)+'deg)';
    gap=ad*.6+w*(1-Math.cos(rad));
  }else{row.style.transformOrigin='';row.style.transform='translate3d('+sg*ad+'px,0,0)'}
  s.gap=gap;s.dx=sg*ad;
  u.dataset.fx=fx;u.dataset.side=sg<0?'l':'r';u.style.setProperty('--c',A.c);u.style.setProperty('--p',p.toFixed(3));
  u.style.width=gap+'px';u.style.left=(sg<0?s.rect.right-gap:s.rect.left)+'px';
  if(s.act!==cfg.act){s.act=cfg.act;u.querySelector('.swi').innerHTML=ico(A.ic);u.querySelector('.swl').textContent=A.n}
  const hot=p>=1&&cfg.act!=='off';
  if(hot!==s.hot){s.hot=hot;u.classList.toggle('hot',hot);if(hot)haptic('tick');else if(s.moved)haptic('soft')}
  const pp=Math.min(p,1);
  const g=u.querySelector('.swg');
  const open=sg<0?'r':'l';
  if(fx==='liquid'){
    const d=h*(.52+.2*pp),r=d/2,t=Math.max(gap-r,r*.9),b=u.querySelector('.swb'),dr=u.querySelector('.swd');
    const th=hot?h:h*(.5-.3*pp);
    b.style.cssText='left:0;width:'+gap+'px;height:'+th+'px;top:'+(h-th)/2+'px';
    dr.style.cssText='width:'+d+'px;height:'+d+'px;top:'+(h-d)/2+'px;'+(sg<0?'left:'+(gap-t-r)+'px':'left:'+(t-r)+'px');
    g.style.cssText=(sg<0?'left:'+(gap-t-r+(d-22)/2)+'px':'left:'+(t-r+(d-22)/2)+'px')+';top:50%;--s:'+(.55+.45*pp)+';';
    g.classList.add('lq');
  }else{
    g.classList.remove('lq');
    g.style.cssText=(sg<0?'right:':'left:')+'18px;top:50%;--s:'+(.45+.55*Math.min(p,1.05))+';--r:'+((1-pp)*-35*sg)+'deg;opacity:'+Math.min(1,gap/46);
  }
}
function swStart(row,st,sim){
  const info=swInfo(row);if(!info)return null;
  const rect=row.getBoundingClientRect();
  const s={row,rect,info,u:swMk(row,rect),th:Math.min(110,rect.width*.3),dx:0,gap:0,act:'',hot:false,moved:false,sim:!!sim,sy:window.scrollY};
  row.classList.add('swing');row.style.willChange='transform';row.style.transition='none';
  if(!sim)document.documentElement.classList.add('swdrag');
  return s;
}
function swFollow(s){
  const sg=s.dx<0?-1:1,cfg=swCfg(sg);
  const f=()=>{if(!s.u||!s.u.isConnected)return;let dx=0;try{const m=getComputedStyle(s.row).transform;if(m&&m!=='none')dx=new DOMMatrix(m).m41}catch(e){}
    const ad=Math.abs(dx);swPaintSettle(s,sg,ad,cfg,ad/s.th,s.rect.width,s.rect.height);s.raf=requestAnimationFrame(f)};
  s.raf=requestAnimationFrame(f);
}
function swPaintSettle(s,sg,ad,cfg,p,w,h){
  const u=s.u;let gap=ad;
  if(cfg.fx==='peel')gap=ad*1.05;
  u.style.width=Math.max(0,gap)+'px';u.style.left=(sg<0?s.rect.right-gap:s.rect.left)+'px';
  const pp=Math.min(p,1);
  if(cfg.fx==='liquid'){
    const d=h*(.52+.2*pp),r=d/2,t=Math.max(gap-r,r*.9),b=u.querySelector('.swb'),dr=u.querySelector('.swd'),g=u.querySelector('.swg');
    const th=s.hot?h:h*(.5-.3*pp);
    b.style.cssText='left:0;width:'+gap+'px;height:'+th+'px;top:'+(h-th)/2+'px';
    dr.style.cssText='width:'+d+'px;height:'+d+'px;top:'+(h-d)/2+'px;'+(sg<0?'left:'+(gap-t-r)+'px':'left:'+(t-r)+'px');
    g.style.left=(sg<0?gap-t-r+(d-22)/2:t-r+(d-22)/2)+'px';
  }else{u.querySelector('.swg').style.opacity=Math.min(1,gap/46)}
}
function swEnd(s,ms){
  cancelAnimationFrame(s.raf);
  const row=s.row;
  const clean=()=>{row.style.transform='';row.style.transformOrigin='';row.style.willChange='';row.style.transition='';row.style.opacity='';row.style.height='';row.style.overflow='';row.classList.remove('swing');if(s.u)s.u.remove();document.documentElement.classList.remove('swdrag')};
  return clean;
}
const SPRING='cubic-bezier(.34,1.45,.5,1)';
function swBack(s,done){
  const row=s.row;s.settle=true;
  const cur=getComputedStyle(row).transform;
  s.u.classList.add('back');
  const a=row.animate([{transform:cur==='none'?'none':cur},{transform:'translate3d(0,0,0)'}],{duration:480,easing:SPRING});
  row.style.transform='';row.style.transformOrigin='';
  swFollow(s);
  const fin=()=>{cancelAnimationFrame(s.raf);const c=swEnd(s);c();if(done)done()};
  a.onfinish=fin;a.oncancel=fin;
}
function swDo(s,act){
  const info=s.info,row=s.row,kind=info.kind,id=info.id;
  if(act==='pin'){swBack(s,null);swPinToggle(row,info);return}
  if(act==='edit'){swBack(s,()=>{if(kind==='task')ACT.editTask({dataset:{id}});else if(kind==='client')ACT.editClient({dataset:{id}});else if(kind==='ptx')ACT.editPTx({dataset:{id}});else if(kind==='xf')ACT.editXfer({dataset:{id}});else ACT.editTx({dataset:{id}})});return}
  if(act==='del'){
    if(isDemoId(id)||demoOn()){swBack(s,null);toast('Son datos de ejemplo. Registra tu primer dato para empezar con los tuyos.');return}
    const sg=s.dx<0?-1:1,w=s.rect.width,h=s.rect.height;
    s.settle=false;cancelAnimationFrame(s.raf);s.u.classList.add('go');
    row.style.overflow='hidden';
    const out=row.animate([{transform:getComputedStyle(row).transform,opacity:1},{transform:'translate3d('+sg*w*1.05+'px,0,0)',opacity:0}],{duration:260,easing:'cubic-bezier(.5,0,.8,.4)',fill:'forwards'});
    s.u.animate([{opacity:1},{opacity:1,offset:.6},{opacity:0}],{duration:420,fill:'forwards'});
    haptic('warn');
    out.onfinish=()=>{
      const col=row.animate([{height:h+'px',paddingTop:getComputedStyle(row).paddingTop,paddingBottom:getComputedStyle(row).paddingBottom,opacity:0},{height:'0px',paddingTop:'0px',paddingBottom:'0px',opacity:0}],{duration:240,easing:'cubic-bezier(.4,0,.2,1)',fill:'forwards'});
      col.onfinish=()=>{
        const c=swEnd(s);c();
        const el={dataset:{id,sure:'1'},textContent:''};
        if(kind==='client')ACT.delClient(el);else if(kind==='task')ACT.delTask(el);else if(kind==='ptx')ACT.delPTx(el);else if(kind==='xf')ACT.delXfer(el);else ACT.delTx(el);
      };
    };
    return;
  }
  swBack(s,null);
}
function swClose(){const o=sw.open;if(!o)return;sw.open=null;swBack(o.s,null)}
function swRelease(vx){
  const s=sw.st;if(!s)return;sw.st=null;if(!s.on)return;
  sw.sup=performance.now()+350;
  const cfg=swCfg(s.dx),ad=Math.abs(s.dx),w=s.rect.width;
  const flick=Math.abs(vx)>.7&&ad>46&&Math.sign(vx)===Math.sign(s.dx);
  const go=cfg.act!=='off'&&(ad>=s.th||flick);
  if(!go){swBack(s,null);return}
  if(cfg.fx==='card'&&ad<w*.55&&cfg.act!=='pin'){
    /* se queda abierta mostrando el botón */
    const W=96,sg=s.dx<0?-1:1;s.settle=false;cancelAnimationFrame(s.raf);
    const cur=getComputedStyle(s.row).transform;
    const a=s.row.animate([{transform:cur},{transform:'translate3d('+sg*W+'px,0,0)'}],{duration:380,easing:SPRING,fill:'forwards'});
    s.u.classList.add('btn');s.u.style.pointerEvents='auto';s.u.style.width=W+'px';s.u.style.left=(sg<0?s.rect.right-W:s.rect.left)+'px';
    s.u.querySelector('.swg').style.cssText=(sg<0?'right:':'left:')+'18px;top:50%;--s:1;--r:0deg;opacity:1';
    a.onfinish=()=>{s.row.style.transform='translate3d('+sg*W+'px,0,0)';a.cancel()};
    sw.open={s,act:cfg.act};
    s.u.onclick=e=>{e.stopPropagation();const o=sw.open;sw.open=null;if(o){o.s.u.classList.remove('btn');swDo(o.s,o.act)}};
    return;
  }
  haptic('success');swDo(s,cfg.act);
}
document.addEventListener('pointerdown',e=>{
  if(!SWC.on)return;
  if(sw.open&&!(e.target.closest&&e.target.closest('.swu')))swClose();
  if(e.pointerType==='mouse'&&(!SWC.pc||e.button!==0))return;
  if(sw.st)return;
  const row=e.target.closest&&e.target.closest(SW_ROWS);if(!row)return;
  if(e.target.closest('input,select,textarea,a,label,.chk,.swu')||(e.target.closest('button')&&!row.matches('button')))return;
  if(row.closest('#overlay,#overlayR,.modal,#viewer'))return;
  sw.st={row,id:e.pointerId,x:e.clientX,y:e.clientY,on:false,pt:e.pointerType,lx:e.clientX,lt:performance.now(),vx:0,dead:false};
},true);
document.addEventListener('pointermove',e=>{
  const st=sw.st;if(!st||e.pointerId!==st.id||st.dead)return;
  const dx=e.clientX-st.x,dy=e.clientY-st.y;
  if(!st.on){
    if(Math.abs(dy)>9&&Math.abs(dy)>Math.abs(dx)){st.dead=true;sw.st=null;return}
    if(Math.abs(dx)<10||Math.abs(dx)<Math.abs(dy)*1.3)return;
    if(!st.row.isConnected){sw.st=null;return}
    const s=swStart(st.row,st);if(!s){sw.st=null;return}
    Object.assign(s,{id:st.id,x:st.x,on:true,vx:0,lx:e.clientX,lt:performance.now(),pt:st.pt});sw.st=s;
    try{st.row.setPointerCapture(e.pointerId)}catch(err){}
    haptic('tick');
  }
  const s=sw.st;const now=performance.now(),dt=now-s.lt;
  if(dt>0){s.vx=s.vx*.6+((e.clientX-s.lx)/dt)*.4}
  s.lx=e.clientX;s.lt=now;s.moved=true;
  const ddx=e.clientX-s.x;
  if(!s.raf2)s.raf2=requestAnimationFrame(()=>{s.raf2=0;if(sw.st===s)swPaint(s,ddx)});
  if(e.cancelable&&s.pt!=='touch')e.preventDefault();
},{passive:false});
['pointerup','pointercancel'].forEach(ty=>document.addEventListener(ty,e=>{
  const st=sw.st;if(!st||e.pointerId!==st.id)return;
  if(!st.on){sw.st=null;return}
  if(st.raf2){cancelAnimationFrame(st.raf2);st.raf2=0}
  if(ty==='pointercancel'){sw.st=null;swBack(st,null);return}
  swPaint(st,e.clientX-st.x);
  swRelease(st.vx);
},true));
document.addEventListener('click',e=>{if(performance.now()<sw.sup){e.stopPropagation();e.preventDefault()}},true);
document.addEventListener('scroll',()=>{if(sw.open)swClose()},{passive:true});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&sw.open){swClose()}},true);
/* trackpad: dos dedos en horizontal sobre una fila */
{
  let w=null,t=0;
  document.addEventListener('wheel',e=>{
    if(!SWC.on||!SWC.pc||Math.abs(e.deltaX)<Math.abs(e.deltaY)*1.6||Math.abs(e.deltaX)<2)return;
    if(!w){const row=e.target.closest&&e.target.closest(SW_ROWS);if(!row||row.closest('#overlay,#overlayR,.modal,#viewer'))return;const s=swStart(row,null);if(!s)return;s.on=true;s.moved=true;s.acc=0;s.vx=0;w=s;sw.st=null}
    e.preventDefault();
    w.acc-=e.deltaX;w.vx=-e.deltaX/16;
    swPaint(w,w.acc);clearTimeout(t);
    t=setTimeout(()=>{const s=w;w=null;sw.st=s;sw.sup=0;swRelease(s.vx*.5)},140);
  },{passive:false});
}
/* pista: la primera fila se asoma un momento para enseñar el gesto */
function swHint(force){
  if(!SWC.on||(!force&&!SWC.hint))return;
  let n=0;try{n=+localStorage.getItem('euko-swhint')||0}catch(e){}
  if(!force&&(n>=3||!matchMedia('(pointer:coarse)').matches))return;
  const rows=[].slice.call(document.querySelectorAll('#view '+SW_ROWS.split(',').join(',#view ')));
  const row=rows.find(r=>{const b=r.getBoundingClientRect();return b.top>90&&b.bottom<innerHeight-100&&b.height>20});
  if(!row||sw.st||sw.open)return;
  const dir=SWC.l.act!=='off'?-1:1,s=swStart(row,null,true);if(!s)return;
  if(!force)try{localStorage.setItem('euko-swhint',String(n+1))}catch(e){}
  const peak=Math.min(s.th*.85,86)*dir,t0=performance.now(),D=1200;
  const f=now=>{
    if(!row.isConnected||sw.st){swEnd(s)();return}
    const k=Math.min(1,(now-t0)/D),v=k<.42?(1-Math.pow(1-k/.42,3)):Math.pow(1-(k-.42)/.58,2);
    swPaint(s,peak*v);
    if(k<1)requestAnimationFrame(f);else swEnd(s)();
  };
  requestAnimationFrame(f);
}
document.addEventListener('change',e=>{const k=e.target.dataset&&e.target.dataset.swc;if(!k)return;const [s,f]=k.split('.');if(SWC[s]&&f){SWC[s][f]=e.target.value;swSave();haptic('tap')}});
let swHintT=0;
const swSchedule=()=>{clearTimeout(swHintT);swHintT=setTimeout(swHint,1600)};

/* ===== desplegables elegantes: reemplazan el menú nativo de todos los <select> ===== */
const DDS={m:null,sel:null,btn:null,idx:-1,ty:'',tt:0};
const DD_CHEV='<svg class="ddc" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
function ddLabel(sel){const o=sel.options[sel.selectedIndex];return o?o.text:''}
function ddEnhance(sel){
  if(sel.dataset.dd||sel.multiple||sel.size>1||sel.classList.contains('dd-skip'))return;
  sel.dataset.dd='1';
  const w=document.createElement('span');w.className='dd';
  const b=document.createElement('button');b.type='button';b.className='ddb';b.setAttribute('aria-haspopup','listbox');b.setAttribute('aria-expanded','false');
  const lab=sel.getAttribute('aria-label')||(sel.closest('label')&&sel.closest('label').textContent.trim().slice(0,40))||'Elegir';b.setAttribute('aria-label',lab);
  b.innerHTML='<span class="ddl"></span>'+DD_CHEV;
  sel.parentNode.insertBefore(w,sel);w.appendChild(b);w.appendChild(sel);
  sel.tabIndex=-1;sel.setAttribute('aria-hidden','true');
  const upd=(anim)=>{const l=b.firstChild,t=ddLabel(sel);if(l.textContent!==t){l.textContent=t;if(anim){w.classList.remove('chg');void w.offsetWidth;w.classList.add('chg')}}
    const o=sel.options[sel.selectedIndex];w.classList.toggle('ddempty',!o||o.value==='');w.classList.toggle('dis',sel.disabled);b.disabled=sel.disabled};
  sel._dd=upd;upd(false);
  new MutationObserver(()=>upd(false)).observe(sel,{childList:true,subtree:true,attributes:true,attributeFilter:['disabled']});
  b.addEventListener('click',e=>{e.preventDefault();DDS.m&&DDS.sel===sel?ddClose(true):ddOpen(sel,b)});
  b.addEventListener('keydown',e=>{if(e.key==='ArrowDown'||e.key==='ArrowUp'||e.key==='Enter'||e.key===' '){e.preventDefault();ddOpen(sel,b)}});
}
function ddScan(root){(root.matches&&root.matches('select')?[root]:[].slice.call(root.querySelectorAll?root.querySelectorAll('select'):[])).forEach(ddEnhance)}
(function(){
  /* si el código cambia el valor desde JS, la etiqueta se actualiza */
  ['value','selectedIndex'].forEach(k=>{const d=Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,k);if(!d||!d.set)return;Object.defineProperty(HTMLSelectElement.prototype,k,{get:d.get,set(v){d.set.call(this,v);if(this._dd)this._dd(false)},configurable:true})});
  let q=0;const pend=new Set();
  const mo=new MutationObserver(ms=>{ms.forEach(m=>m.addedNodes.forEach(n=>{if(n.nodeType===1)pend.add(n)}));if(!q)q=requestAnimationFrame(()=>{q=0;pend.forEach(n=>{if(n.isConnected)ddScan(n)});pend.clear()})});
  const start=()=>{ddScan(document.body);mo.observe(document.body,{childList:true,subtree:true})};
  if(document.body)start();else document.addEventListener('DOMContentLoaded',start);
})();
/* ===== selector de fecha elegante (reemplaza el calendario nativo; hoja inferior en móvil) ===== */
const DPS={m:null,inp:null,btn:null,mode:'d',y:0,mo:0,bd:null};
const MES_L=['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
const DP_CAL='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="3.5"/><path d="M8 3v4M16 3v4M3.5 10h17"/></svg>';
function dpFmt(v){if(!/^\d{4}-\d{2}-\d{2}$/.test(v||''))return '';const p=v.split('-'),d=new Date(+p[0],+p[1]-1,+p[2]);return DIAS_C[d.getDay()]+' '+d.getDate()+' '+MESES_C[d.getMonth()]+' '+p[0]}
function dpEnhance(inp){
  if(inp.dataset.dp)return;inp.dataset.dp='1';
  const w=document.createElement('span');w.className='dp';
  const b=document.createElement('button');b.type='button';b.className='dpb';b.setAttribute('aria-haspopup','dialog');b.setAttribute('aria-expanded','false');
  const lab=(inp.closest('label')&&inp.closest('label').textContent.trim().slice(0,30))||inp.getAttribute('aria-label')||'Fecha';b.setAttribute('aria-label',lab);
  b.innerHTML='<span class="dpl"></span><i class="dpi">'+DP_CAL+'</i>';
  inp.parentNode.insertBefore(w,inp);w.appendChild(b);w.appendChild(inp);inp.tabIndex=-1;inp.setAttribute('aria-hidden','true');
  const upd=()=>{const l=b.firstChild,t=dpFmt(inp.value);l.textContent=t||'Elegir fecha';w.classList.toggle('dpempty',!t);b.disabled=inp.disabled};
  inp._dp=upd;upd();
  new MutationObserver(upd).observe(inp,{attributes:true,attributeFilter:['value','disabled']});
  inp.addEventListener('change',upd);inp.addEventListener('input',upd);
  b.addEventListener('click',e=>{e.preventDefault();DPS.m&&DPS.inp===inp?dpClose(true):dpOpen(inp,b)});
}
(function(){
  const d=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value');
  if(d&&d.set)Object.defineProperty(HTMLInputElement.prototype,'value',{get:d.get,set(v){d.set.call(this,v);if(this._dp)this._dp()},configurable:true});
  const scan=r=>{(r.matches&&r.matches('input[type=date]')?[r]:[].slice.call(r.querySelectorAll?r.querySelectorAll('input[type=date]'):[])).forEach(dpEnhance)};
  let q=0;const pend=new Set();
  const mo=new MutationObserver(ms=>{ms.forEach(m=>m.addedNodes.forEach(n=>{if(n.nodeType===1)pend.add(n)}));if(!q)q=requestAnimationFrame(()=>{q=0;pend.forEach(n=>{if(n.isConnected)scan(n)});pend.clear()})});
  const go=()=>{scan(document.body);mo.observe(document.body,{childList:true,subtree:true})};
  if(document.body)go();else document.addEventListener('DOMContentLoaded',go);
  document.addEventListener('click',e=>{const lb=e.target.closest&&e.target.closest('label');if(lb&&!e.target.closest('input,textarea,button,a,select,.dpm')){const bb=lb.querySelector('.dpb');if(bb){e.preventDefault();bb.click()}}},true);
})();
function dpGrid(){
  const inp=DPS.inp,y=DPS.y,mo=DPS.mo,sel=inp.value,t=today(),mn=inp.min||'',mx=inp.max||'';
  const head='<div class="dp-h"><button type="button" class="dp-nv" data-dp="prev" aria-label="Anterior">‹</button><button type="button" class="dp-ti" data-dp="mode">'+(DPS.mode==='d'?MES_L[mo]+' '+y:y)+'<i>'+'<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg></i></button><button type="button" class="dp-nv" data-dp="next" aria-label="Siguiente">›</button></div>';
  let body='';
  if(DPS.mode==='m'){body='<div class="dp-ms">'+MESES_C.map((m,i)=>'<button type="button" class="dp-m'+(i===mo?' on':'')+'" data-dp="pm" data-i="'+i+'">'+m+'</button>').join('')+'</div>'}
  else{const first=new Date(y,mo,1),off=(first.getDay()+6)%7,dim=new Date(y,mo+1,0).getDate();
    body='<div class="dp-w">'+['L','M','M','J','V','S','D'].map(x=>'<span>'+x+'</span>').join('')+'</div><div class="dp-g">';
    for(let i=0;i<off;i++)body+='<span></span>';
    for(let n=1;n<=dim;n++){const v=y+'-'+String(mo+1).padStart(2,'0')+'-'+String(n).padStart(2,'0'),dis=(mn&&v<mn)||(mx&&v>mx);
      body+='<button type="button" class="dp-d'+(v===sel?' on':'')+(v===t?' now':'')+'" data-dp="pd" data-v="'+v+'"'+(dis?' disabled':'')+'>'+n+'</button>'}
    body+='</div>'}
  const foot='<div class="dp-f"><button type="button" class="dp-fb" data-dp="today">Hoy</button>'+(inp.required?'':'<button type="button" class="dp-fb" data-dp="clear">Limpiar</button>')+'</div>';
  return head+body+(DPS.mode==='d'?foot:'');
}
function dpOpen(inp,btn){
  dpClose(false,true);if(inp.disabled)return;
  const v=/^\d{4}-\d{2}-\d{2}$/.test(inp.value)?inp.value:today(),p=v.split('-');DPS.y=+p[0];DPS.mo=+p[1]-1;DPS.mode='d';DPS.inp=inp;DPS.btn=btn;
  const mob=matchMedia('(max-width:700px)').matches,m=document.createElement('div');m.className='dpm'+(mob?' sheet':'');m.setAttribute('role','dialog');m.setAttribute('aria-label','Elegir fecha');m.tabIndex=-1;
  m.innerHTML=(mob?'<div class="dd-grab"></div>':'')+'<div class="dp-in">'+dpGrid()+'</div>';
  if(mob){const bd=document.createElement('div');bd.className='dpbd';document.body.appendChild(bd);DPS.bd=bd;bd.addEventListener('pointerdown',()=>dpClose(true));void bd.offsetWidth;bd.classList.add('on')}
  document.body.appendChild(m);DPS.m=m;DPS.inp=inp;DPS.btn=btn;
  btn.setAttribute('aria-expanded','true');btn.parentNode.classList.add('open');
  if(!mob){const r=btn.getBoundingClientRect(),vw=innerWidth,vh=innerHeight,w=Math.min(Math.max(r.width,300),vw-16),h=m.offsetHeight;
    m.style.width=w+'px';m.style.left=Math.max(8,Math.min(r.left,vw-w-8))+'px';
    const below=vh-r.bottom-10,above=r.top-10,up=below<h&&above>below;
    if(up){m.style.bottom=(vh-r.top+8)+'px';m.dataset.up='1'}else m.style.top=(r.bottom+8)+'px'}
  void m.offsetWidth;m.classList.add('open');haptic('tap');
  m.addEventListener('click',dpClick);
}
function dpRender(){const m=DPS.m;if(!m)return;const c=m.querySelector('.dp-in');c.innerHTML=dpGrid();c.classList.remove('flip');void c.offsetWidth;c.classList.add('flip')}
function dpSet(v){const inp=DPS.inp;if(!inp)return;const ch=inp.value!==v;inp.value=v;if(inp._dp)inp._dp();if(ch){inp.dispatchEvent(new Event('input',{bubbles:true}));inp.dispatchEvent(new Event('change',{bubbles:true}))}haptic('nav');dpClose(true)}
function dpClick(e){const t=e.target.closest('[data-dp]');if(!t||t.disabled)return;const k=t.dataset.dp;
  if(k==='prev'||k==='next'){const s=k==='next'?1:-1;if(DPS.mode==='m')DPS.y+=s;else{DPS.mo+=s;if(DPS.mo<0){DPS.mo=11;DPS.y--}if(DPS.mo>11){DPS.mo=0;DPS.y++}}dpRender()}
  else if(k==='mode'){DPS.mode=DPS.mode==='d'?'m':'d';dpRender()}
  else if(k==='pm'){DPS.mo=+t.dataset.i;DPS.mode='d';dpRender()}
  else if(k==='pd')dpSet(t.dataset.v);
  else if(k==='today'){const v=today(),i=DPS.inp;if((i.min&&v<i.min)||(i.max&&v>i.max))return;dpSet(v)}
  else if(k==='clear')dpSet('')}
function dpClose(focus,instant){const m=DPS.m;if(!m)return;const b=DPS.btn,bd=DPS.bd;DPS.m=null;DPS.inp=null;DPS.btn=null;DPS.bd=null;
  if(b){b.setAttribute('aria-expanded','false');b.parentNode&&b.parentNode.classList.remove('open');if(focus&&b.isConnected)try{b.focus({preventScroll:true})}catch(e){}}
  if(bd){bd.classList.remove('on');setTimeout(()=>bd.remove(),260)}
  if(instant){m.remove();return}
  m.classList.remove('open');m.classList.add('out');setTimeout(()=>m.remove(),260)}
document.addEventListener('pointerdown',e=>{if(DPS.m&&!e.target.closest('.dpm,.dpb'))dpClose(false)},true);
document.addEventListener('keydown',e=>{if(DPS.m&&e.key==='Escape'){e.preventDefault();e.stopPropagation();dpClose(true)}},true);
addEventListener('resize',()=>dpClose(false,true));
document.addEventListener('scroll',e=>{if(DPS.m&&!(e.target.closest&&e.target.closest('.dpm'))&&!DPS.m.classList.contains('sheet'))dpClose(false)},true);

function ddItems(sel){
  const out=[];let i=0;
  [].slice.call(sel.children).forEach(c=>{
    if(c.tagName==='OPTGROUP'){out.push({g:c.label});[].slice.call(c.children).forEach(o=>{out.push({o,i:[].indexOf.call(sel.options,o)})})}
    else if(c.tagName==='OPTION')out.push({o:c,i:[].indexOf.call(sel.options,c)});
  });
  return out;
}
function ddOpen(sel,btn){
  ddClose(false,true);
  if(sel.disabled)return;
  const m=document.createElement('div');m.className='ddmenu';m.setAttribute('role','listbox');m.tabIndex=-1;
  const cur=sel.selectedIndex;let n=0;
  m.innerHTML=ddItems(sel).map(x=>{
    if(x.g!==undefined)return '<div class="ddg">'+esc(x.g)+'</div>';
    const on=x.i===cur,dis=x.o.disabled;
    return '<button type="button" role="option" class="ddo'+(on?' on':'')+'" aria-selected="'+on+'"'+(dis?' disabled':'')+' data-i="'+x.i+'" style="--n:'+Math.min(n++,9)+'"><span class="ddt">'+esc(x.o.text)+'</span><span class="ddk"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 5 5 9-10"/></svg></span></button>';
  }).join('');
  document.body.appendChild(m);
  const r=btn.getBoundingClientRect(),vw=innerWidth,vh=innerHeight;
  const wMin=Math.max(r.width,190),w=Math.min(wMin,vw-16);
  m.style.minWidth=w+'px';
  const mh=Math.min(m.scrollHeight,Math.min(340,vh-24));
  const below=vh-r.bottom-10,above=r.top-10,up=below<Math.min(mh,220)&&above>below;
  const left=Math.max(8,Math.min(r.left,vw-w-8));
  m.style.left=left+'px';m.style.maxHeight=Math.max(120,Math.min(340,(up?above:below)))+'px';
  if(up){m.style.bottom=(vh-r.top+8)+'px';m.dataset.up='1'}else{m.style.top=(r.bottom+8)+'px'}
  m.style.transformOrigin=(up?'50% 100%':'50% 0')+'';
  DDS.m=m;DDS.sel=sel;DDS.btn=btn;DDS.idx=cur;
  btn.setAttribute('aria-expanded','true');btn.parentNode.classList.add('open');
  void m.offsetWidth;m.classList.add('open');
  const on=m.querySelector('.ddo.on');if(on)on.scrollIntoView({block:'nearest'});
  m.focus({preventScroll:true});
  m.addEventListener('click',e=>{const o=e.target.closest('.ddo');if(!o||o.disabled)return;ddPick(+o.dataset.i)});
  m.addEventListener('pointermove',e=>{const o=e.target.closest('.ddo');if(o)ddHi(o)});
  haptic('tap');
}
function ddHi(o){const m=DDS.m;if(!m)return;m.querySelectorAll('.ddo.hi').forEach(x=>x.classList.remove('hi'));if(o){o.classList.add('hi');o.scrollIntoView({block:'nearest'})}}
function ddPick(i){
  const sel=DDS.sel,m=DDS.m;if(!sel||!m)return;
  const o=m.querySelector('.ddo[data-i="'+i+'"]');if(o){m.querySelectorAll('.ddo.on').forEach(x=>x.classList.remove('on'));o.classList.add('on','pick')}
  const ch=sel.selectedIndex!==i;
  haptic('nav');
  setTimeout(()=>{
    if(ch){sel.selectedIndex=i;sel._dd&&sel._dd(true);sel.dispatchEvent(new Event('input',{bubbles:true}));sel.dispatchEvent(new Event('change',{bubbles:true}))}
    ddClose(true);
  },ch?170:60);
}
function ddClose(focus,instant){
  const m=DDS.m;if(!m)return;
  const b=DDS.btn;DDS.m=null;DDS.sel=null;
  if(b){b.setAttribute('aria-expanded','false');b.parentNode&&b.parentNode.classList.remove('open');if(focus&&b.isConnected)try{b.focus({preventScroll:true})}catch(e){}}
  if(instant||reduced()){m.remove();return}
  m.classList.remove('open');m.classList.add('out');setTimeout(()=>m.remove(),260);
}
document.addEventListener('pointerdown',e=>{if(DDS.m&&!e.target.closest('.ddmenu,.ddb'))ddClose(false)},true);
document.addEventListener('scroll',e=>{if(DDS.m&&!(e.target.closest&&e.target.closest('.ddmenu')))ddClose(false)},true);
addEventListener('resize',()=>ddClose(false,true));
document.addEventListener('keydown',e=>{
  const m=DDS.m;if(!m)return;
  const os=[].slice.call(m.querySelectorAll('.ddo:not([disabled])'));if(!os.length)return;
  const hi=m.querySelector('.ddo.hi')||m.querySelector('.ddo.on'),ix=os.indexOf(hi);
  if(e.key==='Escape'){e.preventDefault();e.stopPropagation();ddClose(true)}
  else if(e.key==='ArrowDown'){e.preventDefault();ddHi(os[Math.min(os.length-1,ix+1)])}
  else if(e.key==='ArrowUp'){e.preventDefault();ddHi(os[Math.max(0,ix-1)])}
  else if(e.key==='Home'){e.preventDefault();ddHi(os[0])}
  else if(e.key==='End'){e.preventDefault();ddHi(os[os.length-1])}
  else if(e.key==='Enter'||e.key===' '){e.preventDefault();const o=m.querySelector('.ddo.hi')||hi;if(o)ddPick(+o.dataset.i)}
  else if(e.key==='Tab'){ddClose(false,true)}
  else if(e.key.length===1){DDS.ty+=e.key.toLowerCase();clearTimeout(DDS.tt);DDS.tt=setTimeout(()=>DDS.ty='',600);const f=os.find(o=>o.textContent.trim().toLowerCase().startsWith(DDS.ty));if(f)ddHi(f)}
},true);

/* ===== Liquid Glass: refracción de borde (Chromium de escritorio), reflejo que sigue al puntero y lente líquida ===== */
(function(){
  const root=document.documentElement;
  /* 2.5.7 · modo compatible (WebView / Comet): sin refracción SVG ni backdrop-filter fuera de las barras */
  const sgUA=/; wv\)|Median|GoNative|Comet|Perplexity/i.test(navigator.userAgent);
  window.__sgpu=()=>{let v=null;try{v=localStorage.getItem('euko-sgpu')}catch(e){}return v==='1'||(v!=='0'&&sgUA)};
  document.documentElement.classList.toggle('sgpu',window.__sgpu());
  const isChromium=!!(window.chrome||(navigator.userAgentData&&navigator.userAgentData.brands&&navigator.userAgentData.brands.some(b=>/Chromium|Google Chrome/.test(b.brand))));
  const desk=()=>matchMedia('(hover:hover) and (min-width:901px)').matches;
  const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
  /* mapa de desplazamiento: en el borde empuja la muestra hacia adentro con perfil de lente convexa; en el centro es neutro */
  function lgMap(w,h,r,bz){
    const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');
    const im=x.createImageData(w,h),d=im.data,cx=w/2,cy=h/2,ax=w/2-r,ay=h/2-r;
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      const px=i+.5-cx,py=j+.5-cy,qx=Math.abs(px)-ax,qy=Math.abs(py)-ay;
      let nx=0,ny=0,sd;
      if(qx>0&&qy>0){const l=Math.hypot(qx,qy);nx=Math.sign(px)*qx/l;ny=Math.sign(py)*qy/l;sd=l-r}
      else if(qx>qy){nx=Math.sign(px);sd=qx-r}else{ny=Math.sign(py);sd=qy-r}
      const dist=-sd,k=(j*w+i)*4;
      let m=0;if(dist>=0&&dist<bz){const t=1-dist/bz;m=t*t*(3-2*t)*t}
      d[k]=Math.max(0,Math.min(255,128-nx*m*127));d[k+1]=Math.max(0,Math.min(255,128-ny*m*127));d[k+2]=128;d[k+3]=255}
    x.putImageData(im,0,0);return c.toDataURL()}
  const jobs=[];
  /* el mapa se genera a media resolución (es un degradado suave) y se actualiza en cada cuadro mientras la barra cambia de ancho,
     así la refracción acompaña al borde y no hay salto al terminar la animación */
  function setup(el,id,r,bz){
    const fi=document.getElementById('lgi-'+id);if(!el||!fi)return;
    let lw=0,lh=0;
    const run=()=>{const w=Math.round(el.offsetWidth),h=Math.round(el.offsetHeight);if(!w||!h||(w===lw&&h===lh))return;lw=w;lh=h;
      fi.setAttribute('width',w);fi.setAttribute('height',h);
      const u=lgMap(Math.max(8,w>>1),Math.max(8,h>>1),r/2,bz/2);fi.setAttribute('href',u);fi.setAttributeNS('http://www.w3.org/1999/xlink','href',u)};
    let st=0;new ResizeObserver(()=>{run();clearTimeout(st);st=setTimeout(run,120)}).observe(el);run();jobs.push(run)}
  function enable(){
    if(!isChromium||root.classList.contains('sgpu')){root.classList.remove('lgx');return}
    const top=document.querySelector('.top.glass'),dock=document.querySelector('.dock.glass');
    if(!top||!dock)return;
    if(!enable.done){enable.done=1;setup(top,'top',32,22);setup(dock,'dock',24,18)}
    root.classList.add('lgx');jobs.forEach(f=>f())}
  /* el reflejo sigue al puntero */
  let raf=0,pe=null;
  function glow(e){if(e.pointerType&&e.pointerType!=='mouse')return;pe={el:e.currentTarget,x:e.clientX,y:e.clientY};if(raf)return;raf=requestAnimationFrame(()=>{raf=0;const el=pe.el,b=el.getBoundingClientRect();
    el.style.setProperty('--lx',(pe.x-b.left).toFixed(0)+'px');el.style.setProperty('--ly',(pe.y-b.top).toFixed(0)+'px')})}
  function bindGlow(){document.querySelectorAll('.top.glass,.dock.glass').forEach(el=>{if(el._lg)return;el._lg=1;
    el.addEventListener('pointermove',glow,{passive:true});
    el.addEventListener('pointerleave',()=>{el.style.removeProperty('--lx');el.style.removeProperty('--ly')},{passive:true})})}
  /* lente líquida: el indicador se estira en el sentido del movimiento y vuelve a su forma */
  window.lgStretch=function(lens,vertical,dist){
    if(reduce||!lens||!lens.animate||!lens.classList.contains('ready'))return;
    const k=Math.min(.42,.1+Math.abs(dist)/420);
    const a=vertical?['1 1','.9 '+(1+k),'1 1']:[ '1 1',(1+k)+' .9','1 1'];
    lens.animate([{scale:a[0]},{scale:a[1],offset:.38},{scale:a[2]}],{duration:560,easing:'cubic-bezier(.22,1,.36,1)'})};
  const go=()=>{enable();bindGlow()};document.addEventListener('euko-lgx',()=>setTimeout(go,30));
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(go,60));else setTimeout(go,60);
  matchMedia('(min-width:901px)').addEventListener&&matchMedia('(min-width:901px)').addEventListener('change',go);
  window.addEventListener('resize',()=>{clearTimeout(go.t);go.t=setTimeout(go,200)});
})();

/* ===== móvil: botón "más" de la barra superior (bandeja, modo, valores, tema y ajustes) ===== */
function barOn(k){try{return localStorage.getItem(k)!=='0'}catch(e){return true}}
(function(){let ly=scrollY,tk=0;const r=document.documentElement,mob=()=>matchMedia('(max-width:700px)').matches;
  addEventListener('scroll',()=>{if(tk)return;tk=requestAnimationFrame(()=>{tk=0;const y=Math.max(0,scrollY),dy=y-ly;
    if(!mob()){r.classList.remove('hd-dock','top-open');ly=y;return}
    const mx=document.documentElement.scrollHeight-innerHeight;if(scrollY<0||scrollY>mx+1){return}
    if(Math.abs(dy)>16){const dn=dy>0&&y>90;const want=dn&&barOn('euko-hdd');if(want!==r.classList.contains('hd-dock'))r.classList.toggle('hd-dock',want);if(Math.abs(dy)>16)closeTop();ly=y}
    if(y<30)r.classList.remove('hd-dock');
    if(innerHeight+y>=document.documentElement.scrollHeight-4)r.classList.remove('hd-dock')})},{passive:true});
  function closeTop(){if(!r.classList.contains('top-open'))return;r.classList.remove('top-open');document.querySelectorAll('.vlogo').forEach(l=>l.setAttribute('aria-expanded','false'))}
  window.__topToggle=()=>{if(!mob())return;const lg=document.querySelector('.vlogo');if(!lg)return;
    if(r.classList.contains('top-open')){closeTop();return}
    const b=lg.getBoundingClientRect();r.style.setProperty('--ox',(b.right+8)+'px');r.style.setProperty('--oy',(b.top+(b.height-38)/2)+'px');
    r.classList.add('top-open');document.querySelectorAll('.vlogo').forEach(l=>{l.classList.remove('go');void l.offsetWidth;l.classList.add('go');l.setAttribute('aria-expanded','true')});try{navigator.vibrate&&navigator.vibrate(8)}catch(e){}};
  document.addEventListener('click',e=>{if(!r.classList.contains('top-open'))return;
    if(e.target.closest('.vlogo'))return;
    if(e.target.closest('.top')){setTimeout(closeTop,260);return}
    if(e.target.closest('#moremenu,#thmenu,.pf-menu'))return;closeTop()},true);
  addEventListener('keydown',e=>{if(e.key==='Escape')closeTop()});
})();
function moreHtml(){
  const m=document.documentElement.getAttribute('data-mode')||'negocio',ib=$('#inboxbtn'),bd=ib&&ib.getAttribute('data-badge');
  const modes=[['negocio','Negocio','briefcase'],['personal','Personal','person'],['global','Global','globe']];
  const tile=(act,ic,t,sub,extra)=>'<button type="button" role="menuitem" class="mmt" data-act="'+act+'"'+(extra||'')+'><span class="mmi">'+ico(ic)+'</span><span class="mml"><b>'+t+'</b>'+(sub?'<small>'+sub+'</small>':'')+'</span></button>';
  return '<div class="mmh">Modo de trabajo</div><div class="mmm" role="group">'+modes.map((x,i)=>'<button type="button" class="mmo'+(x[0]===m?' on':'')+'" data-act="setMode" data-v="'+x[0]+'" style="--i:'+i+'" aria-pressed="'+(x[0]===m)+'">'+ico(x[2])+'<span>'+x[1]+'</span></button>').join('')+'</div>'
   +'<div class="mmg">'+tile('settings','gear','Configuración','Respaldo, datos y ajustes')+tile('personal','palette','Personalización','Barra inferior, tema y más')+'</div>';
}

/* panel «Modo de trabajo» (móvil): modos + Personalización + Configuración en una sola vista */
const WKMODES=[['negocio','Negocio','briefcase'],['personal','Personal','person'],['global','Global','globe']];
function workHtml(){
  const m=document.documentElement.getAttribute('data-mode')||'negocio';
  const mh=/^<div class="mh">.*?<\/div>/;
  const per=personalForm().replace(mh,'');
  const cfg=settingsForm().replace(mh,'').replace(/<div class="setsec"><h3>Personalización<\/h3>.*?<\/div><\/div>/,'');
  return '<div class="mh"><h2>Modo de trabajo</h2>'+xbtn+'</div>'
   +'<div class="wk-modes" role="group" aria-label="Modo de trabajo">'+WKMODES.map((x,i)=>'<button type="button" class="wk-mo'+(x[0]===m?' on':'')+'" data-act="wkMode" data-v="'+x[0]+'" aria-pressed="'+(x[0]===m)+'">'+ico(x[2])+'<span>'+x[1]+'</span></button>').join('')+'</div>'
   +'<div class="wk-tabs" role="group" aria-label="Ir a"><button type="button" class="chip" data-act="wkGo" data-t="#wk-per">'+ico('palette')+'Personalización</button><button type="button" class="chip" data-act="wkGo" data-t="#wk-cfg">'+ico('gear')+'Configuración</button></div>'
   +'<div class="wk-sec" id="wk-per"><h2 class="wk-h">Personalización</h2>'+per+'</div>'
   +'<div class="wk-sec" id="wk-cfg"><h2 class="wk-h">Configuración</h2>'+cfg+'</div>';
}
function openWork(){
  if(isOpen(ov)&&ov.querySelector('.modal.wk')){closeOverlay(true);return}
  closeQuick();themeMenu(false);moreMenu(false);
  closeOverlay(true);openOverlay(workHtml(),true);
  const m=ov.querySelector('.modal');if(m)m.classList.add('wk');
}
function refreshWork(){
  const m=ov.querySelector('.modal.wk');if(!m)return;const st=m.scrollTop;
  m.innerHTML='<div class="grab" aria-hidden="true"></div>'+workHtml();m.scrollTop=st;
}
function moreMenu(open){
  let m=$('#moremenu');const b=$('#morebtn');
  if(open===false){if(m&&m.classList.contains('open')){m.classList.remove('open');document.body.classList.remove('mm');b&&b.setAttribute('aria-expanded','false')}return}
  if(!m){m=document.createElement('div');m.id='moremenu';m.className='moremenu glass';m.setAttribute('role','menu');m.setAttribute('aria-label','Más opciones');document.body.appendChild(m);
    m.addEventListener('click',e=>{if(e.target.closest('.mmt,.mmo'))setTimeout(()=>moreMenu(false),30)})}
  if(m.classList.contains('open')){moreMenu(false);return}
  themeMenu(false);m.innerHTML=moreHtml();
  const r=(b&&b.offsetWidth?b:$('.top')).getBoundingClientRect();m.style.top=(r.bottom+8)+'px';
  void m.offsetWidth;m.classList.add('open');document.body.classList.add('mm');b&&b.setAttribute('aria-expanded','true');
}
(function(){const ib=$('#inboxbtn'),mb=$('#morebtn');if(!ib||!mb||!window.MutationObserver)return;
  const sync=()=>{const n=ib.getAttribute('data-badge');if(n)mb.setAttribute('data-badge',n);else mb.removeAttribute('data-badge')};
  new MutationObserver(sync).observe(ib,{attributes:true,attributeFilter:['data-badge']});sync()})();
document.addEventListener('pointerdown',e=>{const m=$('#moremenu');if(m&&m.classList.contains('open')&&!e.target.closest('#moremenu,#morebtn'))moreMenu(false)},true);
document.addEventListener('keydown',e=>{if(e.key==='Escape')moreMenu(false)},true);
addEventListener('resize',()=>moreMenu(false));
addEventListener('scroll',()=>moreMenu(false),{passive:true});

/* ===== barra lateral: mantén pulsado un botón para moverlo ===== */
(function(){
  let st=null,block=0;
  const rail=()=>$('#rail');
  function start(){
    if(!st||st.drag)return;const b=st.b,r=rail();if(!r||!b.isConnected)return;
    st.drag=true;st.items=[...r.querySelectorAll('.rbtn')];st.i=st.items.indexOf(b);st.j=st.i;
    st.tops=st.items.map(x=>x.offsetTop);
    try{b.setPointerCapture(st.id)}catch(e){}
    r.classList.add('sorting');b.classList.add('rdrag');document.body.classList.add('rsort');
    haptic('tick');
  }
  function move(e){
    if(!st)return;
    if(!st.drag){if(Math.hypot(e.clientX-st.x,e.clientY-st.y)>7){clearTimeout(st.t);st=null}return}
    e.preventDefault();
    const dy=e.clientY-st.y,b=st.b,r=rail();
    b.style.transform='translateY('+dy+'px) scale(1.12)';
    const cur=st.tops[st.i]+dy,h=b.offsetHeight;let j=st.i;
    st.tops.forEach((t,k)=>{if(cur+h/2>t&&cur+h/2<t+h+12)j=k;});
    if(cur+h/2<st.tops[0])j=0;if(cur+h/2>st.tops[st.tops.length-1]+h)j=st.tops.length-1;
    if(j!==st.j){st.j=j;st.items.forEach((x,m)=>{if(x===b)return;let to=m;if(st.i<st.j&&m>st.i&&m<=st.j)to=m-1;else if(st.j<st.i&&m>=st.j&&m<st.i)to=m+1;x.style.transform=to===m?'':'translateY('+(st.tops[to]-st.tops[m])+'px)'});haptic('tick')}
  }
  function end(){
    if(!st)return;clearTimeout(st.t);const s=st;st=null;if(!s.drag)return;
    block=Date.now();const r=rail(),b=s.b;
    const before=s.items.map(x=>x.getBoundingClientRect().top);
    s.items.forEach(x=>{x.style.transition='none';x.style.transform=''});
    if(s.j!==s.i){const ref=s.items.filter(x=>x!==b)[s.j];if(s.j>=s.items.length-1&&!ref){r.appendChild(b)}else{const others=s.items.filter(x=>x!==b);if(s.j>=others.length)r.insertBefore(b,others[others.length-1].nextSibling);else r.insertBefore(b,others[s.j])}}
    const order=[...r.querySelectorAll('.rbtn')].map(railKey),sep=r.querySelector('.sep');
    if(sep){const all=[...r.querySelectorAll('.rbtn')],f=all.findIndex(x=>!x.dataset.p);if(f>0)r.insertBefore(sep,all[f]);else if(all[0])r.insertBefore(sep,all[0])}
    try{localStorage.setItem(RKEY,JSON.stringify(order.concat(railOrder().filter(k=>order.indexOf(k)<0))))}catch(e){}
    s.items.forEach((x,k)=>{const d=before[k]-x.getBoundingClientRect().top;x.style.transition='';if(d&&x.animate)x.animate([{transform:'translateY('+d+'px)'+(x===b?' scale(1.12)':'')},{transform:'none'}],{duration:260,easing:'cubic-bezier(.22,1,.36,1)'})});
    b.classList.remove('rdrag');r.classList.remove('sorting');document.body.classList.remove('rsort');
    try{navUI()}catch(err){}
    if(s.j!==s.i)haptic('success');
  }
  document.addEventListener('pointerdown',e=>{
    if(innerWidth<=900||(e.button&&e.button>0))return;
    const b=e.target.closest&&e.target.closest('#rail .rbtn');if(!b)return;
    st={b,x:e.clientX,y:e.clientY,id:e.pointerId,drag:false,t:setTimeout(start,430)};
  },true);
  document.addEventListener('pointermove',move,{passive:false});
  document.addEventListener('pointerup',end,true);document.addEventListener('pointercancel',end,true);
  document.addEventListener('click',e=>{if(Date.now()-block<350&&e.target.closest&&e.target.closest('#rail .rbtn')){e.stopPropagation();e.preventDefault()}},true);
  document.addEventListener('contextmenu',e=>{if(st&&st.drag)e.preventDefault()});
})();

/* ===== arranque ===== */
function setDateChip(){const d=new Date(),c=$('#dchip');c.textContent=DIASL[d.getDay()]+' '+d.getDate()+' '+MES[d.getMonth()];c.dataset.a=DIASL[d.getDay()].slice(0,3);c.dataset.b=d.getDate()+' '+MES[d.getMonth()].slice(0,3)}
$('#i-s').innerHTML=IC.search;
$('#gearbtn').innerHTML=ico('gear');$('#searchbtn').innerHTML=ico('search');(function(){const mb=$('#morebtn');const MI={negocio:'briefcase',personal:'person',global:'globe'},NM={negocio:'Negocio',personal:'Personal',global:'Global'};
  const sync=()=>{const m=document.documentElement.getAttribute('data-mode')||'negocio';mb.innerHTML=ico(MI[m]||'briefcase','mi')+'<span class="mbl">Trabajo</span>';mb.setAttribute('aria-label','Trabajo · modo '+(NM[m]||''));mb.title='Modo '+(NM[m]||'')};
  const mkSw=function(){const pb=$('#profilebtn');if(!mb||!pb||$('#modesw'))return;const sw=document.createElement('div');sw.id='modesw';sw.setAttribute('aria-hidden','true');sw.innerHTML='<i></i>';mb.parentNode.insertBefore(sw,mb);
    const R=document.documentElement,set=v=>R.setAttribute('data-sw',v);set('w');
    mb.addEventListener('click',()=>set('w'),true);pb.addEventListener('click',()=>set('p'),true)};
  mkSw();if(!$('#modesw')){setTimeout(mkSw,0);setTimeout(mkSw,700);setTimeout(mkSw,2000)}
  sync();if(window.MutationObserver)new MutationObserver(sync).observe(document.documentElement,{attributes:true,attributeFilter:['data-mode']})})();
setDateChip();
try{const t=localStorage.getItem('euko-theme');if(t==='dark'||t==='light')document.documentElement.setAttribute('data-theme',t)}catch(e){}
try{applyFont(curFont())}catch(e){}
applySkin();
const mq=matchMedia('(prefers-color-scheme: light)');mq.addEventListener&&mq.addEventListener('change',()=>{const r=document.documentElement;if(r.hasAttribute('data-sys')){r.classList.add('thx');clearTimeout(pickTheme.t);pickTheme.t=setTimeout(()=>r.classList.remove('thx'),520);setTheme(mq.matches?'light':'dark')}else setTheme(r.getAttribute('data-theme'))});
try{HIDE=localStorage.getItem('euko-hide')==='1'}catch(e){}
try{localStorage.setItem('euko-probe','1');localStorage.removeItem('euko-probe')}catch(e){meta.noStorage=true}
if(window.EUKOX_MODS){async function fileBlob(id){let b=null;try{b=await fget(id)}catch(e){}if(!b&&window.EUKOCloud&&cloudSession()){try{if(await EUKOCloud.fetchFile(id))b=await fget(id)}catch(e){}}return b}
ACT.tcTf=tcTfAct;ACT.tcFecha=tcFechaAct;ACT.tcYm=tcYmAct;ACT.tcZoom=tcZoomAct;ACT.tcBig=tcBigAct;ACT.tcBigX=tcBigClose;ACT.toggleVol=()=>{try{localStorage.setItem('euko-tcvol',tcVol()?'0':'1')}catch(e){}toast(tcVol()?'Volumen activado':'Volumen oculto');render(false)};
const I={dgHead,dgGroup,playTxFeedback,trade,candles,fsec,fhero,delta,filesBox,noteSec,setOwner:o=>{fOwner=o||'';draft=[]},flushDraft,dropFilesOf,clipHtml,fileBlob,viewFile,S,V,ACT,PANELS,VIEWS,ui,IC,ico,cop,copRaw,esc,uid,today,fdate,parse,addDays,addMonths,diffDays,pad,monthKey,mlong,mlabel,MESL,MES,DIASL,head,count,statusPill,donut,barChart,openOverlay,closeOverlay,toast,haptic,save,render,commit,snap,numOnly,group,kfmt,entPicker,logoHtml,ENT,entName,entById,dueInfo,pending,D,demoOn,navUI,buildNav,openPanel,refreshPanel,cname,drillA,xbtn,pnSec,pnK,pnEmpty,COLORS,hashColor,initials,resolveEnt,guardDemo,applyHide,closeQuick,get:{ov:()=>ov,curPanel:()=>curPanel,setDirty:()=>{ovDirty=true},navigate:v=>navigate(v)}};
  IXT=I;Object.defineProperty(I,'evScope',{set:f=>{evScopeFn=f},get:()=>evScopeFn});
  window.EUKOX_MODS.forEach(f=>{try{f(I)}catch(e){console.error('mod',e)}})}
if(DEMO_ON){document.documentElement.classList.add('is-demo');const dp=document.createElement('div');dp.className='demo-pill';dp.innerHTML='<i></i><b><span class="dl">MODO </span>DEMO</b><button type="button" data-act="demoExit">Salir</button>';document.body.appendChild(dp)}
load();

/* botón de valores (móvil): solo el ojo, alineado con el saludo */
(function(){
  const p=document.createElement('button');p.id='mpill';p.type='button';p.className='mpill';p.setAttribute('data-act','hide');document.body.appendChild(p);
  const upd=()=>{p.innerHTML=ico(HIDE?'eyeOff':'eye');p.classList.toggle('on',HIDE);p.setAttribute('aria-pressed',HIDE?'true':'false');p.setAttribute('aria-label',HIDE?'Valores ocultos. Toca para mostrarlos':'Ocultar valores')};
  const absTop=el=>{let y=0;while(el){y+=el.offsetTop;el=el.offsetParent}return y};
  const place=()=>{const h=document.querySelector('#view .vhead h1');if(!h)return;p.style.top=Math.round(absTop(h)+h.offsetHeight/2-p.offsetHeight/2)+'px'};
  const placeSoon=()=>{place();requestAnimationFrame(place);setTimeout(place,350)};
  upd();placeSoon();
  if(window.MutationObserver){new MutationObserver(upd).observe(document.documentElement,{attributes:true,attributeFilter:['class']});const v=document.querySelector('#view');if(v)new MutationObserver(placeSoon).observe(v,{childList:true})}
  addEventListener('resize',placeSoon);if(document.fonts&&document.fonts.ready)document.fonts.ready.then(place);
})();
buildNav();applyHide();
{const h=location.hash.slice(1);if(V[h]){ui.view=h;if(window.EUKOX&&EUKOX.viewMode)EUKOX.viewMode(h)}else if(window.EUKOX&&EUKOX.homeView)ui.view=EUKOX.homeView()}
render(true);saveUI(false);
window.addEventListener('hashchange',()=>navigate(location.hash.slice(1)));
window.addEventListener('storage',e=>{if(e.key===LS){load();render(false)}});
window.addEventListener('resize',()=>{navUI()});
matchMedia('(min-width:1300px)').addEventListener&&matchMedia('(min-width:1300px)').addEventListener('change',()=>{closeOverlay(true,'A',true);ovR.className='';ovR.innerHTML=''});
if('ResizeObserver' in window){const ro=new ResizeObserver(()=>navUI());ro.observe($('#dock'));ro.observe($('#rail'))}
document.fonts&&document.fonts.ready&&document.fonts.ready.then(()=>navUI());
let lastDay=today();
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&today()!==lastDay){const was=ui.day===lastDay;lastDay=today();if(was)ui.day=lastDay;setDateChip();render(false)}});

/* eventos de háptica: solo al tocar controles, al deslizar por la barra inferior y por las gráficas (nunca al hacer scroll) */
const HSEL='button,[data-act],a[href],label.btn,label.fadd,.dk,.rbtn,.plus,.cd,.fthumb,.bar-g,.seg-c,select,input[type=checkbox],input[type=radio],summary';
document.addEventListener('click',e=>{
  if(!e.isTrusted||e.detail===0||lastPT==='mouse')return;
  const t=e.target.closest&&e.target.closest(HSEL);if(!t||t.disabled||t.getAttribute('aria-disabled')==='true'||t.closest('.grab'))return;
  haptic(t.matches('.dk,.rbtn,.plus')?'nav':'tap');
},true);
/* deslizar el dedo por la barra inferior: tick al pasar de un botón a otro y se suelta sobre el que quieres */
{
  const dock=$('#dock');let s=null,sup=false;
  dock.addEventListener('click',e=>{if(sup){sup=false;e.stopPropagation();e.preventDefault()}},true);
  const under=(x,y)=>{const el=document.elementFromPoint(x,y);return el&&el.closest?el.closest('.dk,.plus'):null};
  dock.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse')return;const b=under(e.clientX,e.clientY);s=b?{start:b,cur:b,moved:false,id:e.pointerId}:null},{passive:true});
  dock.addEventListener('pointermove',e=>{
    if(!s||e.pointerId!==s.id)return;const b=under(e.clientX,e.clientY);if(!b||b===s.cur)return;
    s.cur=b;s.moved=true;haptic('tick');
    if(b.classList.contains('dk')){dock.querySelectorAll('.dk').forEach(x=>x.classList.toggle('on',x===b));placeLens(dock,'.dk')}
  },{passive:true});
  const end=e=>{
    if(!s||e.pointerId!==s.id)return;const r=s;s=null;
    if(e.type==='pointerup'&&r.moved&&r.cur!==r.start){r.cur.click();sup=true;setTimeout(()=>{sup=false},500)}else if(r.moved){navUI()}
  };
  dock.addEventListener('pointerup',end);dock.addEventListener('pointercancel',e=>{if(s&&e.pointerId===s.id){s=null;navUI()}});
}
/* gráficas: tick al deslizar horizontalmente de una barra/segmento a otro (el scroll vertical no vibra) */
{
  let c=null;const GS='.bar-g,.seg-c,.hbar';
  document.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'){c=null;return}const g=e.target.closest&&e.target.closest(GS);c=g?{g,x:e.clientX,y:e.clientY,on:false,id:e.pointerId}:null},{passive:true});
  document.addEventListener('pointermove',e=>{
    if(!c||e.pointerId!==c.id)return;
    if(!c.on){const dx=Math.abs(e.clientX-c.x),dy=Math.abs(e.clientY-c.y);if(dx>8&&dx>dy*1.2)c.on=true;else return}
    const el=document.elementFromPoint(e.clientX,e.clientY),g=el&&el.closest?el.closest(GS):null;
    if(g&&g!==c.g){c.g=g;haptic('tick')}
  },{passive:true});
  const stop=()=>{c=null};document.addEventListener('pointerup',stop,{passive:true});document.addEventListener('pointercancel',stop,{passive:true});
}
gcFiles();
if(cloudSession()&&!DEMO_ON){if(window.EUKOCloud)EUKOCloud.start(cloudApi);else cloudApi.status('off','nocloud')}
if(meta.recovered)setTimeout(()=>toast('Se recuperó la copia automática de tus datos'),600);
if(meta.noStorage)setTimeout(()=>toast('Este navegador no permite guardar datos. Descarga respaldos desde Ajustes.'),900);

/* ===== 2.6.2 · sin conexión, APK y dona interactiva ===== */
(function(){
  const de=document.documentElement,ua=navigator.userAgent||'';
  if(/median|gonative|; wv\)|WebView/i.test(ua)||(window.matchMedia&&matchMedia('(display-mode: standalone)').matches))de.classList.add('apk');
  /* sin conexión: todo se guarda aquí y, al volver la señal, se sincroniza solo */
  let wasOff=!navigator.onLine;
  const setNet=()=>{de.classList.toggle('offline',!navigator.onLine);saveUI(false)};
  setNet();
  window.addEventListener('offline',()=>{wasOff=true;setNet();toast('Sin conexión: puedes seguir trabajando, tus cambios se guardan aquí')});
  window.addEventListener('online',()=>{
    setNet();
    if(wasOff){wasOff=false;
      if(cloudSession()&&!DEMO_ON&&window.EUKOCloud){toast('Conexión restablecida · subiendo tus cambios…');try{EUKOCloud.syncNow()}catch(e){}}
      else toast('Conexión restablecida');
    }
  });
  if('serviceWorker' in navigator&&location.protocol!=='file:'){window.addEventListener('load',()=>{try{navigator.serviceWorker.register('sw.js').catch(()=>{})}catch(e){}})}
  /* dona: tocar o pasar el mouse sobre un segmento muestra su detalle en el centro */
  const pin=new WeakMap();
  function paint(w,i){
    const segs=[].slice.call(w.querySelectorAll('.seg-c')),rows=[].slice.call(w.querySelectorAll('.lg > *')),dt=w.querySelector('.dtxt>div');if(!dt||!segs.length)return;
    if(dt.dataset.o===undefined)dt.dataset.o=dt.innerHTML;
    w.classList.toggle('dact',i>=0);segs.forEach((c,k)=>c.classList.toggle('on',k===i));rows.forEach((r,k)=>r.classList.toggle('on',k===i));
    if(i<0||!segs[i]){dt.innerHTML=dt.dataset.o;return}
    const c=segs[i];dt.innerHTML='<b class="num dp">'+esc(c.dataset.p||'0')+'%</b><small class="dn">'+esc(c.dataset.k||'')+'</small><small class="dv num">'+kfmt(+c.dataset.v||0)+'</small>';
  }
  const idxOf=(el)=>{const w=el.closest('.donutwrap');if(!w)return null;const seg=el.closest('.seg-c'),row=el.closest('.lg > *');if(seg)return{w,i:[].indexOf.call(w.querySelectorAll('.seg-c'),seg)};if(row&&w.querySelector('.seg-c'))return{w,i:[].indexOf.call(w.querySelectorAll('.lg > *'),row)};return null};
  document.addEventListener('pointerover',e=>{if(e.pointerType!=='mouse')return;const r=idxOf(e.target);if(r&&r.i>=0)paint(r.w,r.i)});
  document.addEventListener('pointerout',e=>{if(e.pointerType!=='mouse')return;const r=idxOf(e.target);if(!r)return;const p=pin.get(r.w);paint(r.w,p===undefined?-1:p)});
  document.addEventListener('pointerdown',e=>{const r=idxOf(e.target);if(!r||r.i<0)return;pin.set(r.w,r.i);paint(r.w,r.i)},true);
  document.addEventListener('focusin',e=>{const r=idxOf(e.target);if(r&&r.i>=0)paint(r.w,r.i)});
})();
})();
