/* Llibres repetits i edicions de la mateixa obra en altres llengües.
   Es dedueix del full (ISBN, autor, títol i signatura), sense consultar res a fora.
   - Mateix ISBN: repetit segur.
   - Mateix autor i mateix títol, o títol traduït: una altra edició o una altra llengua. Pot fallar: per això hi ha «segur» i «probable». */
var EDICIONS=(function(){
  var NOM={ca:'català',es:'castellà',en:'anglès',fr:'francès',de:'alemany',it:'italià',ar:'àrab',gl:'gallec',eu:'basc',pt:'portuguès'};
  function pla(s){return String(s==null?'':s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()}
  function set(s){var o=Object.create(null);s.split(' ').forEach(function(w){o[w]=1});return o}
  /* Alguns catàlegs exporten l'apòstrof com a «?» */
  function net(t){return String(t||'').replace(/([a-zà-ÿ])[?’´`](?=[a-zà-ÿ])/gi,"$1'")}

  /* ---------- Llengua ---------- */
  var PAR={
    ca:set('els les l d amb i als del el la un una de dels pels del un una uns unes és són què perquè per quan on com meva meu teva seva seu nostre nostra aquest aquesta tot tots res més mai sense fins nit dia dies home dona dones llibre any anys món mon cor vida gos gat petit petita casa meves seves nosaltres jo tu vaig va ser fer dir estimar germanes germà neu foc aigua ull ulls'),
    es:set('de el la los las y con del al unos unas son qué que porque por para cuando donde como mi tu su nuestro nuestra este esta todo todos nada más nunca hasta noche día días hombre mujer mujeres libro año años mundo corazón vida perro gato pequeño pequeña casa mis sus nosotros yo fue ser hacer decir amar hermanas hermano nieve fuego agua ojo ojos lo en'),
    en:set('the and of an to in on with for my your his her our their this that is are was were be you we not all from by at how what when who'),
    fr:set('le et du des une au aux avec pour dans sur est je nous vous il elle ne pas'),
    it:set('il gli di del della dei che non mio mia'),
    de:set('der die das und ein eine von mit zu im ist nicht ich')
  };
  var TRAD={ca:/(tradu[iï]t (del|de l|per)|traducció(?!n)|il·lustra|pròleg|edició(?!n)|versió(?!n)|dibuixos)/i,
    es:/(traduccion|traducción|traducid[oa]|ilustraci|ilustrad|prólogo|edición|versión|dibujos)/i,
    en:/\b(translated|illustrated by|edited by)\b/i,fr:/\b(traduit|illustré par|illustrations de)\b/i};
  /* fluix: també es mira com acaben les paraules. En català acaben sovint en consonant; en castellà, en -o i -os. */
  function deText(t,fluix){
    t=net(t);
    var tall=t.indexOf(' / '), tit=tall<0?t:t.slice(0,tall), resp=tall<0?'':t.slice(tall), k;
    if(resp)for(k in TRAD)if(TRAD[k].test(resp))return k;
    var low=tit.toLowerCase(), pts={ca:0,es:0,en:0,fr:0,it:0,de:0};
    low.split(/[^a-zà-ÿ·]+/).forEach(function(w){if(w)for(k in PAR)if(PAR[k][w])pts[k]+=1});
    if(/l·l|\bl'|\bd'|\bn'|\bs'|ç|ix\b|ny|[aeiou]ció\b|tat\b/.test(low))pts.ca+=2;
    if(/[ñ¿¡]|ción(?![a-zà-ÿ])|dad\b/.test(low))pts.es+=2;
    if(/[àèòï]/.test(low))pts.ca+=1.5;
    if(fluix)low.split(/[^a-zà-ÿ·]+/).forEach(function(w){if(w.length>3){if(/os?$/.test(w))pts.es+=.6;else if(/([tcgpmf]|[tcgpmfnl]s)$/.test(w))pts.ca+=.6}});
    var ord=Object.keys(pts).sort(function(a,b){return pts[b]-pts[a]});
    return pts[ord[0]]>pts[ord[1]]?ord[0]:'';
  }
  function deSignatura(s){
    var m=String(s||'').match(/^(?:J?N|I|P|T)([EFDIA])(?=\s|$)/);
    return m?{E:'en',F:'fr',D:'de',I:'it',A:'ar'}[m[1]]:'';
  }

  /* ---------- Autor ---------- */
  /* Un llibre pot tenir uns quants autors: [{c:cognom, n:inicial del nom}] */
  function autors(a){
    return net(a).split(/[;\/]| y | i (?=[A-ZÀ-Ý])/).slice(0,4).map(function(x){
      x=pla(x.replace(/\([^)]*\)|\d{3,4}.*$/g,''));
      var p=x.split(','), c, n;
      var w=function(s){return (s||'').replace(/[^a-z]+/g,' ').trim().split(' ').filter(function(z){return z&&!/^(de|del|la|van|von|el|al|i|y|da|di|le)$/.test(z)})};
      if(p.length>1){c=w(p[0]);n=w(p[1])}
      else{n=w(x);c=n.length>1?n.slice(1):n;n=n.length>1?n.slice(0,1):[]}
      return c.length?{c:c,n:n[0]?n[0].charAt(0):'',nom:n[0]||''}:null;
    }).filter(Boolean);
  }
  function so(c){return c.replace(/y/g,'i').replace(/w/g,'v').replace(/(.)\1/g,'$1').replace(/h/g,'').replace(/k/g,'c').replace(/ts/g,'s')}

  /* ---------- Títol ---------- */
  var BUIDES=set('el la els les l d s n lo los las un una uns unes unos unas i y e o u de del dels al als a en amb con per por para pel pels que qui the an and of to in on with for by at le du des et au aux il gli di da es son is are nova edicio nou nueva edicion novela novel traduccio');
  /* Paraules freqüents en títols que no s'assemblen entre llengües. Cada línia: una idea. */
  var IDEES=('dona dones mujer mujeres woman women femme femmes|home homes hombre hombres man men homme|nen nens nena nenes nino ninos nina ninas noi nois noia noies chico chica chicos chicas muchacha muchacho boy boys girl girls child children enfant fille garcon|germa germans germana germanes hermano hermanos hermana hermanas brother brothers sister sisters|fill fills filla filles hijo hijos hija hijas son sons daughter daughters|pare padre father dad|mare madre mother mum mom|avi avia abuelo abuela grandfather grandmother|'+
    'casa house home maison|carrer calle street|ciutat ciudad city ville|mon mundo world monde|terra tierra earth land|cel cielo sky heaven|mar sea mer|illa isla island ile|bosc bosque forest woods|muntanya montana mountain|riu rio river|neu nieve snow neige|foc fuego fire feu|aigua agua water eau|pluja lluvia rain|vent viento wind|sol sun soleil|lluna luna moon lune|estrella estrelles estrellas star stars etoile|llum luz light lumiere|ombra ombres sombra sombras shadow shadows|pedra piedra stone|flor flors flores flower flowers|arbre arbres arbol arboles tree trees|jardi jardin garden|'+
    'nit nits noche noches night nights nuit|dia dies dias day days jour jours|any anys ano anos year years|temps tiempo time|hivern invierno winter|estiu verano summer|tardor otono autumn|primavera spring|dema manana tomorrow|avui hoy today|ahir ayer yesterday|matinada madrugada dawn|hora hores horas hour hours|'+
    'vida vides vidas life lives vie|mort muerte death mort|mort morts muerto muertos dead|amor love amour|cor corazon heart coeur|ull ulls ojo ojos eye eyes|ma mans mano manos hand hands|cos cuerpo cuerpos body bodies|sang sangre blood|cap cabeza head|veu veus voz voces voice voices|os ossos hueso huesos bone bones|cara rostro face|pell piel skin|'+
    'gos gossos perro perros dog dogs|gat gats gato gatos cat cats|ocell ocells pajaro pajaros ave aves bird birds|llop llops lobo lobos wolf|cavall caballo horse|peix peixos pez peces fish|abella abelles abeja abejas bee bees|ovella ovelles oveja ovejas sheep|ratoli raton mouse|conill conejo rabbit|os oso bear|vaca cow|'+
    'llibre llibres libro libros book books livre|llibreria libreria bookshop bookstore|biblioteca library|carta cartes cartas letter letters|paraula paraules palabra palabras word words|historia histories historias story stories|conte contes cuento cuentos tale tales|secret secrets secreto secretos|somni somnis sueno suenos dream dreams|joc jocs juego juegos game games|viatge viaje journey travel voyage|cami camino road path way|porta puerta door|finestra ventana window|clau llave key|taula mesa table|vidre vidrio cristal glass|'+
    'petit petita petits petites pequeno pequena pequenos pequenas little small|gran grans grande grandes big great|bo bona bons bones bueno buena buen buenos buenas good|dolent dolenta malo mala bad|nou nova nuevo nueva new nouveau|vell vella viejo vieja old|ultim ultima ultimo last|primer primera primero first|segon segona segundo segunda second|tercer tercera tercero third|jove joven young|bonic bonica bonito bonita hermoso hermosa bello bella beautiful|blanc blanca blanco white|negre negra negro black|vermell vermella rojo roja red|blau blava azul blue|verd verda verde green|groc groga amarillo amarilla yellow|perdut perduda perdido perdida lost|mig mitja medio media half|'+
    'meu meva meus meves mi mis mio mia my mon ma mes|teu teva tu tus tuyo your|seu seva seus seves su sus his her their|nostre nostra nostres nuestro nuestra nuestros nuestras our|jo yo i me|tu you|nosaltres nosotros we us|tot tota tots totes todo toda todos todas all everything|res nada nothing|ningu nadie nobody|algu alguien someone|mai nunca jamas never|sempre siempre always|sense sin without|mes mas more|menys menos less|molt mucho muy many much|entre between among|sota bajo under|sobre about|quan cuando when|on donde where|com como how|qui quien who|perque por porque why because|despres despues after|abans antes before|cap hacia toward|fins hasta until|aqui here|lluny lejos far|aprop cerca near|'+
    'estimar querer amar love|estimat estimada querido querida dear|viure vivir live living|morir die dying|matar kill killing|dormir sleep|menjar comer eat|escriure escribir write writing|llegir leer read reading|dir decir say tell|fer hacer make do|anar ir go|venir come|tornar volver return|caminar andar walk walking|cantar sing|ballar bailar dance|somriure sonrisa sonreir smile|plorar llorar cry|riure reir laugh|trobar encontrar find|perdre perder lose|buscar cercar search|esperar wait waiting|recordar remember|oblidar olvidar forget|oblit olvido oblivion|parlar hablar talk speak|callar silenci silencio silence|escoltar escuchar listen|mirar look|veure ver see|'+
    'por miedo fear|dolor pain|alegria joy|felicitat felicidad happiness|tristesa tristeza sadness|solitud soledad loneliness solitude|venjanca venganza revenge|perill peligro danger|guerra war guerre|pau paz peace paix|assassi assassina asesino asesina killer murderer|assassinat asesinato murder|crim crims crimen crimenes crime crimes|jutge juez judge|metge medico doctor|mestre mestra maestro maestra teacher maker master|professor profesor|rei rey king roi|reina queen|princesa princess|bruixa bruixes bruja brujas witch witches|fantasma fantasmes fantasmas ghost ghosts|monstre monstruo monster|drac dragon|angel angels angeles|deu dios god dieu|dimoni demonio demon|'+
    'amic amics amiga amigues amigo amigos amigas friend friends ami|vei veins vecino vecinos neighbor neighbour|estranger estranger extranjero stranger|desconegut desconocido|treball trabajo work|diners dinero money|cuina cocina kitchen|pa pan bread|llet leche milk|sucre azucar sugar|sal salt|vi vino wine|poma manzana apple|festa fiesta party|regal regalo gift|nadal navidad christmas|habitacio habitacion room|llit cama bed|cadira silla chair|mirall espejo mirror|foscor oscuridad darkness dark|fosc fosca oscuro oscura|cantonada esquina corner|escola escuela school|institut instituto|tren train|vaixell barco ship|cotxe coche car|avio avion plane|pont puente bridge|torre tower|castell castillo castle|palau palacio palace|temple templo|esglesia iglesia church|mercat mercado market|botiga tienda shop store|granja farm|platja playa beach|llac lago lake|desert desierto|volca volcan volcano|tempesta tormenta tempestad storm|boira niebla fog mist|gel hielo ice|'+
    'dos dues two deux|tres three trois|quatre cuatro four|cinc cinco five|sis seis six|set siete seven|vuit ocho eight|nou nueve nine|deu diez ten|cent cien hundred|mil thousand|un one').split('|');
  var IDEA=Object.create(null);
  IDEES.forEach(function(l,i){l.split(' ').forEach(function(w){(IDEA[w]=IDEA[w]||[]).push(i)})});

  /* Ortografia comuna perquè «maledicció» i «maldición», o «muntanyes» i «montañas», s'assemblin més */
  function arrel(w){
    return w.replace(/cio(ns)?$|cion(es)?$|tion(s)?$/,'cio').replace(/ssio(ns)?$|sion(es)?$/,'sio').replace(/ny/g,'n').replace(/tge(s)?$|je(s)?$/,'je').replace(/(tat|dad|ty)(s|es)?$/,'tat')
      .replace(/ph/g,'f').replace(/qu|k/g,'c').replace(/x|ss|z|ç/g,'s').replace(/ll/g,'l').replace(/y/g,'i').replace(/ue/g,'o').replace(/ie/g,'e').replace(/v/g,'b').replace(/h/g,'').replace(/(.)\1/g,'$1').replace(/(es|os|as|s|a|o|e)$/,'');
  }
  function dist(a,b){
    var p=[],i,j;for(j=0;j<=b.length;j++)p[j]=j;
    for(i=1;i<=a.length;i++){var d=p[0];p[0]=i;for(j=1;j<=b.length;j++){var t=p[j];p[j]=Math.min(p[j]+1,p[j-1]+1,d+(a.charCodeAt(i-1)===b.charCodeAt(j-1)?0:1));d=t}}
    return p[b.length];
  }
  function igual(a,b){
    if(a.w===b.w)return 1;
    if(a.k&&b.k)for(var i=0;i<a.k.length;i++)if(b.k.indexOf(a.k[i])>=0)return 1;
    if(a.r===b.r)return a.r.length>2?1:0;
    var n=Math.max(a.r.length,b.r.length);
    if(Math.min(a.r.length,b.r.length)<4||a.r.charAt(0)!==b.r.charAt(0))return 0;
    var s=1-dist(a.r,b.r)/n;
    return s>=.7?s:0;
  }
  var ROMA=/^(i{1,3}|iv|vi{0,3}|ix|xi{0,3}|xiv|xv)$/;
  function paraules(t){
    var w=pla(t).replace(/[^a-z0-9]+/g,' ').trim().split(' ').filter(Boolean);
    return w.filter(function(x){return !BUIDES[x]&&!/^\d+$/.test(x)}).map(function(x){return {w:x,r:arrel(x),k:IDEA[x]||IDEA[x.replace(/s$/,'')]||IDEA[x.replace(/es$/,'')]}});
  }
  /* Números del títol (volum, any…): si no coincideixen, són volums diferents d'una col·lecció */
  function numeros(t){
    t=pla(t);
    var o=(t.match(/\d+/g)||[]).map(Number), w=t.replace(/[^a-z0-9]+/g,' ').trim().split(' ');
    w.forEach(function(x,i){if(i&&ROMA.test(x)&&(x.length>1||/^[vx]$/.test(x)||(i===w.length-1)||/\bi\s*[.:)]/.test(t)&&x==='i'))
      o.push({i:1,ii:2,iii:3,iv:4,v:5,vi:6,vii:7,viii:8,ix:9,x:10,xi:11,xii:12,xiii:13,xiv:14,xv:15}[x])});
    return o.filter(function(n,i){return n!==1&&o.indexOf(n)===i}).sort().join(',');
  }
  /* Títol sense la menció de responsabilitat; «A = B» vol dir títol en dues llengües */
  function titols(t,vol){
    var x=net(t), p=x.indexOf(' / ');if(p>0)x=x.slice(0,p);
    var r=[];
    x.split(' = ').forEach(function(y){
      var nu=numeros(y+' '+(vol||''));y=y.replace(/\([^)]*\)|\[[^\]]*\]/g,' ');
      var sub=y.split(' : '), c=sub.length>1?sub:y.split(/: |\. /), a=paraules(y), b=paraules(c[0]);
      if(a.length)r.push({p:a,n:nu,ple:true,x:lit(y)});
      if(c.length>1&&b.length&&b.length<a.length)r.push({p:b,n:nu,ple:false,sub:sub.length>1,x:lit(c[0])});
    });
    return r;
  }
  function lit(s){return pla(s).replace(/[^a-z0-9]+/g,' ').trim()}
  function semblen(A,B){
    var us=[],m=0,s=0;
    A.forEach(function(a){var mi=-1,mv=0;B.forEach(function(b,j){if(us[j])return;var v=igual(a,b);if(v>mv){mv=v;mi=j}});if(mi>=0){us[mi]=true;m++;s+=mv}});
    return {m:m,q:2*s/(A.length+B.length)};
  }
  /* Comencen amb les mateixes tres paraules i després canvien: dos llibres d'una col·lecció, no una traducció */
  function colleccio(a,b){
    a=a.split(' ');b=b.split(' ');
    return a.length>3&&b.length>3&&a.slice(0,3).join(' ')===b.slice(0,3).join(' ')&&a.join(' ')!==b.join(' ');
  }
  /* Títol traduït: 2 = paraula per paraula · 1 = probable · 0 = no */
  function traduit(X,Y){
    var millor=0;
    X.forEach(function(x){Y.forEach(function(y){
      if(x.n!==y.n||colleccio(x.x,y.x))return;
      var r=semblen(x.p,y.p), v=0, tots=r.q>.85&&r.m===Math.max(x.p.length,y.p.length);
      if(tots)v=(x.ple&&y.ple)||(x.p.length>2&&((x.ple&&y.sub)||(y.ple&&x.sub)))?2:1;
      else if(r.m>=2&&r.q>=.66)v=1;
      if(v>millor)millor=v;
    })});
    return millor;
  }
  /* Mateix títol lletra per lletra. Només es perdona un subtítol (« : ») que l'altra fila no tingui. */
  function mateix(X,Y){
    return X.some(function(x){return Y.some(function(y){
      return x.x===y.x&&x.n===y.n&&(x.ple||x.sub)&&(y.ple||y.sub)&&(x.ple||y.ple);
    })});
  }

  /* ---------- Tot plegat ---------- */
  /* files: [{t,a,d,v:text de l'ISBN (pot dir el volum),sig:signatura,g:grup,s:pestanya}]. Posa a cada fila:
     b.l = llibre {d:ISBN, f:files, ll:llengua, ob:obra o res}. Una obra és {l:llibres, llengues, segur}. */
  function analitza(files){
    var per={}, L=[];
    files.forEach(function(b){
      b.l=null;
      var k=b.d.length>=10&&/[1-9]/.test(b.d)?b.d:'';
      var l=k&&per[k];
      if(!l){l={d:k,f:[],ll:'',rel:[]};if(k)per[k]=l;L.push(l)}
      l.f.push(b);b.l=l;
    });
    /* Llengua: signatura, «traducció de…» i paraules del títol. Si no n'hi ha prou, la que més publica aquella editorial
       (inici de l'ISBN) o la que domina a la pestanya. */
    var ed={}, pe={};
    L.forEach(function(l){
      l.f.forEach(function(b){l.ll=l.ll||deSignatura(b.sig)});
      l.f.forEach(function(b){l.ll=l.ll||(/ \/ /.test(b.t)?deText(b.t):'')});
      l.f.forEach(function(b){l.ll=l.ll||deText(b.t)});
      if(l.ll&&l.d)[9,8,7].forEach(function(n){var e=ed[l.d.slice(0,n)]||(ed[l.d.slice(0,n)]={n:0});e[l.ll]=(e[l.ll]||0)+1;e.n++});
      if(l.ll)l.f.forEach(function(b){var e=pe[b.s]||(pe[b.s]={n:0});e[l.ll]=(e[l.ll]||0)+1;e.n++});
    });
    L.forEach(function(l){
      if(l.ll)return;
      var guanya=function(e,min,part){if(e&&e.n>=min)for(var k in NOM)if(e[k]/e.n>=part){l.ll=k;return true}return false};
      (l.d&&[9,8,7].some(function(n){return guanya(ed[l.d.slice(0,n)],4,.8)}))||guanya(pe[l.f[0].s],20,.85)||(l.ll=deText(l.f[0].t,true));
    });
    /* Candidats: mateix cognom i mateixa inicial del nom */
    var C={};
    L.forEach(function(l,i){
      l.i=i;l.T=null;l.g='';var vist={};
      l.f.forEach(function(b){
        l.g=l.g||b.g;
        autors(b.a).forEach(function(a){
          a.c.forEach(function(c){var k=so(c)+'|'+a.n;if(!vist[k]&&c.length>2){vist[k]=1;(C[k]=C[k]||[]).push(l)}});
        });
      });
    });
    /* Els títols només es miren quan hi ha algú amb qui comparar-los */
    var tit=function(l){return l.T||(l.T=l.f.reduce(function(r,b){return r.concat(titols(b.t,b.v))},[]))};
    var fet={};
    Object.keys(C).forEach(function(k){
      var x=C[k];
      for(var i=0;i<x.length;i++)for(var j=i+1;j<x.length;j++){
        var a=x[i], b=x[j], id=a.i+'-'+b.i;
        if(fet[id])continue;fet[id]=1;
        if(/^(CD|DVD)$/.test(a.g)||/^(CD|DVD)$/.test(b.g)||(a.g&&b.g&&(a.g==='C')!==(b.g==='C')))continue;
        var altra=a.ll&&b.ll&&a.ll!==b.ll, v=altra?traduit(tit(a),tit(b)):a.g!=='C'&&mateix(tit(a),tit(b))?2:0;
        if(!v)continue;
        a.rel.push({l:b,v:v});b.rel.push({l:a,v:v});
      }
    });
    /* Obres: si A lliga amb B i B amb C, tots tres són la mateixa obra */
    var obres=[];
    L.forEach(function(l){
      if(l.ob||!l.rel.length)return;
      var o={l:[],segur:true}, cua=[l];l.ob=o;
      while(cua.length){var x=cua.shift();o.l.push(x);x.rel.forEach(function(r){if(r.v<2)o.segur=false;if(!r.l.ob){r.l.ob=o;cua.push(r.l)}})}
      o.llengues=o.l.map(function(x){return x.ll}).filter(function(c,i,t){return c&&t.indexOf(c)===i});
      obres.push(o);
    });
    obres.sort(function(a,b){return b.segur-a.segur});
    /* Un llibre que no és al full: hi ha la mateixa obra en una altra llengua o edició?
       q: {t:títol, a:autor, ll:llengua} d'un catàleg, o només {t} amb el que ha escrit la persona, que pot portar l'autor al costat. */
    var compara=function(q){
      var ll=q.ll||deText(q.t)||deText(q.t,true), r=[], segur=true, autor=[];
      var posa=function(l,v){if(v<2)segur=false;(l.ob?l.ob.l:[l]).forEach(function(x){if(r.indexOf(x)<0)r.push(x)});if(l.ob&&!l.ob.segur)segur=false};
      var val=function(l){return !/^(CD|DVD)$/.test(l.g)};
      if(q.a){
        var T=titols(q.t), vist={};
        autors(q.a).forEach(function(a){a.c.forEach(function(c){(C[so(c)+'|'+a.n]||[]).forEach(function(l){
          if(vist[l.i]||!val(l))return;vist[l.i]=1;
          var v=l.g!=='C'&&mateix(T,tit(l))?2:!ll||!l.ll||ll!==l.ll?traduit(T,tit(l)):0;
          if(v)posa(l,v);
          else if(a.nom.length>1&&l.f.some(function(b){return autors(b.a).some(function(z){return z.nom===a.nom&&so(z.c[0])===so(a.c[0])})}))autor.push(l);
        })})});
      }else{
        var w=pla(q.t).replace(/[^a-z0-9]+/g,' ').trim().split(' '), memo={};
        L.forEach(function(l){
          if(!val(l))return;
          var au=' '+pla(l.f[0].a).replace(/[^a-z0-9]+/g,' ')+' ';
          var resta=w.filter(function(x){return x.length<3||BUIDES[x]||au.indexOf(' '+x+' ')<0}), k=resta.join(' ');
          var T=memo[k]||(memo[k]=titols(k)), v=T.length?traduit(T,tit(l)):0;
          /* Sense autor, només si tot el títol encaixa i no és d'una sola paraula */
          if(v&&(resta.length<w.length||(v===2&&T[0].p.length>1)))posa(l,v);
        });
      }
      /* autor: altres llibres seus que hi ha al full, per si el títol traduït no s'assembla gens */
      return {l:r,ll:ll,segur:segur,autor:autor};
    };
    return {compara:compara,repetits:L.filter(function(l){return l.d&&l.f.length>1}),
      llengues:obres.filter(function(o){return o.llengues.length>1}),
      edicions:obres.filter(function(o){return o.llengues.length<2})};
  }
  return {analitza:analitza,nom:function(c){return NOM[c]||''}};
})();
