/* Arribades: llegeix l'Excel de la caixa, el compara amb el full i interpreta els colors del full.
   Tot es fa al navegador; aquí no hi ha cap connexió ni s'escriu res. */
var ARRIBADES=(function(){
  function norm(s){return String(s==null?'':s).replace(/&#\d+;/g,' ').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()}

  /* ---------- Llegir el fitxer (.xlsx o .csv) ---------- */
  function avis(m){var e=new Error(m);e.avis=true;return e}
  function infla(bytes){
    if(!window.DecompressionStream)throw avis('Aquest navegador és massa antic per llegir l\'Excel. Actualitza\'l o prova-ho des d\'un altre dispositiu.');
    return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer();
  }
  /* Un .xlsx és un zip: se'n llegeix l'índex, que és al final */
  function zip(buf){
    var v=new DataView(buf), u=new Uint8Array(buf), i=buf.byteLength-22, f={};
    while(i>=0&&v.getUint32(i,true)!==0x06054b50)i--;
    if(i<0)throw avis('No puc obrir aquest Excel: sembla incomplet.');
    var n=v.getUint16(i+10,true), p=v.getUint32(i+16,true), td=new TextDecoder();
    while(n--&&v.getUint32(p,true)===0x02014b50){
      var ln=v.getUint16(p+28,true);
      f[td.decode(u.subarray(p+46,p+46+ln)).replace(/^\//,'')]={m:v.getUint16(p+10,true),c:v.getUint32(p+20,true),o:v.getUint32(p+42,true)};
      p+=46+ln+v.getUint16(p+30,true)+v.getUint16(p+32,true);
    }
    return function(nom){
      var e=f[nom];if(!e)return Promise.resolve(null);
      var s=e.o+30+v.getUint16(e.o+26,true)+v.getUint16(e.o+28,true), b=u.subarray(s,s+e.c);
      return Promise.resolve(e.m===0?b:infla(b)).then(function(x){return new DOMParser().parseFromString(td.decode(x),'application/xml')});
    };
  }
  function els(x,n){return x?Array.prototype.slice.call(x.getElementsByTagNameNS('*',n)):[]}
  function text(x){return els(x,'t').filter(function(t){return t.parentNode.localName!=='rPh'}).map(function(t){return t.textContent}).join('')}
  function columna(ref){var n=0,m=/^[A-Z]+/.exec(ref||'');if(!m)return -1;for(var i=0;i<m[0].length;i++)n=n*26+m[0].charCodeAt(i)-64;return n-1}
  function xlsx(buf){
    var obre=zip(buf), ss;
    return Promise.all([obre('xl/workbook.xml'),obre('xl/_rels/workbook.xml.rels'),obre('xl/sharedStrings.xml')]).then(function(r){
      if(!r[0])throw avis('Aquest fitxer no és un Excel.');
      var rel={};els(r[1],'Relationship').forEach(function(x){rel[x.getAttribute('Id')]=x.getAttribute('Target')});
      ss=els(r[2],'si').map(text);
      var fulls=els(r[0],'sheet').filter(function(s){return !/hidden/i.test(s.getAttribute('state')||'')});
      return Promise.all(fulls.map(function(s){
        var id=s.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships','id')||s.getAttribute('r:id'), t=rel[id]||'';
        return obre(t.charAt(0)==='/'?t.slice(1):'xl/'+t).then(function(x){
          return {n:s.getAttribute('name'),v:els(x,'row').map(function(fila){
            var o=[];
            els(fila,'c').forEach(function(c,i){
              var k=columna(c.getAttribute('r')), ty=c.getAttribute('t'), v=els(c,'v')[0], val=v?v.textContent:'';
              if(ty==='s')val=ss[+val]||'';
              else if(ty==='inlineStr')val=text(c);
              else if((!ty||ty==='n')&&/e/i.test(val)&&!isNaN(val))val=String(Number(val)); /* 9.78E12 */
              o[k<0?i:k]=val;
            });
            return Array.from(o,function(x){return x==null?'':x});
          })};
        });
      }));
    });
  }
  function csv(buf){
    var t;try{t=new TextDecoder('utf-8',{fatal:true}).decode(buf)}catch(e){t=new TextDecoder('windows-1252').decode(buf)}
    var cap=t.split(/\r?\n/).slice(0,10).join('\n'), sep=[';','\t',','].sort(function(a,b){return cap.split(b).length-cap.split(a).length})[0];
    var v=[[]], c='', q=false;
    for(var i=0;i<t.length;i++){
      var h=t[i];
      if(q){if(h==='"'){if(t[i+1]==='"'){c+='"';i++}else q=false}else c+=h}
      else if(h==='"'&&!c)q=true;
      else if(h===sep){v[v.length-1].push(c);c=''}
      else if(h==='\n'){v[v.length-1].push(c);c='';v.push([])}
      else if(h!=='\r')c+=h;
    }
    v[v.length-1].push(c);
    return [{n:'',v:v}];
  }
  function fitxer(f){
    if(f.size>20e6)return Promise.reject(avis('Aquest fitxer és massa gros per ser un Excel d\'arribades.'));
    return f.arrayBuffer().then(function(b){
      var u=new Uint8Array(b), cap=String.fromCharCode.apply(null,u.subarray(0,300));
      if(/^PK/.test(cap))return xlsx(b);
      if(/^%PDF/.test(cap))throw avis('Això és un PDF i de moment només sé llegir Excels.');
      if(u[0]===0xD0&&u[1]===0xCF)throw avis('Aquest Excel és del format antic (.xls). Obre\'l, desa\'l com a .xlsx i torna-ho a provar.');
      if(/\.(csv|txt)$/i.test(f.name)&&!/<html|<table/i.test(cap))return csv(b);
      throw avis('No sé llegir aquest fitxer. Ha de ser un Excel (.xlsx).');
    });
  }

  /* ---------- De taula a llibres ---------- */
  var eines; /* {isbnDe, isbnBo, isbn13}: les mateixes de la cerca */
  function codi(s){var d=eines.isbnDe(s);return d.length>=10?eines.isbn13(d):''}
  function nombre(s){var n=parseFloat(String(s==null?'':s).replace(',','.'));return isNaN(n)?null:n}
  function llibres(fulls){
    var l=[], zero=0;
    fulls.forEach(function(f){
      var v=f.v, h=-1, nh=[];
      for(var i=0;i<Math.min(v.length,25);i++){
        var x=v[i].map(norm);
        if(x.some(function(c){return /^(titol|titulo|title)/.test(c)})||x.filter(function(c){return /^(isbn|ean|descripcio|autor)/.test(c)}).length>1){h=i;nh=x;break}
      }
      var troba=function(re,no){for(var i=0;i<nh.length;i++)if(re.test(nh[i])&&!(no&&no.test(nh[i])))return i;return -1};
      var cT=troba(/^(titol|titulo|title)/), cA=troba(/^(autor|author)/), cI=troba(/isbn/);
      if(cT<0)cT=troba(/^(descripcio|descripcion|article|articulo|obra)/);
      if(cI<0)cI=troba(/^(ean|codi de barres|codigo de barras)/);
      var cU=troba(/(rebu|servi|enviad|entregad|lliurad)/,/data|fecha/);
      if(cU<0||!v.slice(h+1).some(function(r){return String(r[cU]==null?'':r[cU]).trim()}))cU=troba(/^(unitats|unidades|exemplars|ejemplares|quantitat|cantidad|uds?)/);
      if(cI<0){ /* sense capçalera: la columna que té ISBN bons */
        var n={};v.forEach(function(r){r.forEach(function(c,i){if(eines.isbnBo(eines.isbnDe(c)))n[i]=(n[i]||0)+1})});
        var k=Object.keys(n).sort(function(a,b){return n[b]-n[a]})[0];if(k!=null)cI=+k;
      }
      if(cT<0&&cI<0)return;
      var cel=function(r,i){return i<0||r[i]==null?'':String(r[i]).trim()};
      for(var j=h+1;j<v.length;j++){
        var r=v[j], t=cel(r,cT), is=cel(r,cI), d=codi(is), a=cel(r,cA), u=nombre(cel(r,cU));
        if(!d&&!(t&&(a||is)))continue;             /* línies de total, separadors… */
        if(h>=0&&norm(t)===nh[cT]&&norm(a)===(nh[cA]||''))continue;
        if(u===0){zero++;continue}
        l.push({t:t,a:a,i:is,d:d,u:u==null?1:u});
      }
    });
    return {l:l,zero:zero};
  }

  /* ---------- Comparar ---------- */
  var BUIT=/^(el|la|els|les|l|los|las|un|una|uns|unes|de|del|d|i|y|the|a|en)$/;
  function principal(t){return String(t||'').split(' / ')[0]}
  function mots(t){return norm(principal(t)).split(' ').filter(function(w){return w&&!BUIT.test(w)})}
  function xifres(m){return m.filter(function(w){return /^(\d+|i{1,3}|iv|vi{0,3}|ix|x)$/.test(w)}).join(' ')}
  function mateixAutor(a,b){
    var x=norm(a).split(' ').filter(function(w){return w.length>2}), y=norm(b).split(' ');
    return x.some(function(w){return y.indexOf(w)>=0});
  }
  /* 1: títol igual · 0…1: part de paraules en comú */
  function semblen(a,b){
    if(!a.length||!b.length)return 0;
    if(a.join(' ')===b.join(' '))return 1;
    var c=a.filter(function(w,i){return b.indexOf(w)>=0&&a.indexOf(w)===i}).length;
    return Math.min(.99,2*c/(a.length+b.length));
  }
  /* llista: llibres de la caixa · full: llibres del full, amb ar={ok:…}.
     Cada resultat: {x, tipus, c:[candidats], tria:bool, nota}. tipus: be | dubte | ja | no */
  function compara(llista,full){
    var perIsbn={}, perMot={}, M=full.map(function(b){return mots(b.t)}), usats=new Set(), hits={};
    full.forEach(function(b,i){
      if(b.d.length>=10)(perIsbn[b.d]=perIsbn[b.d]||[]).push(i);
      M[i].forEach(function(w,k){if(M[i].indexOf(w)===k)(perMot[w]=perMot[w]||[]).push(i)});
    });
    llista.forEach(function(x){(perIsbn[x.d]||[]).forEach(function(i){hits[full[i].s]=(hits[full[i].s]||0)+1})});
    var arribat=function(i){return full[i].ar&&full[i].ar.ok};
    var r=llista.map(function(x){
      var tots=(x.d&&perIsbn[x.d])||[], lliures=tots.filter(function(i){return !arribat(i)&&!usats.has(i)});
      if(!tots.length)return null;
      /* Una fila amb 0 exemplars només compta si no n'hi ha cap altra del mateix llibre */
      if(tots.some(function(i){return full[i].u!==0}))lliures=lliures.filter(function(i){return full[i].u!==0});
      var fet=tots.filter(arribat)[0];
      if(!lliures.length)return {x:x,tipus:'ja',c:[full[fet==null?tots[0]:fet]],nota:tots.some(function(i){return usats.has(i)})?'Surt més d\'un cop a l\'Excel':''};
      /* Si és a més d'una pestanya, primer la que té més llibres d'aquesta caixa */
      lliures.sort(function(a,b){return hits[full[b].s]-hits[full[a].s]||a-b});
      usats.add(lliures[0]);
      var m=mots(x.t), xoca=m.length&&M[lliures[0]].length&&semblen(m,M[lliures[0]])<.2;
      var b=full[lliures[0]], nota=xoca?'L\'ISBN és el mateix, però el títol no s\'assembla':
        lliures.length>1?'Surt en '+lliures.length+' files del full: mira quina és':
        fet!=null?'Ja n\'havia arribat un, de '+full[fet].s+': mira que aquest sigui un altre exemplar':
        x.u<b.u?'N\'has demanat '+b.u+' i a l\'Excel n\'hi ha '+x.u:x.u>b.u&&b.u>0?'A l\'Excel n\'hi ha '+x.u+' i n\'havies demanat '+b.u:'';
      return {x:x,tipus:nota?'dubte':'be',tria:!xoca,c:lliures.map(function(i){return full[i]}),nota:nota};
    });
    /* Els que no surten per ISBN: pel títol i l'autor, entre les files que encara queden lliures */
    return r.map(function(q,k){
      if(q)return q;
      var x=llista[k], m=mots(x.t), n={}, xm=xifres(m);
      m.forEach(function(w,i){if(m.indexOf(w)===i)(perMot[w]||[]).forEach(function(j){n[j]=(n[j]||0)+1})});
      var c=Object.keys(n).map(Number).filter(function(j){return n[j]*2>=Math.min(m.length,M[j].length)}).map(function(j){
        var s=semblen(m,M[j]), a=mateixAutor(x.a,full[j].a)||(s===1&&m.length>1&&!norm(x.a)&&!norm(full[j].a));
        /* «Títol» i «Títol : subtítol» són el mateix si coincideix l'autor */
        var t1=norm(principal(x.t).split(/ ?: /)[0]), t2=norm(principal(full[j].t).split(/ ?: /)[0]);
        if(a&&t1&&t1===t2)s=Math.max(s,.95);
        return {j:j,s:s,a:a,v:xm===xifres(M[j])};
      }).filter(function(o){return (o.a&&o.s>=.6)||(o.s>=.9&&(!x.a||!full[o.j].a))});
      c.sort(function(p,q){var P=p.s>=.95&&p.a, Q=q.s>=.95&&q.a;return (q.v-p.v)||(Q-P)||(P&&Q?0:q.s-p.s)||(hits[full[q.j].s]||0)-(hits[full[p.j].s]||0)});
      var lliures=c.filter(function(o){return !arribat(o.j)&&!usats.has(o.j)});
      if(!lliures.length)return {x:x,tipus:'no',c:[],nota:c.length&&c[0].s>=.95&&c[0].v?'N\'hi ha un amb el mateix títol i un altre ISBN que ja constava com a arribat ('+full[c[0].j].s+')':''};
      var p=lliures[0], segur=p.a&&p.v&&p.s>=.95;
      if(segur)usats.add(p.j);
      return {x:x,tipus:'dubte',tria:segur,c:lliures.slice(0,5).map(function(o){return full[o.j]}),
        nota:!p.v?'Compte: pot ser un altre volum':segur?(x.d?'Mateix títol i autor, però un altre ISBN':'Mateix títol i autor; a l\'Excel no hi ha cap ISBN bo'):p.s===1?'El títol és el mateix, però no puc comprovar-ne l\'autor':'El títol s\'assembla, però no és igual'};
    });
  }

  /* ---------- Colors del full ----------
     L'ISBN pintat vol dir que el llibre ha arribat, i el color diu en quin lot (pestanya «Llegenda»).
     Si tota la fila està pintada, només compta quan el color és a la Llegenda: pot ser una altra marca. */
  function any(s){var m=String(s||'').match(/20\d\d/);return m?+m[0]:0}
  function hex(c){
    if(!c)return '';
    var h=[c.red,c.green,c.blue].map(function(x){return ('0'+Math.round((x||0)*255).toString(16)).slice(-2)}).join('');
    return h==='ffffff'?'':h;
  }
  function rgb(h){return {red:parseInt(h.slice(0,2),16)/255,green:parseInt(h.slice(2,4),16)/255,blue:parseInt(h.slice(4,6),16)/255}}
  /* files: [[text, color]] de la Llegenda */
  function llegenda(files){
    var l=[], solt='';
    files.forEach(function(f,i){
      var n=String(f[0]||'').trim(), c=f[1]||'';
      if(n){l.push({n:n,c:c||solt,f:i,any:any(n)});solt=''}
      else solt=c;                                  /* color sense nom: és del nom de sota, si no en té */
    });
    return l;
  }
  function estat(c,fila,anyPestanya,leg){
    if(!c)return {ok:false};
    var primer=Math.min.apply(null,leg.map(function(x){return x.any}).filter(Boolean)), y=any(anyPestanya);
    /* Un lot no pot portar llibres triats en un any posterior */
    var l=leg.filter(function(x){return x.c===c&&!(y&&(x.any?x.any<y:primer!==Infinity&&y>=primer))});
    if(!l.length&&fila)return {ok:false,altra:true};
    return {ok:true,c:c,lots:l.map(function(x){return x.n})};
  }
  var COLORS=['ffd966','9fc5e8','b6d7a8','ea9999','b4a7d6','f9cb9c','a2c4c9','d5a6bd','ffe599','6fa8dc','93c47d','e06666','8e7cc3','f6b26b','76a5af','c27ba0'];
  function colorNou(usats){return COLORS.filter(function(c){return usats.indexOf(c)<0})[0]||('00000'+Math.floor(Math.random()*0xbbbbbb+0x333333).toString(16)).slice(-6)}

  return {ini:function(e){eines=e},fitxer:fitxer,llibres:llibres,compara:compara,hex:hex,rgb:rgb,llegenda:llegenda,estat:estat,colorNou:colorNou,norm:norm};
})();
