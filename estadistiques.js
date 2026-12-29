/* Despesa per matèria: preu × exemplars, agrupat pel número o les lletres de la signatura.
   Tot es calcula al navegador amb les dades que la cerca ja té carregades. */
var DESPESA=(function(){
  var NOMS={N:'Novel·la',JN:'Novel·la juvenil','I*':'Contes infantils',IN:'Coneixements infantils',C:'Còmic',P:'Poesia',T:'Teatre',
    DVD:'Pel·lícules',CD:'Música',LF:'Lectura fàcil',
    0:'Obres generals',1:'Filosofia i psicologia',2:'Religió',3:'Ciències socials',4:'Llengües',5:'Ciències',6:'Tècnica, salut i cuina',7:'Art, música i esports',8:'Estudis literaris',9:'Geografia i història'};
  /* Codi que es mostra davant del nom; «IN» és intern: a la signatura és una I seguida d'un número */
  var CODI={IN:'I + núm.'};
  function deSignatura(s){
    s=String(s==null?'':s).trim();
    var m;
    if(/^(C|IC|GN)(?=\s|$)/.test(s))return 'C';
    if(/^(DVD|IDVD|BD)(?=\s|$)/.test(s))return 'DVD';
    if(/^CD(?=\s|$)/.test(s))return 'CD';
    if(/^I?LF(?=\s|$)/.test(s))return 'LF';
    if(/^JN/.test(s))return 'JN';
    if(/^I(\*|[A-Z]?(\s|$))/.test(s))return 'I*';
    if((m=s.match(/^([NPT])[EFDIA]?(?=\s|$)/)))return m[1];
    if((m=s.match(/^(I?)U?\s?(\d)/)))return m[1]?'IN':m[2];
    return '';
  }
  /* Fulls sense signatura: matèria escrita amb paraules. L'ordre compta («Novel.la Juvenil» abans que «novel·la»). */
  var TEXT=[['JN',/novel.*juvenil/],['IN',/infantil.*coneixement/],['I*',/infantil/],['C',/^comic/],['8',/critica literaria|teoria/],['N',/narrativa|novel/],['P',/^poesia/],['T',/^teatre/],
    ['0',/^obres generals/],['1',/^(filosofia|psicologia)/],['2',/^religio/],['3',/^(ciencies socials|folklore)/],['4',/^(linguistica|llengu)/],['5',/^ciencies (pures|naturals)/],
    ['6',/^(ciencies aplicades|cuina|medicina)/],['7',/^(belles arts|art|espectacles|esports|musica)/],['9',/^(geografia|biografia|historia)/]];
  function pla(t){return t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()}
  /* Codi de grup, «=text» si la matèria escrita no és a la llista, o '' si no se sap */
  function grup(sig,text){
    var g=deSignatura(sig), t=String(text==null?'':text).trim();
    if(g||!t)return g;
    if(!/[a-zà-ú]/i.test(t))return deSignatura(t);
    for(var i=0,p=pla(t);i<TEXT.length;i++)if(TEXT[i][1].test(p))return TEXT[i][0];
    return '='+t;
  }
  /* «21,63 €», «21.63», «1.234,50»: l'últim separador és el dels decimals, tret que surti repetit */
  function numero(s){
    s=String(s==null?'':s).replace(/[^\d.,-]/g,'');
    if(!/\d/.test(s))return NaN;
    var p=Math.max(s.lastIndexOf(','),s.lastIndexOf('.'));
    if(p>=0&&s.split(s.charAt(p)).length>2)p=-1;
    return p<0?+s.replace(/[.,]/g,''):+(s.slice(0,p).replace(/[.,]/g,'')+'.'+s.slice(p+1));
  }
  /* Columnes de preu per unitat i d'exemplars. nh: capçaleres normalitzades */
  function columnes(nh){
    var troba=function(re,no){for(var i=0;i<nh.length;i++)if(re.test(nh[i])&&!(no&&no.test(nh[i])))return i;return -1};
    var preu=/^(preu|pvp|precio)/;
    var p=troba(preu,/total|(sense|sin) ?iva/);
    if(p<0)p=troba(preu,/total/);
    var u=troba(/^unitats/);
    if(u<0)u=troba(/^exemplars ?demanats/);
    if(u<0)u=troba(/^exemplars$/);
    /* Una columna per biblioteca: se sumen */
    var us=u>=0?[u]:nh.map(function(x,i){return /^exemplars/.test(x)&&!/rebuts/.test(x)?i:-1}).filter(function(i){return i>=0});
    return {p:p,u:us};
  }
  /* Exemplars d'una fila. Sense columna o amb tot buit, compta com un. */
  function unitats(vals){
    var v=vals.map(numero).filter(function(n){return !isNaN(n)});
    return v.length?v.reduce(function(a,b){return a+b},0):1;
  }
  function any(pestanya){
    var m=pestanya.match(/(?:^|\D)(20\d\d)(?!\d)/);
    if(m)return m[1];
    m=pestanya.match(/-(\d\d)$/);
    return m?'20'+m[1]:'';
  }
  /* Diners d'un llibre apuntat més d'un cop, sense comptar-hi la primera compra. files: les seves files [{p:preu, u:unitats}].
     Una fila sense preu agafa el d'una altra fila del mateix ISBN. Les de 0 exemplars no costen res.
     Torna null si cap fila no té preu. */
  function repetit(files){
    var te=function(b){return !isNaN(b.p)&&b.p>0}, ref=files.filter(te)[0];
    var c=files.filter(function(b){return b.u>0}).slice(1);
    if(!c.length)return 0;
    if(!ref)return null;
    return c.reduce(function(s,b){return s+(te(b)?b.p:ref.p)*b.u},0);
  }
  /* list: [{g:grup, p:preu, u:unitats, y:any, s:pestanya}] */
  function resum(list,y){
    var r={total:0,ex:0,grups:[],zero:0,sense:0,pestanyes:[]}, per={}, vist={};
    list.forEach(function(b){
      if(y&&b.y!==y)return;
      if(isNaN(b.p)){r.sense++;if(!vist[b.s]){vist[b.s]=1;r.pestanyes.push(b.s)}return}
      if(!b.u){r.zero++;return}
      var g=per[b.g]||(per[b.g]={g:b.g,e:0,n:0});
      g.e+=b.p*b.u;g.n+=b.u;r.total+=b.p*b.u;r.ex+=b.u;
    });
    r.grups=Object.keys(per).map(function(k){return per[k]}).sort(function(a,b){return b.e-a.e});
    return r;
  }
  return {grup:grup,numero:numero,columnes:columnes,unitats:unitats,any:any,repetit:repetit,resum:resum,
    nom:function(g){return g.charAt(0)==='='?g.slice(1):NOMS[g]||'Sense matèria'},
    codi:function(g){return CODI[g]||(NOMS[g]?g:'')}};
})();
