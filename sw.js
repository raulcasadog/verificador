/* Desa els fitxers de la web al dispositiu perquè s'obri sense connexió.
   Només toca fitxers d'aquesta mateixa web: les peticions a Google hi passen de llarg i el full no es desa aquí.
   No cal canviar cap número de versió: cada cop que s'obre la web amb connexió, mira si hi ha fitxers nous,
   els baixa tots junts i els fa servir la vegada següent. Si afegeixes un fitxer a la web, posa'l també a la llista. */
var FITXERS=['./','app.js','arribades.js','config.js','edicions.js','escaner.js','estadistiques.js','inicis.js','lector.js','materies.js','preguntes.js',
  'lletra.woff2','lletra-ext.woff2','privacitat.html','manifest.webmanifest','icona-180.png','icona-192.png','icona-512.png'];
var PREFIX='ai-web-';
var URLS=FITXERS.map(function(f){return new URL(f,self.registration.scope).href});

var SENCERA=new URL('__sencera',self.registration.scope).href;

/* La còpia bona és la més nova que té la marca «sencera», que es posa quan ja hi ha tots els fitxers. */
function actual(){
  return caches.keys().then(function(k){
    k=k.filter(function(n){return n.indexOf(PREFIX)===0}).sort().reverse();
    return Promise.all(k.map(function(n){return caches.open(n).then(function(c){return c.match(SENCERA)})}))
      .then(function(m){return k.filter(function(n,i){return m[i]})[0]});
  });
}
function baixa(){
  return Promise.all(URLS.map(function(u){return fetch(u,{cache:'no-cache'}).then(function(r){if(!r.ok||r.redirected)throw new Error(u);return r})}));
}
function text(r){return r?r.clone().arrayBuffer().then(function(b){return crypto.subtle.digest('SHA-256',b)}).then(function(d){return Array.from(new Uint8Array(d)).join()}):Promise.resolve('')}
function posaAlDia(){
  return Promise.all([baixa(),actual()]).then(function(x){
    var nous=x[0], nom=x[1];
    return (nom?caches.open(nom).then(function(c){return Promise.all(URLS.map(function(u,i){
      return c.match(u).then(function(v){return Promise.all([text(v),text(nous[i])])}).then(function(t){return t[0]===t[1]})}))}):Promise.resolve([false]))
    .then(function(iguals){
      if(iguals.every(Boolean))return;
      var nou=PREFIX+Date.now();
      return caches.open(nou).then(function(c){
        return Promise.all(URLS.map(function(u,i){return c.put(u,nous[i])})).then(function(){return c.put(SENCERA,new Response('1'))});
      }).then(function(){return caches.keys()})
        .then(function(k){return Promise.all(k.filter(function(n){return n!==nou&&n.indexOf(PREFIX)===0}).map(function(n){return caches.delete(n)}))});
    });
  });
}
self.addEventListener('install',function(e){self.skipWaiting();e.waitUntil(posaAlDia())});
self.addEventListener('activate',function(e){e.waitUntil(self.clients.claim())});
self.addEventListener('fetch',function(e){
  var r=e.request, u=r.url.split(/[?#]/)[0];
  if(r.method!=='GET'||URLS.indexOf(u)<0)return;
  e.respondWith(actual().then(function(n){return n?caches.open(n).then(function(c){return c.match(u)}):null})
    .catch(function(){return null}).then(function(c){return c||fetch(r)}));
  /* Uns segons després, quan la pàgina ja és oberta del tot, mira si hi ha fitxers nous */
  if(r.mode==='navigate')e.waitUntil(new Promise(function(f){setTimeout(f,4000)}).then(posaAlDia).catch(function(){}));
});
