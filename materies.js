/* Matèria de cada llibre a partir de la signatura («641.8 Wat», «IP 833 Cas»).
   És una llista curta i general, redactada expressament per a aquesta web: no és cap taula oficial de classificació.
   Es queda amb el número més llarg que encaixi. Després de «|», paraules que també serveixen per cercar. */
var MATERIES=(function(){
  var NUM={};
  ('0=Obres generals\n003=Escriptura i signes\n004=Informàtica|ordinadors informatica\n007=Informació i comunicació\n008=Cultura i societat|civilització\n01=Bibliografia\n02=Biblioteques|biblioteconomia\n028=Llibres i lectura\n03=Enciclopèdies|preguntes\n069=Museus\n07=Periodisme|premsa\n087=Sobre llibres infantils\n'+
  '1=Filosofia\n13=Esoterisme i misteri|parapsicologia\n128=Filosofia|antropologia vida mort\n15=Psicologia\n158=Psicologia pràctica|autoajuda creixement personal\n17=Ètica|moral filosofia\n173=Família i criança|pares fills\n176=Sexualitat|ètica\n177=Relacions personals|ètica amor amistat\n'+
  '2=Religió\n22=Bíblia|religió\n23=Cristianisme|religió\n24=Cristianisme|religió\n25=Cristianisme|religió\n26=Església cristiana|religió cristianisme\n27=Història de l\'Església|religió cristianisme\n28=Cristianisme|religió\n29=Religions i mitologia|mites\n292=Mitologia grega i romana|religió mites clàssica\n294=Budisme i religions de l\'Índia|hinduisme religió\n296=Judaisme|religió jueus\n297=Islam|religió musulmans\n'+
  '3=Ciències socials\n30=Sociologia|societat\n30.055.2=Dones i feminisme|gènere sociologia\n308=Societat i països|sociologia\n31=Estadística i població|demografia\n32=Política\n325=Migracions|immigració política\n327=Política internacional\n33=Economia\n331=Treball|laboral economia\n333=Habitatge i propietat|economia\n34=Dret|lleis\n343=Dret penal i crims|criminologia lleis\n35=Administració pública|oposicions\n355=Exèrcit i guerra|militar\n36=Serveis socials|treball social\n368=Assegurances i pensions\n37=Educació|ensenyament escola pedagogia\n38=Comerç i transports\n389=Pesos i mesures\n39=Costums i tradicions|antropologia\n391=Moda i vestits|indumentària\n398=Cultura popular|folklore llegendes rondalles tradicions\n'+
  '4=Llengua|lingüística idiomes\n5=Ciències\n51=Matemàtiques\n52=Astronomia|espai univers\n53=Física\n54=Química\n55=Geologia i clima|terra meteorologia\n56=Fòssils i dinosaures|paleontologia\n57=Natura i biologia|naturalesa\n570=Ecologia i medi ambient|natura\n572=Evolució humana|antropologia origen\n575=Genètica|biologia\n58=Plantes|botànica natura\n59=Animals|zoologia natura\n'+
  '6=Tècnica\n608=Invents\n61=Medicina i salut\n611=Cos humà|anatomia medicina\n612=Cos humà|fisiologia medicina\n613=Vida sana|salut nutrició exercici\n615=Medicaments i teràpies|farmàcia salut\n616=Malalties|medicina salut\n616.89=Salut mental|psiquiatria psicologia medicina\n618=Embaràs i ginecologia|part salut dona\n62=Enginyeria|tecnologia\n620=Energia i materials|enginyeria\n629=Vehicles i espai|cotxes avions naus enginyeria\n63=Agricultura i jardineria|hort animals domèstics\n64=Casa i llar\n641=Cuina|gastronomia receptes cocina menjar\n642=Àpats i parament de taula|cuina gastronomia\n646=Bellesa i cura personal|imatge\n65=Empresa|negocis\n655=Edició i llibreries|llibres impremta\n656=Transports\n657=Comptabilitat|empresa\n659=Publicitat|màrqueting empresa\n66=Indústria i aliments\n663=Vi, cafè i begudes|cervesa vins\n666=Ceràmica i vidre\n67=Indústria i manufactures\n68=Oficis i manualitats\n681=Aparells de precisió\n681.3=Informàtica|ordinadors programació internet\n687=Costura i roba|cosir\n69=Construcció\n'+
  '7=Art\n712=Jardins i parcs|paisatge\n72=Arquitectura|art edificis\n73=Escultura|art\n737=Monedes|numismàtica\n738=Ceràmica|art\n74=Dibuix i disseny|art\n741=Dibuix|art\n741.5=Sobre còmic i humor gràfic|dibuix\n745=Decoració i manualitats|artesania\n746=Labors i teixits|brodat ganxet mitja punt cosir\n75=Pintura|art pintors\n76=Gravat|art\n77=Fotografia|art fotos\n778.5=Cinema|pel·lícules cine\n78=Música\n78.085=Dansa i ball|música\n79=Lleure i espectacles\n791=Ràdio, televisió i espectacles|circ\n792=Teatre i dansa|espectacles\n793=Jocs i diversions|passatemps\n794=Jocs de taula|escacs\n796=Esports|esport muntanya excursions\n797=Esports|natació aigua\n'+
  '8=Literatura|crítica literària\n9=Història\n908=Història local\n91=Geografia i viatges\n912=Mapes i atles|geografia\n92=Biografies|vida memòries\n929=Genealogia i escuts|heràldica banderes').split('\n').forEach(function(l){var p=l.split('=');NUM[p[0]]=p[1].split('|')});

  /* femení/masculí: «poesia catalana», «teatre català» */
  var LIT={'822':'llatina/llatí','823':'llatina/llatí','831':'francesa/francès','832':'occitana/occità','833':'catalana/català','834':'castellana/castellà','835':'portuguesa/portuguès','835C':'gallega/gallec','836':'romanesa/romanès','837':'italiana/italià','841':'anglesa/anglès','842':'alemanya/alemany','843':'escandinava/escandinau','843B':'noruega/noruec','843C':'sueca/suec','843D':'danesa/danès','843E':'islandesa/islandès','844':'neerlandesa/neerlandès','851':'hebrea/hebreu','852':'àrab','862':'persa','871':'russa/rus','872':'polonesa/polonès','873':'txeca i eslovaca/txec i eslovac','881':'grega clàssica/grec clàssic','883':'grega/grec','893':'basca/basc','898A':'hongaresa, finesa i estoniana/hongarès, finès i estonià','898B':'turca/turc','898C':'xinesa/xinès','898D':'japonesa/japonès','898E':'coreana/coreà'};
  var LLENGUA={'42':'llatí','431':'francès','432':'occità','433':'català','434':'castellà','435':'portuguès i gallec','436':'romanès','437':'italià','441':'anglès','442':'alemany','443':'llengües escandinaves','444':'neerlandès','451':'hebreu','452':'àrab','454':'amazic','462':'persa','463':'hindi','463B':'urdú','464':'romaní i llengües de l\'Índia','471':'rus','471B':'ucraïnès i belarús','472':'polonès','481':'grec clàssic','483':'grec','486':'llengües cèltiques','493':'basc','498B':'turc','498C':'xinès','498D':'japonès','498E':'coreà'};
  var IDIOMA={E:'en anglès',F:'en francès',D:'en alemany',I:'en italià',A:'en àrab'};
  /* Prefixos que ja diuen què és: el que ve darrere (títol, autor, codi de música) no és cap matèria. */
  var FIX={C:'Còmic|tebeo novel·la gràfica',GN:'Còmic|tebeo novel·la gràfica',IC:'Còmic infantil|tebeo',DVD:'Pel·lícula|cinema dvd cine',BD:'Pel·lícula|cinema blu-ray cine',IDVD:'Pel·lícula infantil|cinema dvd cine',CD:'Música|cd disc',LF:'Lectura fàcil|novel·la',ILF:'Lectura fàcil infantil|contes'};
  var GEN={N:'Prosa',P:'Poesia',T:'Teatre'}, SYN={N:'novel·la novel·les narrativa',P:'poemes versos',T:'obres dramàtiques'};

  function longest(tab,n){for(var k=n;k;k=k.slice(0,-1))if(tab[k])return tab[k];return null}
  function mk(def,extra){var p=Array.isArray(def)?def:def.split('|');return {t:p[0],w:p.join(' ')+(extra?' '+extra:'')}}

  function deSignatura(s){
    s=String(s==null?'':s).trim();
    var m;
    if((m=s.match(/^(IDVD|DVD|BD|ILF|LF|IC|GN|CD|C)(?=\s|$)/)))return mk(FIX[m[1]]);
    if((m=s.match(/^I(\*{1,3})/)))return mk('Contes '+['fins a 6 anys','de 7 a 10 anys','d\'11 a 13 anys'][m[1].length-1]+'|infantil');
    if((m=s.match(/^JN([EFDIA]?)(?=\s|$)/)))return mk('Novel·la juvenil'+(m[1]?' '+IDIOMA[m[1]]:'')+'|novel·les narrativa novela');
    if((m=s.match(/^(I?)([NPT])\s+(8\d+[A-Z]?)/))||(m=s.match(/^(I?)([PT])(?=\s|$)/))){
      var l=m[3]?longest(LIT,m[3]):null;
      return mk((m[1]&&m[2]==='N'?'Contes i adaptacions':GEN[m[2]])+(l?' '+(l.split('/')[m[2]==='T'?1:0]||l):'')+(m[1]?' infantil':'')+'|literatura '+SYN[m[2]]);
    }
    if((m=s.match(/^N([EFDIA]?)(?=\s|$)/)))return mk('Novel·la'+(m[1]?' '+IDIOMA[m[1]]:'')+'|novel·les narrativa contes novela literatura');
    if((m=s.match(/^I([EFDIA])(?=\s|$)/)))return mk('Contes '+IDIOMA[m[1]]+'|infantil');
    m=s.match(/^(I?)U?\s?(\d[\d.]*[A-Z]?)(?![\d])/);
    if(!m)return null;
    var n=m[2], inf=m[1]?' (infantil)':'', d;
    if(/^91[^)]*\(026\)/.test(s.slice(m[1].length)))d=['Guies de viatge','turisme viatges geografia'];
    else if(n.charAt(0)==='4'&&(d=longest(LLENGUA,n)))d=['Llengua: '+d,'idiomes aprendre lingüística'];
    else if(n.charAt(0)==='8'&&(d=longest(LIT,n)))d=['Literatura '+d.split('/')[0],'crítica literària'];
    else d=longest(NUM,n);
    return d?mk([d[0]+inf].concat(d.slice(1))):null;
  }
  /* Si no hi ha signatura, la matèria tal com surt escrita al full. */
  function deText(t){
    t=String(t==null?'':t).trim();
    if(!t||!/[a-zà-ú]/i.test(t))return null;
    return mk([t],(/narrativa|novel/i.test(t)?'novel·la novel·les novela narrativa ':'')+(/cuina/i.test(t)?'gastronomia receptes ':''));
  }
  /* Cerca: compara arrels perquè «biografia» trobi «Biografies», i no compta paraules com «llibres de» */
  var BUIDES=/^(llibres?|libros?|de|d|del|dels|sobre|i|la|el|les|els|l|a|per)$/;
  function arrel(t){return t.length>3?t.replace(/(es|os|s|a|o)$/,''):t}
  /* «@ai psicologia» → quin número (o quines lletres) té la matèria. També al revés: «@ai 641» → Cuina */
  function pla(t){return t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()}
  var LLISTA=null, COMBI=null;
  function prepara(){
    LLISTA=[];COMBI=[];
    var posa=function(on,n,t,w){on.push({n:n,t:t,l:' '+pla(t)+' ',w:' '+pla(t+' '+(w||''))+' '})};
    Object.keys(NUM).forEach(function(n){if(n!=='004')posa(LLISTA,n,NUM[n][0],NUM[n][1])});
    Object.keys(LLENGUA).forEach(function(n){posa(LLISTA,n,'Llengua: '+LLENGUA[n],'idioma')});
    Object.keys(LIT).forEach(function(n){
      var l=LIT[n].split('/');
      posa(LLISTA,n,'Literatura '+l[0]);
      posa(COMBI,'P '+n,'Poesia '+l[0],'literatura poemes');posa(COMBI,'T '+n,'Teatre '+(l[1]||l[0]),'literatura');
    });
    posa(LLISTA,'91(026)','Guies de viatge','turisme viatges');
    ['P','T','IP','IT','N','NE','NF','JN','I*','I**','I***','C','IC','DVD','IDVD','CD','LF','ILF'].forEach(function(n){var m=deSignatura(n);posa(LLISTA,n,m.t,m.w)});
  }
  function pregunta(q){
    var m;
    if(/\d|\*/.test(q))return (m=deSignatura(q.toUpperCase()))?[{n:q.toUpperCase(),t:m.t}]:[];
    if(!LLISTA)prepara();
    var toks=pla(q).split(' ').filter(function(t){return t&&!BUIDES.test(t)}).map(function(t){return ' '+arrel(t)+(t.length>3?'':' ')});
    if(!toks.length)return [];
    var tots=function(x){return function(e){return toks.every(function(t){return e[x].indexOf(t)>=0})}};
    var punts=function(e){return (tots('l')(e)?0:100)+(e.l.indexOf(toks[0])===0?0:50)+Math.min(e.l.length,49)};
    var r=LLISTA.filter(tots('w'));
    if(!r.length)r=COMBI.filter(tots('w'));
    var vist={};
    return r.sort(function(a,b){return punts(a)-punts(b)}).filter(function(e){return vist[e.t]?false:(vist[e.t]=true)}).slice(0,8);
  }
  /* Tota la llista, agrupada: del 0 al 9 i, al final, les lletres que van davant del número */
  function totes(){
    if(!LLISTA)prepara();
    var g=[0,1,2,3,4,5,6,7,8,9].map(function(d){return {n:String(d),t:NUM[d][0],l:[]}}), ll={n:'A–Z',t:'Lletres del davant',l:[]};
    LLISTA.forEach(function(e){(/^\d/.test(e.n)?g[+e.n.charAt(0)]:ll).l.push({n:e.n,t:e.t})});
    g.forEach(function(x){x.l.sort(function(a,b){return a.n<b.n?-1:1})});
    return g.concat(ll);
  }
  return {
    pregunta:pregunta,totes:totes,
    de:function(sig,text){return deSignatura(sig)||deText(text)},
    /* toks: paraules buscades; h: text del llibre (títol, autor…); mw: paraules de la matèria, amb espais als extrems */
    surt:function(toks,h,mw){
      var perMat=false;
      return toks.every(function(t){
        if(BUIDES.test(t))return true;
        var r=arrel(t);
        if(mw.indexOf(' '+r+(t.length>3?'':' '))>=0){perMat=true;return true}
        return h.indexOf(t)>=0;
      })&&perMat;
    }
  };
})();
