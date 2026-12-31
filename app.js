(function(){
var DEMO=!CONFIG.CLIENT_ID||location.hash==='#demo';
var WRITE=CONFIG.ESCRIURE===true; /* Si no és true, la web només llegeix. */
var DRIVE_FILE='https://www.googleapis.com/auth/drive.file';
var SCOPE='openid email profile '+DRIVE_FILE;
var SHEETS='https://sheets.googleapis.com/v4/spreadsheets/', DRIVE='https://www.googleapis.com/drive/v3/files';
var WEB_SHEET='COMPRES WEB', WEB_HEADER=['Data','ISBN','Títol','Autor/a','Exemplars','Qui el compra','Notes'];
var SKIP=/^(llegenda|clau web)$/i, MIME='application/vnd.google-apps.spreadsheet';
var $=function(id){return document.getElementById(id)};
var st=$('st'), out=$('out');
var books=[], busy=false, SHEET='', lastRaw='', lastIsbn=false, DATA=null, shown=[], picked=null, listY=0;
var IOS=/iP(hone|ad|od)/.test(navigator.userAgent)||(/Macintosh/.test(navigator.userAgent)&&navigator.maxTouchPoints>1);
var ICONA=navigator.standalone===true||matchMedia('(display-mode: standalone)').matches, ICONA_IOS=IOS&&ICONA; /* oberta des de la pantalla d'inici */
var USER=null, FULL=null, TOK=null, TOKEXP=0, tc=null, pending=[];
var LSU='ai-usuari', LSF='ai-full', LSK='verificador-qui';
function lsData(){return 'ai-dades:'+SHEET}
function lsGet(k){try{return localStorage.getItem(k)}catch(e){return null}}
function lsSet(k,v){try{localStorage.setItem(k,v)}catch(e){}}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function norm(s){return String(s==null?'':s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()}
function digits(s){return String(s==null?'':s).toUpperCase().replace(/[^0-9X]/g,'')}
/* La cel·la pot portar text al costat, com «9788413035505 (volum 2)»: només compta l'ISBN */
function isbnDe(s){var m=String(s==null?'':s).match(/97[89](?:[\s-]?\d){10}(?!\d)/);return m?digits(m[0]):digits(s)}
/* ISBN sencer i amb el dígit de control correcte */
function isbnBo(d){
  var s=0,i;
  if(/^97[89]\d{10}$/.test(d)){for(i=0;i<13;i++)s+=d[i]*(i%2?3:1);return s%10===0}
  if(/^\d{9}[\dX]$/.test(d)&&!/^97[89]/.test(d)){for(i=0;i<10;i++)s+=(d[i]==='X'?10:+d[i])*(10-i);return s%11===0}
  return false;
}
function isbn13(d){if(d.length===10){var b='978'+d.slice(0,9),s=0;for(var i=0;i<12;i++)s+=(+b[i])*(i%2?3:1);return b+((10-s%10)%10)}return d}
var aiEl=$('ai'), bub=$('bub'), aiT;
var lastMood=['',''], tickling=false;
var GIGGLES=['Ji ji ji! Pessigolles no!','Ai, ai, ai! Que em fas riure!','Hi hi! Para, para!','Uiii, que soc molt pessigollera!'];
var GRUMPY=['Escolta! A la biblioteca està prohibit somriure, aquí es ve a treballar!','Xxxxt! Silenci, que això és una biblioteca!','Una pessigolla més i et poso una sanció de préstec!','Que no tens llibres per catalogar, o què?'];
var taps=0, tapT, grumpyN=0, dodges=0, dodgeT;
var RUN=['No m\'atraparàs!','Per aquí!','Uiii, quasi!','Massa lenta!'];
function buzz(pat){try{navigator.vibrate&&navigator.vibrate(pat)}catch(e){}}
function goHome(){aiEl.classList.add('home');aiEl.style.transform='';setTimeout(function(){aiEl.classList.remove('home')},650)}
var placed=false;
function resetTaps(){taps=0;dodges=0;if(!placed)goHome()}
function dodge(){
  dodges--;clearTimeout(tapT);tapT=setTimeout(resetTaps,6000);
  var svg=aiEl.querySelector('svg'), r=svg.getBoundingClientRect();
  var cur=aiEl.style.transform.match(/-?[\d.]+/g)||[0,0], cx=+cur[0], cy=+cur[1];
  var baseX=r.left-cx, baseY=r.top-cy, W=innerWidth, H=innerHeight;
  var maxX=Math.max(10,W-r.width-Math.min(250,W*.45)), maxY=Math.max(10,H-r.height-10);
  var tx, ty, tries=0;
  do{tx=10+Math.random()*(maxX-10);ty=10+Math.random()*(maxY-10);tries++}
  while(tries<12&&Math.hypot(tx-r.left,ty-r.top)<Math.min(W,H)*.35);
  aiEl.style.transform='translate('+Math.round(tx-baseX)+'px,'+Math.round(ty-baseY)+'px)';
  var done=dodges<=0;
  aiEl.className='ai '+(done?'wink':'tickle');void aiEl.offsetWidth;
  bub.classList.remove('angry');
  bub.textContent=done?'Uf, em rendeixo… Soc tota teva!':RUN[Math.floor(Math.random()*RUN.length)];bub.classList.add('show');
  buzz(done?[40,60,40]:15);
  clearTimeout(aiT);tickling=true;
  if(done){clearTimeout(tapT);tapT=setTimeout(resetTaps,12000)}
  aiT=setTimeout(function(){tickling=false;pinta()},done?3500:1500);
}
function tickle(){
  clearTimeout(aiT);clearTimeout(tapT);tickling=true;
  taps++;tapT=setTimeout(resetTaps,6000);
  if(taps===2)dodges=4;
  var angry=taps>=5;
  aiEl.className='ai '+(angry?'angry':'tickle');void aiEl.offsetWidth;
  bub.classList.toggle('angry',angry);
  bub.textContent=angry?GRUMPY[grumpyN++%GRUMPY.length]:GIGGLES[Math.floor(Math.random()*GIGGLES.length)];bub.classList.add('show');
  buzz(angry?[220,90,220,90,220]:[25,35,25,35,25,35,25]);
  if(angry){taps=0;dodges=0;setTimeout(goHome,3200)}
  aiT=setTimeout(function(){tickling=false;bub.classList.remove('angry');pinta()},angry?4000:1800);
}
var aiSvg=aiEl.querySelector('svg');
var DIZZY=['Ai… m\'encanta viatjar… les guies són al prestatge 91.'];
function rain(kind){
  var fx=$('fx'), em=kind==='heart'?['💖','❤️','💗','💕','💘']:['🍑'], n=kind==='heart'?46:38, html='';
  for(var i=0;i<n;i++){
    var sz=20+Math.random()*30, t=(2.6+Math.random()*2.2).toFixed(2)+'s', d=(Math.random()*1.3).toFixed(2)+'s';
    var x=Math.round((Math.random()-.5)*160)+'px', r=Math.round((Math.random()-.5)*(kind==='heart'?60:720))+'deg';
    html+='<span class="'+(kind==='heart'?'up':'down')+'" style="left:'+(Math.random()*100).toFixed(1)+'%;font-size:'+sz.toFixed(0)+'px;--t:'+t+';--d:'+d+';--x:'+x+';--r:'+r+'">'+em[i%em.length]+'</span>';
  }
  fx.innerHTML=html;
  clearTimeout(rain.t);rain.t=setTimeout(function(){fx.innerHTML=''},6500);
}
function shape(pts){
  if(pts.length<16)return '';
  var minX=1e9,maxX=-1e9,minY=1e9,maxY=-1e9,len=0,i;
  for(i=0;i<pts.length;i++){var p=pts[i];minX=Math.min(minX,p[0]);maxX=Math.max(maxX,p[0]);minY=Math.min(minY,p[1]);maxY=Math.max(maxY,p[1]);if(i)len+=Math.hypot(p[0]-pts[i-1][0],p[1]-pts[i-1][1])}
  var w=maxX-minX,h=maxY-minY,diag=Math.hypot(w,h);
  if(w<60||h<60||w/h>2.5||h/w>2.5)return '';
  var a=pts[0],z=pts[pts.length-1];
  if(Math.hypot(a[0]-z[0],a[1]-z[1])>diag*.4)return '';
  if(len<diag*2.2)return '';
  var lo=0;for(i=1;i<pts.length;i++)if(pts[i][1]>pts[lo][1])lo=i;
  function at(target,dir){var acc=0,j=lo;while(acc<target){var k=(j+dir+pts.length)%pts.length;acc+=Math.hypot(pts[k][0]-pts[j][0],pts[k][1]-pts[j][1]);j=k;if(j===lo)break}return pts[j]}
  var P=pts[lo],A=at(len*.1,-1),B=at(len*.1,1);
  var v1=[A[0]-P[0],A[1]-P[1]],v2=[B[0]-P[0],B[1]-P[1]];
  var ang=Math.acos(Math.max(-1,Math.min(1,(v1[0]*v2[0]+v1[1]*v2[1])/(Math.hypot(v1[0],v1[1])*Math.hypot(v2[0],v2[1])||1))))*180/Math.PI;
  var cx=(P[0]-minX)/w;
  return ang<118&&cx>.25&&cx<.75?'heart':'peach';
}
var drag=null;
aiSvg.addEventListener('pointerenter',function(e){if(e.pointerType==='mouse'&&dodges>0&&!drag)dodge()});
aiSvg.addEventListener('pointerdown',function(e){
  if(e.pointerType!=='mouse'&&dodges>0&&Math.random()<.75){e.preventDefault();aiSvg._skip=true;dodge();return}
  var cur=aiEl.style.transform.match(/-?[\d.]+/g)||[0,0];
  drag={x:e.clientX,y:e.clientY,tx:+cur[0],ty:+cur[1],moved:false,id:e.pointerId,pts:[]};
  try{aiSvg.setPointerCapture(e.pointerId)}catch(err){}
});
aiSvg.addEventListener('pointermove',function(e){
  if(!drag||e.pointerId!==drag.id)return;
  var dx=e.clientX-drag.x, dy=e.clientY-drag.y;
  if(!drag.moved){
    if(Math.hypot(dx,dy)<6)return;
    drag.moved=true;dodges=0;placed=true;clearTimeout(aiT);clearTimeout(tapT);tickling=true;
    aiEl.className='ai dizzy dragging';bub.classList.remove('angry');
    bub.textContent=DIZZY[Math.floor(Math.random()*DIZZY.length)];bub.classList.add('show');buzz(20);
  }
  e.preventDefault();
  var lp=drag.pts[drag.pts.length-1];
  if(!lp||Math.hypot(e.clientX-lp[0],e.clientY-lp[1])>4)drag.pts.push([e.clientX,e.clientY]);
  aiEl.style.transform='translate('+Math.round(drag.tx+dx)+'px,'+Math.round(drag.ty+dy)+'px)';
});
function endDrag(e){
  if(!drag||(e&&e.pointerId!==drag.id))return;
  var was=drag.moved, pts=drag.pts;drag=null;
  if(!was)return;
  aiSvg._skip=true;setTimeout(function(){aiSvg._skip=false},50);
  aiEl.classList.remove('dragging');
  var sh=shape(pts);
  if(sh==='heart'){rain('heart');aiEl.className='ai tickle';bub.textContent='Ooh! Jo també t\'estimo!';buzz([30,60,30,60,120])}
  else if(sh==='peach'){rain('peach');aiEl.className='ai wink';bub.textContent='Uiii, préssecs! Quin estiu més sucós!';buzz([40,40,40])}
  else bub.textContent='Quin viatge més bonic!';
  aiT=setTimeout(function(){tickling=false;pinta()},sh?3200:1800);
}
aiSvg.addEventListener('pointerup',endDrag);
aiSvg.addEventListener('pointercancel',endDrag);
aiSvg.addEventListener('dblclick',function(){placed=false;goHome()});
aiSvg.addEventListener('click',function(){if(aiSvg._skip){aiSvg._skip=false;return}tickle()});
aiEl.querySelector('svg').addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();tickle()}});
function mood(state,text){
  lastMood=[state,text];diu('');pinta();
}
function pinta(){
  var state=lastMood[0], text=lastMood[1];
  forma();
  if(tickling)return;
  aiEl.className='ai'+(state?' '+state:'');
  void aiEl.offsetWidth;
  if(text){bub.textContent=text;bub.classList.add('show')}else bub.classList.remove('show');
}
/* La resposta gran de dalt: 'si' (taronja, ja el tens) o 'lliure' (verd, no el tens). Buida, torna a parlar la bafarada. */
function diu(tipus,gran,petit){
  $('resp').className='resp'+(tipus?' gran '+tipus:'');
  $('ans').innerHTML=tipus?'<b>'+esc(gran)+'</b><span>'+esc(petit)+'</span>':'';
  $('scanT').textContent=tipus?'Escaneja\'n un altre':'Escaneja un llibre';
}
/* Quan hi ha una cerca o una llista a la vista, l'Ai s'encongeix i el títol s'amaga. */
function forma(){document.body.classList.toggle('dins',!$('app').hidden&&!!($('q').value.trim()||out.firstChild))}
new MutationObserver(forma).observe(out,{childList:true});
function closeD(d){if(d.open){d.close?d.close():d.removeAttribute('open')}}
function openD(d){d.showModal?d.showModal():d.setAttribute('open','')}
function lsDel(k){try{localStorage.removeItem(k)}catch(e){}}
function lsJson(k){try{return JSON.parse(lsGet(k)||'null')}catch(e){return null}}
function ss(k,v){try{v==null?sessionStorage.removeItem(k):sessionStorage.setItem(k,v)}catch(e){}}

/* ---------- Pantalles ---------- */
function screen(name){
  $('welcome').hidden=name!=='welcome';$('pick').hidden=name!=='pick';$('app').hidden=$('f').hidden=$('barra').hidden=name!=='app';
  document.body.classList.toggle('app',name==='app');diu('');forma();
  $('me').hidden=!USER;$('menu').hidden=true;$('meBtn').setAttribute('aria-expanded','false');
}
function showUser(){
  if(!USER)return;
  var av=$('av');av.textContent=(USER.name||'?').charAt(0).toUpperCase();
  if(USER.pic){var im=new Image();im.alt='';im.referrerPolicy='no-referrer';im.onload=function(){av.textContent='';av.appendChild(im)};im.src=USER.pic}
  $('mName').textContent=USER.full||USER.name;$('mMail').textContent=USER.email||'';
  $('mSheet').textContent=FULL?'Full: '+FULL.name:'';
  $('sName').textContent=FULL?FULL.name:'';
}
function showWelcome(msg){
  USER=null;screen('welcome');$('wMsg').textContent=msg||'';
  mood('','Hola! Soc l\'Ai. Entra i et diré si ja tens el llibre.');
}
function showPick(msg){
  screen('pick');$('sMsg').textContent=msg||'';$('pBack').hidden=!FULL;
  showGranted([]);
  if(!DEMO&&tokenOk())findGranted().then(showGranted);
  mood(msg?'no':'',msg?'Ai, aquest full no el puc obrir.':'Ara tria el full on apuntes les compres.');
}
$('meBtn').addEventListener('click',function(e){
  e.stopPropagation();var m=$('menu');m.hidden=!m.hidden;this.setAttribute('aria-expanded',String(!m.hidden));
});
document.addEventListener('click',function(e){if(!e.target.closest('#me')){$('menu').hidden=true;$('meBtn').setAttribute('aria-expanded','false')}});
document.addEventListener('keydown',function(e){if(e.key==='Escape')$('menu').hidden=true});

/* ---------- Dades ---------- */
function ago(iso){
  var t=Date.parse(iso);if(!t)return '';
  var m=Math.round((Date.now()-t)/60000);
  if(m<2)return 'actualitzat ara mateix';
  if(m<60)return 'actualitzat fa '+m+' min';
  if(m<60*24)return 'actualitzat fa '+Math.round(m/60)+' h';
  var d=new Date(t);return 'dades del '+d.getDate()+'/'+(d.getMonth()+1);
}
function setStatus(extra){
  var n=books.length.toLocaleString('ca')+(books.length===1?' llibre':' llibres');
  var when=DATA?ago(DATA.at):'';
  if(!extra&&navigator.onLine===false)extra='sense connexió';
  st.innerHTML=esc(n)+(when?' · '+esc(when):'')+(extra?' · '+extra:' · <button type="button" class="mini" data-rel>Actualitza</button>');
}
function ingest(json,fromLocal){
  var d=typeof json==='string'?JSON.parse(json):json;
  DATA=d;
  books=d.rows.map(function(r){
    var sh=d.sheets[r[0]], dd=isbnDe(r[3]);
    var ex=sh.ex.map(function(h,j){return [h,r[4][j]]}).filter(function(e){return e[1]!==''&&e[1]!=null});
    return {t:r[1],a:r[2],i:String(r[3]).replace(/^ISBN\s*-?\s*/i,''),y:r[7]||'',e:r[8]||'',d:dd.length>=10?isbn13(dd):dd,s:sh.n,k:sh.k,sig:r[9]||'',v:(String(r[3]).match(/\(.*\)/)||[''])[0],ex:ex,qui:r[5]||'',
      h:norm(r[1]+' '+r[2]+' '+r[3]+' '+(r[6]||'')+' '+sh.n),m:MATERIES.de(r[9],r[10]),sg:!!r[9],
      g:DESPESA.grup(r[9],r[10]),p:DESPESA.numero(r[11]),u:r[12]==null?1:r[12],yc:DESPESA.any(sh.n)};
  });
  /* El mateix ISBN pot sortir amb signatura en una pestanya i sense en una altra: la matèria de la signatura és més precisa */
  var perIsbn={}, grupIsbn={};
  books.forEach(function(b){if(b.m&&b.d.length>=10&&(b.sg||!perIsbn[b.d]))perIsbn[b.d]=b.m;if(b.g&&b.d.length>=10&&(b.sg||!grupIsbn[b.d]))grupIsbn[b.d]=b.g});
  books.forEach(function(b){if(!b.sg&&perIsbn[b.d])b.m=perIsbn[b.d];if(!b.g)b.g=grupIsbn[b.d]||'';b.mw=b.m?' '+norm(b.m.w)+' ':''});
  DUPS=EDICIONS.analitza(books);
  setStatus(fromLocal?'actualitzant…':'');
  $('statB').hidden=!books.some(function(b){return !isNaN(b.p)});
  $('askB').hidden=!books.length;
  $('dupB').hidden=!(DUPS.repetits.length||DUPS.llengues.length||DUPS.edicions.length);
  if(statOn){if(statG===null)showStats();else showGrup();return}
  if(dupOn&&!picked){showDups();return}
  if(!$('q').value.trim())mood('','Hola! Soc l\'Ai. Quin llibre busquem?');
  else{var p=picked;search();if(p)confirmBook(p)}
}
function kind(name){
  if(/^SAB/i.test(name))return 'SAB';
  if(/SELPART|DIBA/i.test(name))return 'DIBA';
  if(name===WEB_SHEET)return 'WEB';
  return 'Altres';
}
function year(v){var m=String(v||'').match(/\b(1[5-9]\d\d|20\d\d)\b/);return m?m[1]:''}
/* Converteix les pestanyes del full en la llista de llibres (mateix format que la versió Apps Script) */
function build(title,names,grids){
  var sheets=[], rows=[];
  names.forEach(function(name,gi){
    var v=grids[gi]||[];
    if(SKIP.test(name)||v.length<2)return;
    var h=-1;
    for(var i=0;i<Math.min(v.length,10);i++){if((v[i]||[]).some(function(c){return /^titol/.test(norm(c))})){h=i;break}}
    if(h<0)return;
    var head=v[h].map(function(c){return String(c==null?'':c).trim()}), nh=head.map(norm);
    var find=function(re){for(var i=0;i<nh.length;i++)if(re.test(nh[i]))return i;return -1};
    var cT=find(/^titol/), cA=find(/^autor/), cI=find(/isbn/), cQ=find(/^qui/);
    var cY=find(/^any/), cP=find(/^publicacio/), cE=find(/^(editorial|editornom)/), cS=find(/^(signatura|topografic|cdu)/), cM=find(/^materi/), cD=DESPESA.columnes(nh);
    var cEx=[];nh.forEach(function(x,i){if(/^(unitats|exemplars)/.test(x))cEx.push(i)});
    var idx=sheets.length;
    sheets.push({n:name,k:kind(name),ex:cEx.map(function(i){return head[i]})});
    var cell=function(row,i){return i>=0?String(row[i]==null?'':row[i]).trim():''};
    for(var r=h+1;r<v.length;r++){
      var row=v[r]||[];
      var t=cell(row,cT), isbn=cell(row,cI);
      if(!t&&!isbn)continue;
      if(row===v[h]||(norm(t)===nh[cT]&&norm(isbn)===(nh[cI]||'')))continue; /* capçalera repetida enmig del full */
      rows.push([idx,t,cell(row,cA),isbn,cEx.map(function(i){return cell(row,i)}),cell(row,cQ),
        row.filter(function(c,i){c=String(c==null?'':c).trim();return i!==cT&&i!==cA&&i!==cI&&i!==cM&&c!==''&&!/^https?:/i.test(c)})
           .map(function(c){return String(c).trim()}).join(' ').slice(0,250),
        year(cell(row,cY))||year(cell(row,cP)),
        cell(row,cE).replace(/[,.;:]+$/,''),cell(row,cS),cell(row,cM),
        cell(row,cD.p),DESPESA.unitats(cD.u.map(function(i){return cell(row,i)}))]);
    }
  });
  return {at:new Date().toISOString(),name:title,tabs:names,sheets:sheets,rows:rows};
}

/* ---------- Google: sessió ---------- */
(function(){var s=null;try{s=JSON.parse(sessionStorage.getItem('ai-tok')||'null')}catch(e){}if(s&&s.e>Date.now()){TOK=s.t;TOKEXP=s.e}})();
function tokenOk(){return DEMO||(TOK&&Date.now()<TOKEXP-60000)}
function dropToken(){TOK=null;TOKEXP=0;ss('ai-tok',null)}
function addScript(src,cb){var s=document.createElement('script');s.src=src;s.async=true;s.onload=function(){cb()};s.onerror=function(){cb(new Error('load'))};document.head.appendChild(s)}
function initGis(){
  if(DEMO)return;
  addScript('https://accounts.google.com/gsi/client',function(err){
    if(err||!window.google||!google.accounts)return;
    tc=google.accounts.oauth2.initTokenClient({client_id:CONFIG.CLIENT_ID,scope:SCOPE,callback:onTok,error_callback:onTokErr});
  });
}
function flush(err){
  var p=pending;pending=[];
  p.forEach(function(x){if(err)x[1]&&x[1](err);else x[0]()});
}
function onTok(r){
  if(!r||r.error){flush(new Error('Google no ha donat permís ('+((r&&r.error)||'error')+').'));return}
  if(!google.accounts.oauth2.hasGrantedAllScopes(r,DRIVE_FILE)){flush(new Error('Cal que marquis la casella que permet a la web obrir el full que triïs.'));return}
  TOK=r.access_token;TOKEXP=Date.now()+(+r.expires_in||3600)*1000;
  ss('ai-tok',JSON.stringify({t:TOK,e:TOKEXP}));
  flush(null);
}
function onTokErr(e){
  var t=e&&e.type;
  flush(new Error(t==='popup_failed_to_open'?'El navegador ha bloquejat la finestra de Google. Permet les finestres emergents per a aquesta web i torna-ho a provar.':
    t==='popup_closed'?'Has tancat la finestra de Google abans d\'acabar.':'No s\'ha pogut connectar amb Google.'));
}
/* Demana a Google un permís nou si cal. S'ha de cridar des d'un toc de l'usuari (Google obre una finestra). */
function withToken(cb,fail){
  if(tokenOk()){cb();return}
  if(ICONA_IOS){if(navigator.onLine===false)fail&&fail(new Error('No hi ha connexió.'));else entraSencera();return}
  if(!tc){fail&&fail(new Error(navigator.onLine===false?'No hi ha connexió.':'Google encara s\'està carregant. Torna-ho a provar d\'aquí a un moment.'));return}
  pending.push([cb,fail]);
  if(pending.length>1)return;
  try{tc.requestAccessToken({prompt:'',login_hint:(USER&&USER.email)||''})}catch(e){flush(new Error('No s\'ha pogut obrir Google.'))}
}
function api(method,url,body){
  /* En mode de només consulta no surt cap petició que pugui canviar res a Google. */
  if(!WRITE&&method!=='GET')return Promise.reject(new Error('Aquesta web només consulta el full, no hi escriu.'));
  return fetch(url,{method:method,headers:body?{Authorization:'Bearer '+TOK,'Content-Type':'application/json'}:{Authorization:'Bearer '+TOK},body:body?JSON.stringify(body):undefined})
    .then(function(r){
      if(r.status===401)dropToken();
      return r.json().catch(function(){return {}}).then(function(j){
        if(!r.ok){var e=new Error((j.error&&j.error.message)||('Error '+r.status));e.status=r.status;throw e}
        return j;
      });
    });
}
function qs(o){return Object.keys(o).map(function(k){return encodeURIComponent(k)+'='+encodeURIComponent(o[k])}).join('&')}
function propKey(){return 'aiVerificador_'+(USER&&USER.sub||'x')}

function login(){
  var b=$('gIn');b.disabled=true;$('wMsg').textContent='';mood('think','Un moment…');
  var fail=function(e){b.disabled=false;$('wMsg').textContent=e.message;mood('no','Uf, no ha anat bé.')};
  if(DEMO){
    setTimeout(function(){b.disabled=false;USER={name:'Marta',full:'Marta Puig',email:'marta.puig@exemple.cat',sub:'demo'};lsSet(LSU,JSON.stringify(USER));showUser();showPick()},500);
    return;
  }
  withToken(function(){
    carregaUsuari().then(triaSol).then(function(){b.disabled=false}).catch(fail);
  },fail);
}
function carregaUsuari(){
  return api('GET','https://www.googleapis.com/oauth2/v3/userinfo').then(function(u){
    USER={name:u.given_name||u.name||u.email,full:u.name||'',email:u.email||'',sub:u.sub,pic:u.picture||''};
    lsSet(LSU,JSON.stringify(USER));showUser();
  });
}
/* Si la persona només ha triat un full, l'obre; si no, l'hi demana. */
function triaSol(){
  return findSaved().then(function(f){return f?[f]:findGranted()}).then(function(l){
    if(l.length===1)useSheet(l[0].id,l[0].name,false);else showPick();
  });
}
/* La web recorda el full de cada persona dins el mateix fitxer (propietat privada de l'app), així el troba en qualsevol dispositiu. */
function findSaved(){
  if(!WRITE)return Promise.resolve(null);
  return api('GET',DRIVE+'?'+qs({q:"appProperties has { key='"+propKey()+"' and value='1' } and trashed=false and mimeType='"+MIME+"'",
    fields:'files(id,name)',pageSize:5,orderBy:'modifiedTime desc',supportsAllDrives:'true',includeItemsFromAllDrives:'true'}))
    .then(function(j){return (j.files&&j.files[0])||null}).catch(function(){return null});
}
/* Fulls que la persona ja havia triat, en aquest dispositiu o en un altre: amb drive.file, Google només llista aquests. */
function findGranted(){
  return api('GET',DRIVE+'?'+qs({q:"trashed=false and mimeType='"+MIME+"'",fields:'files(id,name)',pageSize:10,
    orderBy:'modifiedTime desc',supportsAllDrives:'true',includeItemsFromAllDrives:'true'}))
    .then(function(j){return j.files||[]}).catch(function(){return []});
}
function showGranted(l){
  $('gr').hidden=!l.length;
  $('grL').innerHTML=l.map(function(f){return '<button type="button" class="gr-b" data-gr="'+esc(f.id)+'">'+esc(f.name)+'</button>'}).join('');
}
$('grL').addEventListener('click',function(e){
  var b=e.target.closest('[data-gr]');if(b)useSheet(b.getAttribute('data-gr'),b.textContent,true);
});
function rememberSheet(id,oldId){
  if(DEMO||!WRITE)return;
  var set={},unset={};set[propKey()]='1';unset[propKey()]=null;
  api('PATCH',DRIVE+'/'+encodeURIComponent(id)+'?supportsAllDrives=true&fields=id',{appProperties:set}).catch(function(){});
  if(oldId&&oldId!==id)api('PATCH',DRIVE+'/'+encodeURIComponent(oldId)+'?supportsAllDrives=true&fields=id',{appProperties:unset}).catch(function(){});
}
function logout(){
  if(SHEET)lsDel(lsData());
  lsDel(LSU);lsDel(LSF);lsDel(LSK);dropToken();
  FULL=null;SHEET='';books=[];statOn=dupOn=false;DATA=null;out.innerHTML='';$('q').value='';
  showUser();showWelcome();
}
$('gIn').addEventListener('click',login);
$('mOut').addEventListener('click',logout);
$('mChg').addEventListener('click',function(){showPick()});
$('chg').addEventListener('click',function(){showPick();scrollTo(0,0)});
$('pBack').addEventListener('click',function(){screen('app');if($('q').value.trim()&&books.length)search();else{out.innerHTML='';statOn=dupOn=false;mood('','Hola! Soc l\'Ai. Quin llibre busquem?')}});

/* ---------- Selector de Drive (Google Picker) ---------- */
var pickerP=null;
function loadPicker(){
  if(!pickerP)pickerP=new Promise(function(res,rej){
    addScript('https://apis.google.com/js/api.js',function(err){
      if(err||!window.gapi){pickerP=null;rej(new Error('No s\'ha pogut carregar el selector de Google.'));return}
      gapi.load('picker',{callback:res,onerror:function(){pickerP=null;rej(new Error('No s\'ha pogut carregar el selector de Google.'))}});
    });
  });
  return pickerP;
}
function openPicker(fileId){
  $('sMsg').textContent='';
  if(DEMO){openD($('fakePick'));return}
  var fail=function(e){$('sMsg').textContent=e.message};
  withToken(function(){
    loadPicker().then(function(){
      var P=google.picker, b=new P.PickerBuilder()
        .setDeveloperKey(CONFIG.API_KEY).setAppId(CONFIG.APP_ID).setOAuthToken(TOK)
        .setLocale('ca').setCallback(onPick).setSize(Math.min(innerWidth-20,1051),Math.min(innerHeight-20,650));
      if(fileId){
        b.setTitle('Toca el full i prem Selecciona').enableFeature(P.Feature.NAV_HIDDEN)
         .addView(new P.DocsView(P.ViewId.SPREADSHEETS).setFileIds(fileId).setMode(P.DocsViewMode.LIST));
      }else{
        b.setTitle('Tria el teu full de compres')
         .addView(new P.DocsView(P.ViewId.SPREADSHEETS).setMode(P.DocsViewMode.LIST).setLabel('Els meus fulls').setOwnedByMe(true))
         .addView(new P.DocsView(P.ViewId.SPREADSHEETS).setMode(P.DocsViewMode.LIST).setLabel('Compartits amb mi').setOwnedByMe(false));
      }
      b.build().setVisible(true);
    }).catch(fail);
  },fail);
}
function onPick(data){
  var P=google.picker;
  if(data[P.Response.ACTION]!==P.Action.PICKED)return;
  var d=data[P.Response.DOCUMENTS][0];
  useSheet(d[P.Document.ID],d[P.Document.NAME],true);
}
/* El selector incrustat necessita galetes de tercers, que Safari, Firefox i tots els navegadors de l'iPhone bloquegen.
   Allà s'obre el selector de Google a pantalla completa i Google torna aquí amb el full triat.
   https://developers.google.com/workspace/drive/picker/guides/desktop-mobile-picker */
var UA=navigator.userAgent;
var FULLPAGE=IOS||!/Chrome\//.test(UA);
var SSP='ai-tria';
function nouEstat(){
  var a=new Uint8Array(16);crypto.getRandomValues(a);
  var state=Array.prototype.map.call(a,function(x){return ('0'+x.toString(16)).slice(-2)}).join('');
  ss(SSP,state);return state;
}
/* Oberta des de la icona de l'iPhone, la web no pot rebre la resposta d'una finestra de Google:
   s'hi entra a pantalla completa, amb la mateixa adreça de retorn que el selector. */
function entraSencera(){
  var o={client_id:CONFIG.CLIENT_ID,redirect_uri:location.origin+'/',response_type:'token',scope:SCOPE,state:'e'+nouEstat(),hl:'ca'};
  if(USER&&USER.email)o.login_hint=USER.email;
  location.assign('https://accounts.google.com/o/oauth2/v2/auth?'+qs(o));
}
function acabaEntrada(r){
  var fail=function(e){if(USER&&FULL)start(false);else{showWelcome(e.message);mood('no','Uf, no ha anat bé.')}};
  if(r.error||!r.token){fail(new Error('Google no ha donat permís ('+(r.error||'error')+').'));return}
  if(r.scope.split(/[\s+]+/).indexOf(DRIVE_FILE)<0){fail(new Error('Cal que marquis la casella que permet a la web obrir el full que triïs.'));return}
  TOK=r.token;TOKEXP=Date.now()+r.exp*1000;ss('ai-tok',JSON.stringify({t:TOK,e:TOKEXP}));
  var abans=USER&&USER.sub;
  carregaUsuari().then(function(){
    if(FULL&&abans===USER.sub){start(true);return}
    if(FULL){lsDel('ai-dades:'+FULL.id);lsDel(LSF);FULL=null}
    return triaSol();
  }).catch(fail);
}
function openFullPicker(fileId){
  if(DEMO){openD($('fakePick'));return}
  var state=nouEstat();
  var o={client_id:CONFIG.CLIENT_ID,redirect_uri:location.origin+'/',response_type:'token',scope:DRIVE_FILE,
    prompt:'consent',trigger_onepick:'true',mimetypes:MIME,state:state,hl:'ca'};
  if(USER&&USER.email)o.login_hint=USER.email;
  if(fileId)o.file_ids=fileId;
  location.assign('https://accounts.google.com/o/oauth2/v2/auth?'+qs(o));
}
/* Resposta de Google després del selector a pantalla completa. Es treu de l'adreça de seguida, perquè porta el permís temporal. */
function pickReturn(){
  var q=new URLSearchParams(location.search), h=new URLSearchParams(location.hash.slice(1));
  var g=function(k){return h.get(k)||q.get(k)||''};
  if(!g('state')||!(g('access_token')||g('error')))return null;
  history.replaceState(null,'',location.pathname);
  var want=null;try{want=sessionStorage.getItem(SSP)}catch(e){}
  ss(SSP,null);
  var entra=g('state').charAt(0)==='e'&&g('state').length===33;
  if(!want||want!==(entra?g('state').slice(1):g('state')))return null;
  return {entra:entra,token:g('access_token'),exp:+g('expires_in')||3600,scope:g('scope'),id:g('picked_file_ids').split(',')[0],error:g('error')};
}
function finishPick(r){
  showUser();showPick();
  var fail=function(m){$('sMsg').textContent=m;mood('no','Uf, no ha anat bé.')};
  if(r.error||!r.token){fail(r.error==='access_denied'?'No has triat cap full. Torna-ho a provar quan vulguis.':'Google no ha pogut obrir el selector ('+(r.error||'error')+').');return}
  var prev=[TOK,TOKEXP];
  TOK=r.token;TOKEXP=Date.now()+r.exp*1000;
  api('GET','https://www.googleapis.com/drive/v3/about?fields=user(emailAddress)').then(function(a){
    var mail=(a.user&&a.user.emailAddress)||'';
    if(mail&&USER.email&&mail.toLowerCase()!==USER.email.toLowerCase()){
      TOK=prev[0];TOKEXP=prev[1];
      fail('Has triat el full amb el compte '+mail+', però aquí has entrat amb '+USER.email+'. Fes servir el mateix compte.');return;
    }
    ss('ai-tok',JSON.stringify({t:TOK,e:TOKEXP}));
    if(r.id){useSheet(r.id,'',true);return}
    return findGranted().then(function(l){showGranted(l);if(!l.length)fail('Google no ha dit quin full has triat. Torna-ho a provar.')});
  }).catch(function(e){fail(e.message)});
}
function pick(fileId){if(FULLPAGE)openFullPicker(fileId);else openPicker(fileId)}
$('pBtn').addEventListener('click',function(){pick('')});
$('pFull').hidden=FULLPAGE||DEMO;
$('pFull').addEventListener('click',function(){openFullPicker('')});
$('pasteT').addEventListener('click',function(){var f=$('pf');f.hidden=!f.hidden;this.setAttribute('aria-expanded',String(!f.hidden));if(!f.hidden)$('sheetIn').focus()});
function idOf(s){var m=String(s).match(/\/spreadsheets\/d\/([a-zA-Z0-9_-]{20,})/)||String(s).trim().match(/^([a-zA-Z0-9_-]{20,})$/);return m?m[1]:''}
$('pf').addEventListener('submit',function(e){
  e.preventDefault();
  var v=$('sheetIn').value, id=idOf(v);
  if(!id){$('sMsg').textContent='Això no sembla un enllaç de Google Sheets.';return}
  if(/rtpof=true/.test(v)){$('sMsg').textContent='Aquest enllaç és d\'un Excel (.xlsx) obert a Google. Primer fes Fitxer → Desa com a Fulls de càlcul de Google i enganxa l\'enllaç de la còpia nova.';return}
  /* Si la persona ja havia triat aquest full, no cal tornar a passar pel selector. */
  if(!DEMO&&tokenOk())api('GET',SHEETS+encodeURIComponent(id)+'?fields=properties.title').then(function(m){useSheet(id,m.properties.title,true)},function(){pick(id)});
  else pick(id);
});
document.querySelector('#fakePick .fp').addEventListener('click',function(e){
  var b=e.target.closest('[data-fp]');if(!b)return;
  closeD($('fakePick'));
  useSheet(b.getAttribute('data-fp'),b.querySelector('span').firstChild.textContent,true);
});

/* ---------- Connectar i llegir el full ---------- */
function useSheet(id,name,isNew){
  var old=FULL&&FULL.id;
  if(isNew)rememberSheet(id,old);
  if(old&&old!==id)lsDel(lsData());
  FULL={id:id,name:name||''};lsSet(LSF,JSON.stringify(FULL));
  start(true);
}
function start(canAsk){
  SHEET=FULL.id;books=[];statOn=dupOn=false;$('statB').hidden=$('dupB').hidden=$('askB').hidden=true;DATA=null;out.innerHTML='';
  showUser();screen('app');
  var saved=lsGet(lsData());
  if(saved){try{ingest(saved,tokenOk())}catch(e){}}
  else st.textContent='Carregant…';
  if(tokenOk()||canAsk)load();
  else if(!saved)setStatus('');
}
function fetchData(id){
  if(DEMO)return new Promise(function(res,rej){setTimeout(function(){
    if(id!=='demo-compres'){var e=new Error('Aquest full no té cap pestanya amb una columna «Títol».');e.status=422;rej(e);return}
    var s=demoSheets();res(mergeLocal(build('Compres biblioteca',s.names,s.grids)))},600)});
  var base=SHEETS+encodeURIComponent(id);
  return api('GET',base+'?fields='+encodeURIComponent('properties.title,sheets.properties.title')).then(function(meta){
    var names=(meta.sheets||[]).map(function(s){return s.properties.title});
    var want=names.filter(function(n){return !SKIP.test(n)});
    if(!want.length)return build(meta.properties.title,names,[]);
    var q=want.map(function(n){return 'ranges='+encodeURIComponent("'"+n.replace(/'/g,"''")+"'")}).join('&');
    return api('GET',base+'/values:batchGet?'+q+'&valueRenderOption=FORMATTED_VALUE&majorDimension=ROWS').then(function(v){
      var grids=(v.valueRanges||[]).map(function(r){return r.values||[]});
      var d=build(meta.properties.title,want,grids);d.tabs=names;return d;
    });
  });
}
function load(){
  if(busy||!SHEET)return;
  var id=SHEET;
  var fail=function(e){
    busy=false;if(id!==SHEET)return;
    if(e.status===403||e.status===404){showPick('No puc obrir «'+(FULL&&FULL.name||'aquest full')+'». Potser l\'han esborrat o ja no el comparteixen amb tu. Torna a triar-lo.');return}
    if(e.status===422){showPick(e.message);return}
    if(books.length)setStatus('<span class="err">'+esc(navigator.onLine===false?'sense connexió':e.message)+'</span> <button type="button" class="mini" data-rel>Torna-ho a provar</button>');
    else st.innerHTML='<span class="err">'+esc(e.message)+'</span> <button type="button" class="mini" data-rel>Torna-ho a provar</button>';
  };
  busy=true;
  if(books.length)setStatus('actualitzant…');
  withToken(function(){
    fetchData(id).then(function(d){
      busy=false;if(id!==SHEET)return;
      if(!d.sheets.length){showPick('«'+d.name+'» no té cap pestanya amb una columna «Títol». Tria el full on tens les compres.');return}
      if(FULL&&d.name&&FULL.name!==d.name){FULL.name=d.name;lsSet(LSF,JSON.stringify(FULL));showUser()}
      var json=JSON.stringify(d);lsSet(lsData(),json);ingest(d);
    }).catch(fail);
  },fail);
}
document.addEventListener('click',function(e){if(e.target.closest('[data-rel]'))load()});
$('mRel').addEventListener('click',function(){$('menu').hidden=true;load()});
/* ---------- Cerca ---------- */
function exText(h){
  if(!h.ex.length)return '';
  var u=h.ex.filter(function(e){return /^(unitats|exemplars)$/i.test(e[0])});
  return (u.length?u[0][1]:h.ex.map(function(e){return e[1]}).join(' / '))+' ex.';
}
function aladi(h){
  var base='https://aladi.diba.cat/search*cat/?searchtype=';
  if(h.d&&h.d.length>=10)return base+'i&searcharg='+encodeURIComponent(h.d);
  return base+'t&searcharg='+encodeURIComponent(h.t||'');
}
/* Etiquetes d'un llibre: repetit, també en una altra llengua o en una altra edició */
function altres(h){
  var r={ll:[],ed:[],segur:true};
  if(h.l&&h.l.ob){r.segur=h.l.ob.segur;h.l.ob.l.forEach(function(x){if(x!==h.l)(x.ll&&h.l.ll&&x.ll!==h.l.ll?r.ll:r.ed).push(x)})}
  return r;
}
function llista(n){return n.length>1?n.slice(0,-1).join(', ')+' i '+n[n.length-1]:n[0]||''}
function enLlengues(a){return llista(a.ll.map(function(x){return EDICIONS.nom(x.ll)}).filter(function(n,i,t){return t.indexOf(n)===i}))}
function tags(h){
  var a=altres(h), t=[];
  if(h.l&&h.l.d&&h.l.f.length>1)t.push('Repetit: surt '+h.l.f.length+' vegades');
  if(a.ll.length)t.push((a.segur?'També en ':'Potser també en ')+enLlengues(a));
  if(a.ed.length)t.push('Una altra edició');
  return t.length?'<div class="tags">'+t.map(function(x){return '<span>'+esc(x)+'</span>'}).join('')+'</div>':'';
}
function rows(list,tap,preu,des){
  return '<ul class="res'+(tap?' tap':'')+'">'+list.map(function(h,i){
    var where=h.k==='Altres'?h.s:h.k==='WEB'?'Web':h.k+' · '+h.s;
    var ex=exText(h);
    var meta=[h.e,h.y,h.i?'ISBN '+h.i:''].filter(Boolean).join(' · ');
    var t=esc(h.t||'(sense títol)');
    return '<li><div class="l"><div class="t">'+(tap?'<button type="button" class="pick" data-i="'+(i+(des||0))+'">'+t+'</button>':t)+'</div>'+(h.a?'<div class="a">'+esc(h.a)+'</div>':'')+(meta?'<div class="m">'+esc(meta)+'</div>':'')+(h.m?'<div class="m mat">'+esc(h.m.t)+'</div>':'')+(tap?tags(h):'')+'</div>'+
      '<div class="r">'+(preu?'<b class="pr">'+eurosC(h.p)+(h.u===1?'':' × '+num(h.u))+'</b><br>':'')+'<b>'+esc(where)+'</b>'+(ex?'<br>'+esc(ex):'')+(h.qui?'<br>'+esc(h.qui):'')+'<br><a href="'+esc(aladi(h))+'" target="_blank" rel="noopener">Aladí ↗</a></div></li>';
  }).join('')+'</ul>';
}
/* Sota d'un llibre confirmat: les altres edicions de la mateixa obra */
function germans(h){
  var a=altres(h), files=function(l){return l.reduce(function(r,x){return r.concat(x.f)},[])};
  var perLl={}, out='';
  a.ll.forEach(function(x){(perLl[x.ll]=perLl[x.ll]||[]).push(x)});
  Object.keys(perLl).forEach(function(c){out+='<h2 class="sec">'+(a.segur?'També el tens en ':'Potser també el tens en ')+esc(EDICIONS.nom(c))+'</h2>'+rows(files(perLl[c]))});
  if(a.ed.length)out+='<h2 class="sec">Mateix títol amb un altre ISBN</h2>'+rows(files(a.ed))+'<p class="more">Pot ser una altra edició o un altre volum.</p>';
  if(a.ll.length&&!a.segur)out+='<p class="more">Ho dedueixo de l\'autor i del títol: comprova-ho.</p>';
  return out;
}
function bought(hits,extra){
  mood('yes','Ja el tens!');
  var p=hits.map(function(h){return h.s}).filter(function(s,i,t){return t.indexOf(s)===i});
  diu('si','Ja el tens',(hits.length>1?'Surt '+hits.length+' vegades, a ':'Surt a ')+(p.length>3?p.slice(0,2).join(', ')+' i '+(p.length-2)+' pestanyes més':llista(p))+'.'+(extra||''));
}
/* Confirma un llibre triat de la llista: pel seu ISBN o, si la fila no en té, pel mateix títol i autor */
function confirmBook(b){
  var hits=books.filter(function(x){return x.d===b.d&&(b.d.length>=10||(norm(x.t)===norm(b.t)&&norm(x.a)===norm(b.a)))});
  if(!hits.length)return false;
  clearTimeout(tm);picked=b;
  bought(hits,b.d.length>=10?'':' Aquesta fila no té ISBN: comprova que sigui la mateixa edició.');
  out.innerHTML='<button type="button" class="link-btn back">‹ Torna als resultats</button>'+rows(hits)+germans(b);
  return true;
}
/* ---------- Preguntes amb frases senceres ---------- */
var literal='';
/* Torna false si la frase no s'ha pogut respondre com a pregunta: llavors es busca com a títol */
function respon(p,q){
  if(p.tipus==='classificacions'){classificacions();return true}
  if(p.tipus==='numero'){diuNumero(p.q);return true}
  if(p.tipus==='exemples'){exemples();return true}
  if(p.tipus==='negacio'){
    mood('','Ai, això no ho sé fer!');
    out.innerHTML='<div class="verdict"><p>No sé respondre preguntes amb «no» o «excepte». Pregunta-m\'ho en positiu, per exemple «què tinc de cuina?».</p></div>'+comTitol(q);
    return true;
  }
  var preus=books.some(function(b){return !isNaN(b.p)});
  if(!p.grups.length&&p.gast&&preus&&p.filtres.length===(p.any?1:0)&&!p.pub){statY=p.any&&books.some(function(b){return b.yc===p.any})?p.any:'';if(!p.any||statY){showStats();return true}}
  if(!p.grups.length&&p.rep&&p.filtres.length===1){dupT='repetits';showDups();return true}
  var r=PREGUNTES.busca(p,books), l=r.l, n=l.length, m=r.potser.length;
  if(!n&&!m&&!p.fort)return false;
  lastRaw=q;lastIsbn=false;
  var tema=p.tema?'«'+p.tema+'»':'', tot=[tema].concat(p.filtres).filter(Boolean).join(', ');
  if(!n&&!m){
    mood('dubte','Ai, d\'això no en trobo cap!');
    out.innerHTML='<div class="verdict"><span class="pill" style="--c:var(--accent)"><i></i>No en trobo cap</span><p>He buscat '+esc(tot)+' als títols, als autors i a les matèries del full. Prova-ho amb una altra paraula.</p></div>'+comTitol(q);
    return true;
  }
  /* Primer els segurs; a sota, els que només hi surten per una matèria àmplia. shown els porta tots perquè es puguin tocar. */
  var un=l.slice(0,100), dos=r.potser.slice(0,100);shown=un.concat(dos);
  var compte=num(n)+(n===1?' llibre':' llibres'), diners='';
  if(p.rep&&!r.sense){
    /* El mateix compte que a «Què tinc repetit?»: sense la primera compra de cada llibre */
    var de=l.map(function(b){return DESPESA.repetit(b.l.f)}), te=de.filter(function(e){return e>0}), ns=de.filter(function(e){return e==null}).length;
    if(te.length)diners=' Les compres de més sumen '+eurosC(te.reduce(function(s,e){return s+e},0))+(ns?', sense comptar '+num(ns)+(ns===1?' llibre que no té preu':' llibres que no tenen preu'):'')+'.';
    var sm=p.grups.length?DUPS.repetits.filter(function(x){return !x.f[0].m&&!l.some(function(b){return b.l===x})}).length:0;
    if(sm)diners+=(sm===1?' Hi ha 1 repetit més sense matèria al full':' Hi ha '+num(sm)+' repetits més sense matèria al full')+' i no sé si en '+(sm===1?'és':'són')+'.';
    mood('many',n?'N\'hi ha '+num(n)+(n===1?' que surt':' que surten')+' més d\'un cop.':'Ai, no n\'estic segura. Mira aquests.');
  }else if(p.gast&&!r.sense){
    var amb=r.files.filter(function(b){return !isNaN(b.p)}), e=amb.reduce(function(s,b){return s+b.p*b.u},0), falten=r.files.length-amb.length;
    diners=amb.length?' Sumen '+eurosC(e)+(falten?', sense comptar '+num(falten)+(falten===1?' apunt que no té preu':' apunts que no tenen preu'):'')+'.':' Al full no hi ha el preu de cap.';
    mood('many',amb.length?'Hi han anat '+euros(e)+'.':'Ai, no en sé el preu!');
  }else mood('many',r.sense?(p.rep?'De repetits no en trobo cap, però mira aquests.':'Així no en trobo cap, però mira aquests.'):n?'En tinc '+num(n)+'!':'Ai, no n\'estic segura. Mira aquests.');
  out.innerHTML='<div class="verdict"><span class="pill" style="--c:var(--accent)"><i></i>'+(n?compte:'Potser '+num(m))+'</span><p>'+
    (r.sense?'No en trobo cap amb tot això: '+esc(tot)+'. Aquests són tots els que tinc de '+esc(tema)+'.':'He buscat '+esc(tot)+'.'+diners)+'</p></div>'+
    (n?rows(un,true)+(n>un.length?'<p class="more">Es mostren els primers '+un.length+'. Afina la pregunta.</p>':''):'')+
    (m?'<h2 class="sec">Potser també '+(m===1?'aquest':'aquests '+num(m))+'</h2><p class="hint">Al full tenen una matèria més àmplia, com «'+esc(r.potser[0].m.t)+'», i poden ser d\'una altra cosa.'+(p.gast?' No els he sumat.':'')+'</p>'+rows(dos,true,false,un.length)+(m>dos.length?'<p class="more">Es mostren els primers '+dos.length+'.</p>':''):'')+
    (p.edat&&!r.sense||p.ll?'<p class="more">'+(p.ll?'La llengua la dedueixo del full':'Si és infantil o juvenil ho sé per la matèria del full')+': se me\'n pot escapar algun.</p>':'')+comTitol(q);
  return true;
}
function comTitol(q){return '<p class="more"><button type="button" class="link-btn" data-lit="'+esc(q)+'">Era un títol? Busca\'l tal com l\'has escrit</button></p>'}
function exemples(){
  mood('','Pregunta\'m què tens! Toca un exemple o escriu-ne una.');
  var l=['Què tinc de feminisme per a joves?','Quants llibres tinc de cuina?','Quines novel·les tinc en anglès?','Quines novel·les tinc repetides?'];
  if(books.some(function(b){return !isNaN(b.p)}))l.push('Quant he gastat en còmics?');
  l.push('Digue\'m totes les classificacions','Quin número té la psicologia?');
  out.innerHTML='<ul class="res tap preg">'+l.map(function(x){return '<li><div class="l"><div class="t"><button type="button" class="pick" data-q="'+esc(x)+'">'+esc(x)+'</button></div></div></li>'}).join('')+
    '</ul><p class="more">Busco les paraules de la pregunta als títols, als autors i a les matèries del full. No surt res del teu dispositiu.</p>';
}
/* Totes les matèries que coneix la web, agrupades pel primer número */
function classificacions(){
  var g=MATERIES.totes();
  mood('many','Aquí les tens! Toca un grup per obrir-lo.');
  out.innerHTML='<div class="preg cdu">'+g.map(function(x){
    return '<details><summary><b class="num">'+esc(x.n)+'</b><span>'+esc(x.t)+'</span><small>'+x.l.length+'</small></summary><ul>'+x.l.map(function(e){
      return '<li><button type="button" data-mat="'+esc(e.t)+'"><b>'+esc(e.n)+'</b><span>'+esc(e.t)+'</span></button></li>'}).join('')+'</ul></details>';
  }).join('')+'</div><p class="more"><button type="button" class="link-btn" data-obre>Obre tots els grups</button></p><p class="more">És la meva llista resumida, no la CDU oficial sencera. Toca una matèria per veure\'n els llibres.</p>';
}
out.addEventListener('click',function(e){
  var b=e.target.closest('[data-q]'), l=e.target.closest('[data-lit]'), o=e.target.closest('[data-obre]');
  if(b){$('q').value=b.dataset.q;search();scrollTo(0,0)}
  if(l){literal=l.dataset.lit;$('q').value=literal;search();scrollTo(0,0)}
  if(o){var d=out.querySelectorAll('.cdu details'), obre=!d[0].open;d.forEach(function(x){x.open=obre});o.textContent=obre?'Tanca tots els grups':'Obre tots els grups'}
});
$('askB').addEventListener('click',function(){$('q').value='@ai ';search();$('q').focus()});
/* «@ai psicologia»: l'Ai diu el número de la matèria */
function askAi(q){
  if(/^(estad|despes|gast|diners|quant.*gast)/.test(norm(q))){showStats();return}
  if(/^((repeti|duplica)[a-z]*$|altres lleng)/.test(norm(q))){dupT=/^altres/.test(norm(q))?'llengues':'repetits';showDups();return}
  if(!q){exemples();return}
  var p=PREGUNTES.llegeix(q);
  if(p&&respon(p,q))return;
  diuNumero(q);
}
function diuNumero(q){
  var r=MATERIES.pregunta(q);
  if(!r.length){
    var p=PREGUNTES.llegeix(q,true);
    if(p&&p.tipus==='llibres'&&respon(p,q))return;
    mood('','Ai, aquesta matèria no la sé!');
    out.innerHTML='<div class="verdict"><p>«'+esc(q)+'» no és a la meva llista, que només té matèries generals. Prova-ho amb una paraula més àmplia.</p></div>';
    return;
  }
  var f=r[0];
  mood('many',/^\d/.test(f.n)?'El '+f.n+' és «'+f.t+'».':'«'+f.t+'» porta «'+f.n+'» a la signatura.');
  out.innerHTML='<ul class="res">'+r.map(function(e){
    return '<li><div class="l"><div class="t">'+esc(e.t)+'</div><button type="button" class="link-btn" data-mat="'+esc(e.t)+'">Mira els llibres que tinc</button></div><div class="r"><b class="num">'+esc(e.n)+'</b></div></li>';
  }).join('')+'</ul><p class="more">Són números generals. Els llibres infantils porten una «I» al davant.</p>';
}
function search(){
  picked=null;statOn=dupOn=false;
  var raw=$('q').value.trim();
  $('clr').classList.toggle('show',!!raw);
  if(raw.charAt(0)==='@'){askAi(raw.replace(/^@\s*(ai?(?![a-zà-ú]))?[\s:,]*/i,''));return}
  if(!raw||!books.length){out.innerHTML='';mood('',books.length?'Hola! Soc l\'Ai. Quin llibre busquem?':'');return}
  var d=digits(raw);
  var asIsbn=d.length>=10&&/^[\d\s\-xX]+$/.test(raw.replace(/^isbn:?\s*/i,''));
  var hits, nomesMat=false;
  if(asIsbn){var q=isbn13(d);hits=books.filter(function(b){return b.d===q})}
  else{var toks=norm(raw).split(' ').filter(Boolean);
    /* Primer els que coincideixen pel títol, l'autor…; després els que hi surten per la matèria */
    var perMat=[];
    hits=books.filter(function(b){
      if(toks.every(function(t){return b.h.indexOf(t)>=0}))return true;
      if(b.mw&&MATERIES.surt(toks,b.h,b.mw))perMat.push(b);
      return false;
    });
    /* Un títol del full sempre passa davant; si no n'hi ha cap, potser és una pregunta. Si ho és clarament,
       només mana un títol que porti la frase sencera, no un llibre que tingui les paraules escampades. */
    var preg=raw!==literal&&PREGUNTES.llegeix(raw), frase=norm(raw);
    if(preg&&(!hits.length||((preg.fort||preg.tipus!=='llibres')&&!hits.some(function(b){return norm(b.t).indexOf(frase)>=0})))&&respon(preg,raw))return;
    nomesMat=!hits.length&&perMat.length>0;
    /* Dins de la matèria, primer les que surten de la signatura, que són més precises */
    hits=hits.concat(perMat.sort(function(a,b){return b.sg-a.sg}));
  }
  lastRaw=raw;lastIsbn=asIsbn;
  if(!hits.length){
    /* Verd només amb un ISBN sencer i ben format: una lletra o un número equivocats no han de semblar un «no el tens». */
    var bo=asIsbn&&isbnBo(d);
    if(bo){mood('lliure','No el tens!');diu('lliure','No el tens','Aquest ISBN no surt al full.')}
    else mood('dubte',asIsbn?'Ai, aquest ISBN no quadra!':'Ai, no el trobo!');
    out.innerHTML='<div class="verdict"><p>'+(bo?'ISBN '+esc(raw):asIsbn?'Hi falta algun número o n\'hi ha un de canviat. Revisa\'l o escaneja el codi de barres.':
      'Cap llibre coincideix amb «'+esc(raw)+'». Mira que estigui ben escrit o, per estar-ne segur, escaneja\'l.')+'</p>'+
      (asIsbn&&!bo?'':'<div class="acts2"><a href="'+esc(aladi(asIsbn?{d:isbn13(d)}:{t:raw}))+'" target="_blank" rel="noopener">Busca\'l a l\'Aladí ↗</a>'+(WRITE?'<button type="button" class="buy" data-new="1">El compro</button>':'')+'</div>')+'</div>';
    return;
  }
  shown=hits.slice(0,100);
  if(asIsbn){bought(hits);out.innerHTML=rows(shown)+germans(hits[0]);return}
  mood('many',nomesMat?'D\'aquesta matèria en tinc '+num(hits.length)+'.':hits.length===1?'N\'he trobat un! Toca\'l si és aquest.':'N\'he trobat '+num(hits.length)+'. Toca el que busques.');
  out.innerHTML=(nomesMat?'<p class="hint">Cap coincideix pel títol ni per l\'autor: són llibres d\'aquesta matèria.</p>':'')+
    rows(shown,true)+(hits.length>shown.length?'<p class="more">Es mostren els primers '+shown.length+'. Afina la cerca.</p>':'');
}
out.addEventListener('click',function(e){
  var p=e.target.closest('.pick'), mt=e.target.closest('[data-mat]');
  if(mt){$('q').value=mt.dataset.mat;search();scrollTo(0,0);return}
  if(p&&p.dataset.i){
    var y=scrollY;
    if(confirmBook(shown[+p.dataset.i])){listY=y;scrollTo(0,0);out.querySelector('.back').focus({preventScroll:true})}
  }else if(e.target.closest('.back:not([data-surt]):not([data-graf])')){
    var i=shown.indexOf(picked);if(dupOn)showDups();else search();scrollTo(0,listY);
    var el=out.querySelector('.pick[data-i="'+i+'"]');if(el)el.focus({preventScroll:true});
  }
});
$('f').addEventListener('submit',function(e){e.preventDefault();clearTimeout(tm);search();scrollTo(0,0);$('q').blur()});
var tm;$('q').addEventListener('input',function(){clearTimeout(tm);if($('q').value.trim())mood('think','A veure…');tm=setTimeout(function(){search();scrollTo(0,0)},350)});
$('clr').addEventListener('click',function(){$('q').value='';search();$('q').focus()});

/* ---------- Estadístiques ---------- */
var statOn=false, statY='', statG=null, statN=100, statPos=0;
function euros(n){return Math.round(n).toLocaleString('ca',{useGrouping:'always'})+' €'}
function eurosC(n){return n.toLocaleString('ca',{minimumFractionDigits:2,maximumFractionDigits:2})+' €'}
function num(n){return n.toLocaleString('ca',{useGrouping:'always'})}
function showStats(){
  clearTimeout(tm);statOn=true;statG=null;dupOn=false;picked=null;
  var anys=[];
  books.forEach(function(b){if(b.yc&&!isNaN(b.p)&&anys.indexOf(b.yc)<0)anys.push(b.yc)});
  anys.sort();
  if(anys.indexOf(statY)<0)statY='';
  var r=DESPESA.resum(books.map(function(b){return {g:b.g,p:b.p,u:b.u,y:b.yc,s:b.s}}),statY);
  var h='<button type="button" class="link-btn back" data-surt>‹ Torna al cercador</button>';
  if(!r.grups.length){
    mood('','Ai, no hi trobo cap preu!');
    out.innerHTML=h+'<div class="verdict"><p>Per saber què has gastat, el full ha de tenir una columna «Preu». Si ja la té, prem «Actualitza».</p></div>';
    return;
  }
  var top=r.grups.filter(function(g){return g.g})[0]||r.grups[0], max=r.grups[0].e||1;
  mood('many','On van més diners és a «'+DESPESA.nom(top.g)+'»: '+euros(top.e)+'.');
  if(anys.length>1)h+='<div class="anys" role="group" aria-label="Any">'+[''].concat(anys).map(function(y){
    return '<button type="button" data-any="'+y+'" aria-pressed="'+(y===statY)+'">'+(y||'Tot')+'</button>'}).join('')+'</div>';
  h+='<section class="card stat"><h2>'+euros(r.total)+'</h2><p class="hint">'+num(r.ex)+' exemplars'+(statY?' de les compres del '+statY:'')+' · '+(r.total/r.ex).toLocaleString('ca',{minimumFractionDigits:2,maximumFractionDigits:2})+' € de mitjana</p><ul class="bars">'+
    r.grups.map(function(g){
      var c=DESPESA.codi(g.g), pc=g.e/r.total*100;
      return '<li><div class="bl"><button type="button" class="pickg" data-g="'+esc(g.g)+'">'+(c?'<b>'+esc(c)+'</b> ':'')+esc(DESPESA.nom(g.g))+'</button><span class="be">'+euros(g.e)+' <i aria-hidden="true">›</i></span></div>'+
        '<div class="bt" aria-hidden="true"><i style="width:'+(g.e/max*100).toFixed(1)+'%"></i></div>'+
        '<div class="m">'+num(g.n)+(g.n===1?' exemplar':' exemplars')+' · '+(pc<1?'menys de l\'1':Math.round(pc))+' %</div></li>';
    }).join('')+'</ul></section>';
  var notes=[];
  if(r.zero)notes.push(num(r.zero)+(r.zero===1?' llibre té':' llibres tenen')+' 0 exemplars al full i no sumen diners.');
  if(r.sense)notes.push(num(r.sense)+(r.sense===1?' llibre no té':' llibres no tenen')+' preu i no hi '+(r.sense===1?'compta':'compten')+(r.pestanyes.length>4?', de '+r.pestanyes.length+' pestanyes':': '+r.pestanyes.join(', '))+'.');
  out.innerHTML=h+notes.map(function(n){return '<p class="more">'+esc(n)+'</p>'}).join('');
}
/* Llibres que formen una barra de la gràfica, amb l'any triat: els mateixos que hi sumen, del que costa més al que menys */
function showGrup(){
  var l=books.filter(function(b){return b.g===statG&&!isNaN(b.p)&&b.u&&(!statY||b.yc===statY)});
  if(!l.length){showStats();return}
  l.sort(function(a,b){return b.p*b.u-a.p*a.u||a.t.localeCompare(b.t,'ca')});
  var e=0,n=0,c=DESPESA.codi(statG);
  l.forEach(function(b){e+=b.p*b.u;n+=b.u});
  mood('many','Aquí els tens: '+num(l.length)+(l.length===1?' llibre':' llibres')+' de «'+DESPESA.nom(statG)+'».');
  out.innerHTML='<button type="button" class="link-btn back" data-graf>‹ Torna a la gràfica</button>'+
    '<section class="card stat grup"><p class="gt">'+(c?'<b>'+esc(c)+'</b> ':'')+esc(DESPESA.nom(statG))+(statY?' · '+statY:'')+'</p><h2>'+euros(e)+'</h2><p class="hint">'+num(n)+(n===1?' exemplar':' exemplars')+' · del que suma més al que menys</p></section>'+
    rows(l.slice(0,statN),false,true)+(l.length>statN?'<p class="more">Se\'n mostren '+num(statN)+' de '+num(l.length)+'.</p><button type="button" class="help" data-mes>Mostra\'n més</button>':'');
}
out.addEventListener('click',function(e){
  var g=e.target.closest('[data-g]');
  if(g){statPos=scrollY;statG=g.dataset.g;statN=100;showGrup();scrollTo(0,0);out.querySelector('.back').focus({preventScroll:true});return}
  if(e.target.closest('[data-mes]')){
    var n=statN;statN+=100;showGrup();
    var a=out.querySelectorAll('.res li')[n];if(a)a.querySelector('a').focus({preventScroll:true});
    return;
  }
  if(e.target.closest('[data-graf]')){
    var era=statG;showStats();scrollTo(0,statPos);
    out.querySelectorAll('[data-g]').forEach(function(b){if(b.dataset.g===era)b.focus({preventScroll:true})});
    return;
  }
  var y=e.target.closest('[data-any]');
  if(y){statY=y.dataset.any;showStats();out.querySelector('[data-any="'+statY+'"]').focus({preventScroll:true});return}
  if(e.target.closest('[data-surt]')){$('q').value='';search();$('statB').focus({preventScroll:true})}
});
function obreStats(){$('menu').hidden=true;$('q').value='';$('clr').classList.remove('show');screen('app');showStats();scrollTo(0,0)}
$('statB').addEventListener('click',obreStats);
$('mStat').addEventListener('click',function(){if(FULL&&SHEET)obreStats()});

/* ---------- Repetits i altres llengües ---------- */
var dupOn=false, dupT='', DUPS=null;
var DUPM=[['llengues','Altres llengües','La mateixa obra en més d\'una llengua. Ho dedueixo de l\'autor i del títol: si el títol canvia molt en traduir-lo, se m\'escapa.'],
  ['repetits','Mateix ISBN','El mateix llibre apuntat més d\'una vegada al full.'],
  ['edicions','Altres edicions','Mateix autor, títol i llengua, però amb un altre ISBN. Pot ser una altra edició o un altre volum.']];
function llocs(f){return llista(f.map(function(b){var e=exText(b);return b.s+(e?' ('+e+')':'')}))}
function showDups(){
  clearTimeout(tm);dupOn=true;statOn=false;picked=null;
  var h='<button type="button" class="link-btn back" data-surt>‹ Torna al cercador</button>';
  var plens=DUPM.filter(function(m){return DUPS&&DUPS[m[0]].length});
  if(!plens.length){mood('many','No hi trobo res repetit!');out.innerHTML=h+'<div class="verdict dups"><p>Cap llibre del full no surt repetit ni en més d\'una llengua.</p></div>';return}
  var m=plens.filter(function(x){return x[0]===dupT})[0]||plens[0], l=DUPS[m[0]];dupT=m[0];
  var cost='', diners=null;
  if(dupT==='repetits'){
    /* Primer els que surten més cars; al final, els que no tenen preu */
    diners=l.map(function(x){return {x:x,e:DESPESA.repetit(x.f)}}).sort(function(a,b){return (b.e==null?-1:b.e)-(a.e==null?-1:a.e)});
    l=diners.map(function(d){return d.x});
    var amb=diners.filter(function(d){return d.e>0}), sense=diners.filter(function(d){return d.e==null}).length, zero=l.length-amb.length-sense;
    var total=amb.reduce(function(s,d){return s+d.e},0);
    if(amb.length)cost='<section class="card stat"><h2>'+euros(total)+'</h2><p class="hint">'+(sense?'com a mínim, ':'')+'en '+num(amb.length)+(amb.length===1?' llibre repetit':' llibres repetits')+'. La primera compra de cada llibre no hi compta.</p>'+
      (sense?'<p class="hint">'+num(sense)+(sense===1?' més no té':' més no tenen')+' preu al full i no se sap què '+(sense===1?'ha':'han')+' costat.</p>':'')+
      (zero?'<p class="hint">'+num(zero)+(zero===1?' més no suma':' més no sumen')+' diners: els altres apunts consten amb 0 exemplars.</p>':'')+'</section>';
  }
  mood('many',dupT==='repetits'?(total?'En repetits hi han anat '+euros(total)+'.':'N\'hi ha '+num(l.length)+' que surten més d\'un cop.'):dupT==='llengues'?'En tinc '+num(l.length)+' en més d\'una llengua.':'En tinc '+num(l.length)+' amb més d\'un ISBN.');
  shown=l.map(function(x){return dupT==='repetits'?x.f[0]:x.l[0].f[0]});
  out.innerHTML=h+'<div class="anys dups" role="group" aria-label="Què vols veure">'+plens.map(function(x){
      return '<button type="button" data-dup="'+x[0]+'" aria-pressed="'+(x===m)+'">'+x[1]+' <small>'+num(DUPS[x[0]].length)+'</small></button>'}).join('')+'</div><p class="hint">'+esc(m[2])+'</p>'+cost+
    '<ul class="res tap">'+l.map(function(x,i){
      var b=shown[i], net=function(t){return esc(String(t||'(sense títol)').split(' / ')[0].trim())};
      return '<li><div class="l"><div class="t"><button type="button" class="pick" data-i="'+i+'">'+net(b.t)+'</button></div>'+(b.a?'<div class="a">'+esc(b.a)+'</div>':'')+
        (dupT==='repetits'?'<div class="m">'+esc(llocs(x.f))+'</div>'+(diners[i].e?'<div class="tags"><span>'+diners[i].e.toLocaleString('ca',{minimumFractionDigits:2,maximumFractionDigits:2})+' € de més</span></div>':''):
          '<ul class="ob">'+x.l.map(function(y){return '<li>'+(dupT==='llengues'?'<b>'+esc(EDICIONS.nom(y.ll)||'?')+'</b> '+net(y.f[0].t):'ISBN '+esc(y.d||y.f[0].i||'—'))+'<span class="m">'+esc(llocs(y.f))+'</span></li>'}).join('')+'</ul>')+
        (x.segur===false?'<div class="tags"><span>Probable</span></div>':'')+'</div></li>';
    }).join('')+'</ul>';
}
function obreDups(){$('menu').hidden=true;$('q').value='';$('clr').classList.remove('show');screen('app');showDups();scrollTo(0,0)}
out.addEventListener('click',function(e){
  var b=e.target.closest('[data-dup]');
  if(b){dupT=b.dataset.dup;showDups();out.querySelector('[data-dup="'+dupT+'"]').focus({preventScroll:true})}
});
$('dupB').addEventListener('click',obreDups);
$('mDup').addEventListener('click',function(){if(FULL&&SHEET)obreDups()});

/* ---------- Escàner ---------- */
var scanDlg=$('scanDlg'), video=$('cam'), stream=null, timer=null, scanId=0, zxr=null, zxHints=null, bd=null;
var scanCv=document.createElement('canvas');
var MSG_APUNTA='Apunta al codi de barres del llibre.', MSG_LLUNY='Allunya una mica el mòbil fins que les barres es vegin nítides.';
function validIsbn(c){return /^(97[89]\d{10}|\d{9}[\dX])$/.test(c)}
function found(code){stopCam();closeD(scanDlg);$('q').value=code;search();scrollTo(0,0)}
function stopCam(){
  scanId++;clearTimeout(timer);timer=null;
  if(stream){stream.getTracks().forEach(function(t){t.stop()});stream=null}
  video.srcObject=null;
}
/* Lector del mateix navegador (Android). A l'iPhone no n'hi ha. */
function native(src){
  if(!('BarcodeDetector' in window))return Promise.resolve(null);
  try{
    bd=bd||new BarcodeDetector({formats:['ean_13']});
    return bd.detect(src).then(function(r){for(var i=0;i<r.length;i++)if(validIsbn(r[i].rawValue))return r[i].rawValue;return null}).catch(function(){return null});
  }catch(e){return Promise.resolve(null)}
}
/* Retalla i redueix la imatge i la passa a grisos. Petita sempre: l'iPhone no pot treballar amb fotos massa grans. */
function greyOf(src,sx,sy,sw,sh,max){
  var k=Math.min(1,max/Math.max(sw,sh)),w=Math.round(sw*k),h=Math.round(sh*k),n=w*h;
  scanCv.width=w;scanCv.height=h;
  var x=scanCv.getContext('2d',{willReadFrequently:true});
  x.drawImage(src,sx,sy,sw,sh,0,0,w,h);
  var d=x.getImageData(0,0,w,h).data,g=new Uint8ClampedArray(n);
  for(var i=0,j=0;i<n;i++,j+=4)g[i]=(d[j]*77+d[j+1]*150+d[j+2]*29)>>8;
  return {g:g,w:w,h:h};
}
function turned(o){var r=new Uint8ClampedArray(o.w*o.h);for(var y=0;y<o.h;y++)for(var x=0;x<o.w;x++)r[x*o.h+o.h-1-y]=o.g[y*o.w+x];return {g:r,w:o.h,h:o.w}}
function readSharp(o){
  var Z=window.ZXing;if(!Z)return null;
  if(!zxr){zxHints=new Map();zxHints.set(Z.DecodeHintType.POSSIBLE_FORMATS,[Z.BarcodeFormat.EAN_13]);zxHints.set(Z.DecodeHintType.TRY_HARDER,true);zxr=new Z.MultiFormatOneDReader(zxHints)}
  try{var c=zxr.decode(new Z.BinaryBitmap(new Z.GlobalHistogramBinarizer(new Z.RGBLuminanceSource(o.g,o.w,o.h))),zxHints).getText();return validIsbn(c)?c:null}catch(e){return null}
}
function readGrey(o){return readSharp(o)||BORROS.decode(o.g,o.w,o.h)}
function noCam(){stopCam();$('scanMsg').textContent='No puc obrir la càmera aquí. Fes una foto del codi de barres.'}
/* Més resolució i, si el mòbil ho permet, zoom: així no cal acostar-se tant que la càmera desenfoqui. */
function tuneCam(s){
  var t=s.getVideoTracks()[0],c;
  try{c=t.getCapabilities?t.getCapabilities():{}}catch(e){return}
  if(c.focusMode&&c.focusMode.indexOf&&c.focusMode.indexOf('continuous')>=0)t.applyConstraints({advanced:[{focusMode:'continuous'}]}).catch(function(){});
  if(c.zoom&&c.zoom.max>1)t.applyConstraints({advanced:[{zoom:Math.min(2,c.zoom.max)}]}).catch(function(){});
}
function scanLoop(id){
  var last=null,n=0,t0=Date.now(),hinted=false;
  function seen(c){if(id!==scanId||!c)return;if(c===last){found(c);return}last=c}   /* dues lectures iguals abans de donar-lo per bo */
  function tick(){
    if(id!==scanId)return;
    if(video.readyState<2||!video.videoWidth){timer=setTimeout(tick,100);return}
    native(video).then(function(c){
      if(id!==scanId)return;
      if(!c)try{
        /* només el tros que es veu a la pantalla (4:3 centrat) */
        var vw=video.videoWidth,vh=video.videoHeight,w=Math.min(vw,vh*4/3),h=w*3/4;
        var o=greyOf(video,(vw-w)/2,(vh-h)/2,w,h,1080);
        c=readGrey(n%3===2?turned(o):o);
      }catch(e){}
      n++;seen(c);
      if(id!==scanId)return;
      if(!hinted&&Date.now()-t0>5000){hinted=true;$('scanMsg').textContent=MSG_LLUNY}
      timer=setTimeout(tick,40);
    });
  }
  tick();
}
function startScan(){
  stopCam();
  var id=scanId;
  $('scanMsg').textContent=MSG_APUNTA;
  mood('think','Ensenya\'m el codi de barres!');
  openD(scanDlg);
  if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){noCam();return}
  navigator.mediaDevices.getUserMedia({video:{facingMode:'environment',width:{ideal:1920},height:{ideal:1080}},audio:false}).then(function(s){
    if(id!==scanId){s.getTracks().forEach(function(t){t.stop()});return}   /* ja s'ha tancat */
    stream=s;video.srcObject=s;
    var p=video.play();if(p&&p.catch)p.catch(function(){});
    tuneCam(s);
    scanLoop(id);
  }).catch(function(){if(id===scanId)noCam()});
}
$('scan').addEventListener('click',startScan);
$('scanClose').addEventListener('click',function(){stopCam();closeD(scanDlg)});
scanDlg.addEventListener('close',function(){
  stopCam();
  if(lastMood[0]!=='think')return;
  /* Tancat sense llegir res: l'Ai deixa de demanar el codi i torna al que hi havia */
  if($('q').value.trim()&&books.length){var p=picked;search();if(p)confirmBook(p)}
  else mood('','Hola! Soc l\'Ai. Quin llibre busquem?');
});
$('usePhoto').addEventListener('click',function(){$('photo').click()});
/* Mira la foto sencera i, si cal, el centre ampliat, dreta i girada. */
function readPhoto(img){
  var W=img.naturalWidth,H=img.naturalHeight,tries=[[1,1600],[.6,1600],[1,2600]];
  return native(img).then(function(c){
    function step(i){
      if(c||i>=tries.length)return c;
      var f=tries[i][0],o=greyOf(img,W*(1-f)/2,H*(1-f)/2,W*f,H*f,tries[i][1]);
      c=readGrey(o)||readGrey(turned(o));
      return new Promise(function(r){setTimeout(r,0)}).then(function(){return step(i+1)});
    }
    return step(0);
  });
}
$('photo').addEventListener('change',function(e){
  var f=e.target.files[0];if(!f)return;
  var url=URL.createObjectURL(f),img=new Image();
  $('scanMsg').textContent='Llegint la foto…';
  function done(c){
    URL.revokeObjectURL(url);e.target.value='';
    if(!scanDlg.open)return;
    if(c){found(c);return}
    $('scanMsg').textContent='No he trobat cap ISBN a la foto. Prova-ho una mica més lluny, amb llum i que les barres es vegin nítides.';
    if(stream){var p=video.play();if(p&&p.catch)p.catch(function(){})}   /* l'iPhone atura la càmera en fer la foto */
  }
  img.onload=function(){setTimeout(function(){readPhoto(img).then(done).catch(function(){done(null)})},30)};
  img.onerror=function(){done(null)};
  img.src=url;
});

/* ---------- El compro ---------- */
var dlg=$('dlg');
function openBuy(pre){
  if(!WRITE)return;
  $('bTitol').value=pre.t||'';$('bAutor').value='';$('bIsbn').value=pre.i||'';$('bNotes').value='';
  $('bEx').value=1;$('bMsg').textContent='';$('bQui').value=lsGet(LSK)||(USER&&USER.full)||'';
  openD(dlg);
  setTimeout(function(){$(pre.i?'bTitol':'bAutor').focus()},50);
}
out.addEventListener('click',function(e){
  if(!e.target.closest('button.buy'))return;
  openBuy(lastIsbn?{i:lastRaw}:{t:lastRaw});
});
$('bCancel').addEventListener('click',function(){closeD(dlg)});
function clean(s,max){return String(s||'').replace(/^[\s=+\-@']+/,'').trim().slice(0,max)}
function stamp(){var d=new Date(),p=function(n){return (n<10?'0':'')+n};return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())+' '+p(d.getHours())+':'+p(d.getMinutes())}
function ensureWebSheet(base){
  if(DATA&&DATA.tabs&&DATA.tabs.indexOf(WEB_SHEET)>=0)return Promise.resolve();
  return api('POST',base+':batchUpdate',{requests:[{addSheet:{properties:{title:WEB_SHEET,gridProperties:{frozenRowCount:1}}}}]}).then(function(r){
    var sid=r.replies[0].addSheet.properties.sheetId;
    return api('POST',base+':batchUpdate',{requests:[
      {updateCells:{start:{sheetId:sid,rowIndex:0,columnIndex:0},fields:'userEnteredValue,userEnteredFormat.textFormat.bold',
        rows:[{values:WEB_HEADER.map(function(h){return {userEnteredValue:{stringValue:h},userEnteredFormat:{textFormat:{bold:true}}}})}]}},
      {repeatCell:{range:{sheetId:sid,startColumnIndex:1,endColumnIndex:2},cell:{userEnteredFormat:{numberFormat:{type:'TEXT'}}},fields:'userEnteredFormat.numberFormat'}}
    ]});
  }).catch(function(e){if(!/already exists|ja existeix|existe/i.test(e.message))throw e});
}
/* Afegeix la compra a les dades guardades al mòbil, perquè surti a l'instant encara que no hi hagi connexió per tornar a llegir el full. */
function addLocal(p){
  var d=addLocalTo(DATA||{at:new Date().toISOString(),name:FULL.name,tabs:[],sheets:[],rows:[]},p);
  if(d.tabs&&d.tabs.indexOf(WEB_SHEET)<0)d.tabs.push(WEB_SHEET);
  lsSet(lsData(),JSON.stringify(d));
  return d;
}
/* RAW: Google desa el text tal com és i no l'interpreta mai com a fórmula. */
function writeRow(p){
  if(DEMO){var x=lsJson('ai-demo-compres')||[];x.push(p);lsSet('ai-demo-compres',JSON.stringify(x));return new Promise(function(r){setTimeout(r,400)})}
  var base=SHEETS+encodeURIComponent(SHEET);
  return ensureWebSheet(base).then(function(){
    return api('POST',base+'/values/'+encodeURIComponent("'"+WEB_SHEET+"'!A1")+':append?valueInputOption=RAW&insertDataOption=INSERT_ROWS',
      {values:[[stamp(),p.isbn,p.titol,p.autor,p.exemplars,p.qui,p.notes]]});
  });
}
$('bf').addEventListener('submit',function(e){
  e.preventDefault();
  if(!WRITE)return;
  var p={titol:clean($('bTitol').value,300),autor:clean($('bAutor').value,200),isbn:clean($('bIsbn').value,40),
    exemplars:Math.max(1,Math.min(99,parseInt($('bEx').value,10)||1)),qui:clean($('bQui').value,80),notes:clean($('bNotes').value,300)};
  if(!p.titol&&!p.isbn){$('bMsg').textContent='Cal el títol o l\'ISBN.';return}
  if(!p.qui){$('bMsg').textContent='Cal posar qui el compra.';return}
  lsSet(LSK,p.qui);
  $('bOk').disabled=true;$('bMsg').textContent='Desant…';
  var fail=function(err){
    $('bOk').disabled=false;
    $('bMsg').textContent=err.status===403?'No tens permís per editar aquest full. Demana a qui l\'ha creat que te\'l comparteixi com a Editor.':(navigator.onLine===false?'No hi ha connexió. Torna-ho a provar quan en tinguis.':err.message||'No s\'ha pogut desar.');
  };
  withToken(function(){
    writeRow(p).then(function(){
      $('bOk').disabled=false;closeD(dlg);
      $('q').value=p.isbn||p.titol;ingest(addLocal(p));
      mood('many','Apuntat! Ja surt a COMPRES WEB.');
    }).catch(fail);
  },fail);
});

/* ---------- Mode de prova ---------- */
function demoSheets(){
  return {names:['SAB1-26','SELPART1-26','ALTRES COMPRES','Llegenda'],grids:[
    [['titol','autor','materia','ISBN','exemplars Sant Andreu','exemplars Bon Pastor','preuExemplar'],
     ['La plaça del Diamant','Rodoreda, Mercè','Novel·la','9788413035505','1','1','12,95'],
     ['Jo confesso','Cabré, Jaume','Novel·la','9788475882208','1','','21,90'],
     ['Canto jo i la muntanya balla','Sala, Irene','Novel·la','9788433915467','2','1','18,90'],
     ['Permagel','Marçal, Eva Baltasar','Novel·la','9788412026405','1','','16,50'],
     ['Tot el que hem perdut','Barceló, Marta','Novel·la','9788466431125','','1','19,95'],
     ['Les veus del Pamano','Cabré, Jaume','Novel·la','9788497872010','1','1','22,00'],
     ['Cent anys de solitud','García Márquez, Gabriel','Novel·la','9788429776447','1','','21,90'],
     ['Una pàtria','Neus Canyelles','Poesia','9788415954439','1','','14,00']],
    [['Unitats','Signatura','Autor','Títol','ISBN','Editorial','Any publicació','Preu'],
     ['2','N Gar','Gabriel García Márquez','Cien años de soledad','9788439738305','Random House','2023','24,90'],
     ['1','N Bar','Maria Barbal','Pedra de tartera','9788475965673','Edicions de 1984','2019','18,00'],
     ['1','N Sal','Joan Sales','Incerta glòria','9788497870443','Club Editor','2012','23,50'],
     ['3','N Elh','Najat El Hachmi','El lunes nos querrán','9788423358373','Destino','2021','20,90'],
     ['1','N Roi','Montserrat Roig','El temps de les cireres','9788418033575','Edicions 62','2021','17,95']],
    [['Compres puntuals'],['Títol','Autor','ISBN'],
     ['Solitud','Víctor Català','9788418033322'],
     ['Jo confesso','Jaume Cabré','9788475882208'],
     ['La mort i la primavera','Mercè Rodoreda','9788475883137']],
    [['Llegenda'],['SAB: Servei de Biblioteques']]
  ]};
}
function mergeLocal(d){
  if(!WRITE)return d;
  (lsJson('ai-demo-compres')||[]).forEach(function(p){addLocalTo(d,p)});
  return d;
}
function addLocalTo(d,p){
  var idx=-1;d.sheets.forEach(function(s,i){if(s.n===WEB_SHEET)idx=i});
  if(idx<0){idx=d.sheets.length;d.sheets.push({n:WEB_SHEET,k:'WEB',ex:['Exemplars']})}
  d.rows.push([idx,p.titol,p.autor,p.isbn,[String(p.exemplars)],p.qui,p.notes||'','','']);
  return d;
}

/* ---------- Pantalla d'inici i ús sense connexió ---------- */
var instalar=null;
addEventListener('beforeinstallprompt',function(e){e.preventDefault();instalar=e});
$('mIni').hidden=ICONA;
$('mIni').addEventListener('click',function(){
  $('menu').hidden=true;
  var p=IOS?['Obre aquesta web amb el Safari','Prem el botó de compartir, el quadrat amb una fletxa cap amunt','Tria «Afegeix a la pantalla d\'inici»']:
    instalar?['Prem «Instal·la-la» i accepta']:['Obre el menú del navegador, els tres punts','Tria «Instal·la l\'aplicació» o «Afegeix a la pantalla d\'inici»'];
  $('iniP').innerHTML=p.map(function(x){return '<li><div><b>'+esc(x)+'</b></div></li>'}).join('');
  $('iniB').hidden=!instalar;openD($('ini'));
});
$('iniB').addEventListener('click',function(){if(instalar){instalar.prompt();instalar=null}closeD($('ini'))});
/* Desa els fitxers de la web al dispositiu (sw.js). Les dades del full ja es desen a banda. */
if('serviceWorker' in navigator)try{navigator.serviceWorker.register('sw.js').catch(function(){})}catch(e){}
addEventListener('offline',function(){if(books.length&&!busy)setStatus('')});
addEventListener('online',function(){if(!tc)initGis();if(books.length&&!busy)setStatus('')});

/* ---------- Guia i inici ---------- */
var guide=$('guide');
document.addEventListener('click',function(e){if(e.target.closest('[data-guide]')){$('menu').hidden=true;openD(guide)}});
$('demoTag').hidden=!DEMO;
document.querySelectorAll('[data-escriure]').forEach(function(x){x.hidden=!WRITE});
document.querySelectorAll('[data-consulta]').forEach(function(x){x.hidden=WRITE});
initGis();
USER=lsJson(LSU);FULL=lsJson(LSF);
var back=DEMO?null:pickReturn();
if(back&&back.entra)acabaEntrada(back);
else if(USER&&back)finishPick(back);
else if(USER&&FULL&&FULL.id){start(false)}
else if(USER){showUser();showPick()}
else showWelcome();
})();
