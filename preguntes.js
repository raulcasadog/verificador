/* Preguntes amb frases senceres: «què tinc de feminisme per a joves?», «digue'm totes les classificacions».
   No hi ha cap IA ni s'envia res enlloc: reconeix la forma de la pregunta, en treu les paraules que importen
   i les busca als títols, als autors i a les matèries. Si la frase no sembla una pregunta, torna null i la cerca fa la de sempre. */
var PREGUNTES=(function(){
  function pla(s){return String(s==null?'':s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()}
  var set=function(s){var r={};s.split(' ').forEach(function(x){r[x]=1});return r};
  var TINC='(?:tinc|tens|tenim|teniu|tenen|hi ha|hi ha hagut|he comprat|has comprat|hem comprat|tengo|tienes|tenemos|hay|he comprado|hemos comprado)';
  var LLIBRE=/ (llibres?|libros?|novel|novelas?|contes?|cuentos?|comics?|titols?|obres|poesia|poemes|biografies|licules|peliculas)(?= )/;
  /* Paraules que no diuen de què ha d'anar el llibre */
  var BUIDES=set('que qui quin quins quina quines quant quants quanta quantes cual cuales cuanto cuantos cuantas llibre llibres libro libros titol titols titulos obres tinc tens tenim teniu tenen hi ha hagut he has hem hemos comprat comprats comprada comprades comprado comprados tengo tienes tenemos hay '+
    'tot tots tota totes todo todos todas algun alguns alguna algunes alguno algunos algunas cap res algo coses cosa el la els les lo los las l en na n d de del dels al als a per pel pels para por sobre amb con i y o m me ns nos un una uns unes ai '+
    'digue digues diga di dime mostra mostrar muestra muestrame ensenya ensename busca troba dona llista fes vull voldria busco cerca necessito quiero veure saber '+
    'relacionat relacionats relacionada relacionades tracti tracten tracta parli parlin parla parlen vagi vagin va van es son sigui siguin estan esta ja meu meus meva meves full '+
    'gastat gasto gastem gastado diners dinero euros costat costen costa total repetits estat estats estada estades han surt surten surti surtin apuntat apuntats apuntada apuntades');
  var CLASSE=/^(classificacio|classificacions|cdu|materies|materia|materias|categories|categoria|categorias|temes|tema|temas|signatura|signatures|clasificacion|clasificaciones)$/;
  var LLENGUES={angles:'en',ingles:'en',castella:'es',castellano:'es',espanyol:'es',espanol:'es',catala:'ca',catalan:'ca',frances:'fr',alemany:'de',aleman:'de',italia:'it',italiano:'it',arab:'ar',arabe:'ar',gallec:'gl',gallego:'gl',basc:'eu',euskera:'eu',portugues:'pt'};
  /* Paraules emparentades: amb una n'hi ha prou per buscar-les totes. Són començaments de paraula; amb un espai al final, la paraula sencera. */
  var GRUPS=['feminis|masclis|machis|patriarca|sexis|igualtat de genere|igualdad de genero|violencia de genere|violencia de genero',
    'lgtb|lgbt|homosexual|lesbian|transsexual|transexual|transgen|queer',
    'racis|antiracis|xenofob',
    'ecologi|medi ambient|medio ambiente|canvi climatic|cambio climatico|sostenib',
    'dinosaur','emocion|sentiment|sentimient',
    'cuina |cuines |cuinar|cocina|recept|recet|gastronom',
    'embaras|embaraz|maternitat|maternidad','esport|deport','viatg|viaj',
    'informatic|ordinador|ordenador','intel ligencia artificial|inteligencia artificial',
    'jardin|horticult','pel licul|licul|pelicul|cinema |cine ',
    'immigra|inmigra|migracio|migrant|refugia','assetjament|acoso|bullying','bruix|bruj','fantasm','drac |dracs |dragon',
    'guerra |guerres |guerras ','musica |musical|musiq','escacs |ajedrez','muntany|montan','nadal |nadalen|navid'].map(function(g){return g.split('|')});

  function arrel(t){return t.length>3?t.replace(/(es|os|as|s|a|o)$/,''):t}
  /* Torna una funció que diu si un text (amb espais als extrems) té la paraula. Les arrels curtes han de sortir senceres: «art» no és «Marta». */
  var memo={};
  function busca1(t){
    if(memo[t])return memo[t];
    var s=arrel(t), l=s.length>4?[s]:['','a','e','o','s','es','os','as'].map(function(x){return s+x+' '}).concat(t+' ');
    if(t==='ia')l.push('intel ligencia artificial','inteligencia artificial');
    GRUPS.forEach(function(g){if(g.some(function(x){return (t+' ').indexOf(x)===0||(x.charAt(x.length-1)!==' '&&x.indexOf(t)===0&&t.length>4)}))l=l.concat(g)});
    return memo[t]=function(txt){return l.some(function(x){return txt.indexOf(' '+x)>=0})};
  }

  /* Totes les maneres de dir «repetit» queden en una de sola */
  function repetits(n){
    return (' '+n+' ')
      .replace(/ (mes d un (?:sol )?cop|mes d una (?:sola )?vegada|mas de una vez) /g,' repetits ')
      .replace(/ (comprat|comprats|comprada|comprades|comprado|comprados|compradas|surt|surten|apuntats?|apuntad[ae]s?|tinc|tenim) (?:dos cops|dues vegades|dos veces|diversos cops|diverses vegades|varios cops|varies vegades|varias veces) /g,' $1 repetits ')
      .replace(/ (?:repes?|repetit|repetida|repetides|repetid[oa]s?|duplicat|duplicats|duplicada|duplicades|duplicad[oa]s?)(?= )/g,' repetits')
      .replace(/ repetits(?: (?:i|o|y) repetits)+(?= )/g,' repetits').trim();
  }
  /* forca: la frase ja se sap que és per a l'Ai (comença amb «@ai») */
  function llegeix(raw,forca){
    raw=String(raw||'').trim();
    var n=pla(raw).replace(/^(hola )?(ai )?/,'').replace(/ ?(si us plau|sisplau|siusplau|por favor|gracies)( |$)/g,' ').replace(/ (al meu full|al full|a la biblioteca)(?= |$)/g,'').trim();
    if(!n)return null;
    n=repetits(n);
    var s=' '+n+' ', q=/\?\s*$/.test(raw), m;
    /* «què vol dir el 641.5?» */
    if((m=raw.match(/^[¿\s]*(?:què|que|qué|de què|de que)\s+(?:vol dir|és|es|significa|va|correspon a)\s+(?:el\s+|la\s+|al\s+)?(\d[\d.]*[A-Z]?)\s*\??$/i)))return {tipus:'numero',q:m[1].replace(/\.$/,'')};
    var gast=/ (gastat|gastem|gasto|gastado|costat|diners|dinero) /.test(s)&&/^(quants?|cuantos?|en que|que|digue|diga|dime)( |$)/.test(n);
    var que=new RegExp('^(?:i )?que '+TINC+'(?: comprat)?(?= (?:de|d|del|dels|sobre|per|para|pels|en|amb|relacionats?|repetits)(?: |$)|$)').test(n);
    var quins=new RegExp('^(?:i )?(?:de )?(?:quins?|quines?|quants?|quantes|cuantos?|cuantas?|cuales)(?: \\w+){0,6}? '+TINC+' ').test(s.trim()+' ');
    var mana=/^(digue|digues|diga|di|dime|mostra|muestra|muestrame|ensenya|ensename|busca|troba|dona|llista|fes|vull|voldria|busco|cerca|necessito|quiero)( |$)/.test(n)&&/ (de|d|del|dels|sobre|tot|tots|totes|todos|todas|llibres?|libros?|novel|contes|comics|classificacions|materies|cdu) /.test(s);
    var tens=new RegExp('^(?:ja |ya )?'+TINC+' ').test(n)&&(q||/ (algun|alguna|algo|alguns|algunes|cap|res|llibres|libros) /.test(s));
    var classe=n.split(' ').filter(function(t){return CLASSE.test(t)}).length>0;
    var quina=/^(quina?|que|cual|digue|digues|diga|dime|a quina?|en quina?)( |$)/.test(n)&&/ (numero|classificacio|classificacions|cdu|signatura|codi|clasificacion|codigo) /.test(s);
    var fort=que||gast||((quins||mana||tens)&&LLIBRE.test(s));
    /* «contes de dinosaures per a nens de 5 anys», «novel·les duplicades»: sense verb, només val si després hi surt una edat, una llengua o que siguin repetits */
    var solta=!(fort||quins||mana||tens||quina||forca)&&(/^(llibres|libros|novel les|novelas|contes|cuentos|comics|poesia|poemes|biografies) (de|d|sobre|per|para|en|infantils|juvenils) /.test(s.trim()+' ')||
      (/ repetits /.test(s)&&(q||n==='repetits'||/^(llibres|libros|novel la|novel les|novelas|contes?|cuentos|comics?|poesia|poemes|biografies|pel licules|peliculas) /.test(n))));
    var es=solta||fort||quins||mana||tens||quina||forca;

    /* Paraula sense accents → tal com l'ha escrita, per ensenyar què s'ha entès */
    var orig={};(raw.match(/[^\s,;:!?¿¡()«»"]+/g)||[]).forEach(function(w){w=w.replace(/^[^\s'’]{1,2}['’]/,'').replace(/[.'’]+$/,'');pla(w).split(' ').forEach(function(t){if(!orig[t])orig[t]=w})});

    if(quina||classe){
      var tema=n.split(' ').filter(function(t){return !BUIDES[t]&&!CLASSE.test(t)&&!/^(te|tiene|porta|numero|codi|codigo|quins|existeixen|coneixes|saps|principals)$/.test(t)});
      if(!tema.length&&classe&&(es||/ (cdu|classificacions|materies) /.test(s)))return {tipus:'classificacions'};
      if(tema.length&&quina)return {tipus:'numero',q:tema.map(function(t){return orig[t]||t}).filter(function(w,i,a){return a.indexOf(w)===i}).join(' ')};
    }
    if(!es)return null;
    if(/ (que no|no siguin|no sigui|no tinc|no tenim|no hi ha|excepte|tret de|menys|excepto|salvo) /.test(s))return fort||forca?{tipus:'negacio'}:null;

    var p={tipus:'llibres',fort:!!(fort||forca),gast:gast,filtres:[]};
    var treu=function(re,f){s=s.replace(re,function(){f.apply(null,arguments);return ' '})};
    var edat=function(a,b,nom){if(!p.edat){p.edat=[a,b];p.filtres.push(nom)}};
    treu(/ (?:(?:per a|per|para|de|d) )?(?:(?:nens|nenes|infants|ninos|joves) )?(?:de |d |a partir de )?(\d{1,2})(?: (?:a|o|i) (\d{1,2}))? (?:anys|anos) /g,function(x,a,b){
      a=+a;b=+(b||a);if(a>17){p.raro=1;return}
      edat(a,b,'de '+(a===b?a:a+' a '+b)+' anys');
    });
    if(p.raro)s=' '+n+' ';
    treu(/ (?:(?:per a|per|pels|para|de)(?: els| les| als| los)? (?:joves|jovent|adolescents|jovenes|adolescentes)|juvenils?|juveniles) /g,function(){edat(14,17,'juvenil')});
    treu(/ (?:(?:per a|per|pels|para|de)(?: els| les| als| los)? (?:infants|nens i nenes|nens|nenes|criatures|canalla|mainada|petits|xiquets|ninos)|infantils?|infantiles) /g,function(){edat(0,13,'infantil')});
    treu(/ en (?:llengua )?([a-z]+)(?= )/g,function(x,l){if(LLENGUES[l]){p.ll=LLENGUES[l];p.filtres.push('en '+(orig[l]||l))}else p.resta=x});
    if(p.resta)s+=p.resta+' ';
    treu(/ repetits(?= )/g,function(){if(!p.rep)p.filtres.push('comprats més d\'un cop');p.rep=true});
    var pub=/ (publicats?|publicades|editats?|editades|publicados) /.test(s);
    if(pub)s=s.replace(/ (publicats?|publicades|editats?|editades|publicados) /g,' ');
    treu(/ (20\d\d)(?= )/g,function(x,a){p.any=a;p.pub=pub;p.filtres.push((pub?'publicats':'comprats')+' el '+a)});
    /* «cuina o jardineria»: qualsevol de les dues; «dones i ciència»: totes dues */
    p.grups=s.split(/ o /).map(function(g){return g.split(' ').filter(function(t){return t&&!BUIDES[t]})}).filter(function(g){return g.length});
    p.tema=p.grups.map(function(g){return g.map(function(t){return orig[t]||t}).filter(function(w,i,a){return a.indexOf(w)===i}).join(' ')}).join(' o ');
    delete p.resta;delete p.raro;
    if(solta&&!p.edat&&!p.ll&&!p.rep)return null;
    if(!p.grups.length&&!p.filtres.length&&!gast)return p.fort?{tipus:'exemples'}:null;
    return p;
  }

  function perEdat(b,e){
    var m=b.mw||'';
    if(e[0]>=14)return / juvenil/.test(m);
    if(e[1]>=14&&/ juvenil/.test(m))return true;
    if(!/ infantil/.test(m))return false;
    var f=m.match(/ fins a (\d+) anys/), r=m.match(/ de? (\d+) a (\d+) anys/);
    if(f)return e[0]<=+f[1];
    return r?e[0]<=+r[2]&&e[1]>=+r[1]:true;
  }
  function passa(b,p){
    if(p.edat&&!perEdat(b,p.edat))return false;
    if(p.ll&&!(b.l&&b.l.ll===p.ll))return false;
    if(p.rep&&!(b.l&&b.l.d&&b.l.f.length>1))return false;
    if(p.any&&(p.pub?b.y:b.yc)!==p.any)return false;
    return true;
  }
  /* «Ciències aplicades. Cuina»: calaix ample, no se sap si el llibre és d'una cosa o de l'altra */
  function ampla(b){return !b.sg&&!!b.m&&/\.\s*[A-ZÀ-Ú]/.test(b.m.t)&&!/^narrativa/i.test(b.m.t)}
  /* 0 si no hi surt; menys d'1 si només hi surt per una matèria àmplia; més punts si coincideix la matèria, i encara més si ve de la signatura */
  function punts(b,g){
    var h=' '+b.h+' ', m=b.mw||'', r=1, dubte=false;
    var grafica=g.some(function(t){return /^grafic/.test(t)});
    for(var i=0;i<g.length;i++){
      var t=g[i], f=busca1(t), a=f(m);
      /* Les novel·les porten «contes» entre les paraules de cerca, i els còmics, «novel·la gràfica» */
      if(a&&/^cont(es?|os)$/.test(t)&&b.g==='N')a=false;
      if(a&&/^novel/.test(t)&&b.g==='C'&&!grafica)a=false;
      if(!a&&/^cienci/.test(t)&&/^I?U?\s?5/.test(b.sig||''))a=true;
      if(!a&&/^\d{2,3}$/.test(t)&&(b.sig||'').replace(/^I?U?\s?/,'').indexOf(t)===0)a=true;
      if(a){r+=b.sg?2:1;if(ampla(b)&&!f(h))dubte=true}
      else if(!f(h))return 0;
    }
    return dubte?.5:r;
  }
  /* Torna {files: totes les files segures, l: un cop cada llibre, potser: els de matèria àmplia, sense: true si s'han hagut de treure els filtres} */
  function busca(p,books){
    var tria=function(filtra){
      var r=[];
      books.forEach(function(b,i){
        if(filtra&&!passa(b,p))return;
        var v=p.grups.length?Math.max.apply(null,p.grups.map(function(g){return punts(b,g)})):1;
        if(v)r.push({b:b,v:v,i:i});
      });
      r.sort(function(a,b){return b.v-a.v||a.i-b.i});
      return r;
    };
    var f=tria(true), sense=false;
    if(!f.length&&p.fort&&p.grups.length&&p.filtres.length){f=tria(false);sense=f.length>0}
    var vist={}, un=function(l){return l.filter(function(b){if(b.d.length<10)return true;if(vist[b.d])return false;return vist[b.d]=true})};
    var segurs=f.filter(function(x){return x.v>=1}).map(function(x){return x.b}), potser=f.filter(function(x){return x.v<1}).map(function(x){return x.b});
    return {files:segurs,sense:sense,l:un(segurs),potser:un(potser)};
  }
  return {llegeix:llegeix,busca:busca};
})();
