# Ai, saps si he comprat aquest llibre? · versió amb «Entra amb Google»

Fitxers (s'han de pujar **tots**, a la mateixa carpeta):

- `index.html`: la pàgina · `app.js`: el funcionament · `config.js`: **l'únic que has d'omplir**, amb les dades de Google
- `materies.js`: també respon «@ai psicologia» al cercador amb el número de la matèria. Conté la llista curta de matèries (de la columna «Signatura», «Topogràfic» o «CDU»; si no n'hi ha, de la columna «Matèria»). Redactada per a aquesta web: no hi copieu taules oficials
- `inicis.js`: els llibres del joc i de les recomanacions de l'Ai. Per afegir-ne, llegeix les notes de dalt del fitxer.
- `preguntes.js`: preguntes amb frases senceres («què tinc de feminisme per a joves?», «quant he gastat en còmics?», «digue'm totes les classificacions»). També entén «repetit», «duplicat» i «comprat més d'un cop» amb una matèria («novel·les duplicades»), amb el mateix criteri que «Què tinc repetit?»: mateix ISBN en més d'una fila. No és cap IA ni envia res: reconeix la forma de la frase i busca les paraules als títols, als autors i a les matèries. Si la frase coincideix amb un títol del full, mana el títol. S'obre amb «Fes-me una pregunta» o escrivint «@ai».
- `estadistiques.js`: despesa per matèria (preu × exemplars). Fa servir la columna «Preu», «PVP» o «preuExemplar» (amb IVA si n'hi ha dues) i «Unitats» o «exemplars…». Les files amb 0 exemplars no sumen; les pestanyes sense preu s'avisen a sota de la gràfica. S'obre amb el botó sota el cercador, amb el menú o escrivint «@ai despesa». Tocar una matèria en mostra els llibres, amb l'any triat.
- `edicions.js`: llibres repetits (mateix ISBN), edicions en altres llengües i altres edicions. Tot es dedueix del full: autor, títol (amb una llista de paraules equivalents en català, castellà, anglès i una mica de francès) i llengua (signatura, «traducció de…», paraules del títol, editorial). Si un títol canvia molt en traduir-lo, no el lliga; si dubta, diu «probable» o «potser». S'obre amb «Què tinc repetit?», amb el menú o escrivint «@ai repetits». A «Mateix ISBN» suma el que han costat els repetits (sense la primera compra); si una fila no té preu, agafa el d'una altra del mateix ISBN.
- `escaner.js`: el lector de codis de barres · `lector.js`: el segon lector, per a codis desenfocats · `lletra.woff2` i `lletra-ext.woff2`: la lletra
- `sw.js`: desa els fitxers de la web al dispositiu perquè s'obri sense connexió. No hi ha cap número de versió per canviar, però **si afegeixes un fitxer nou a la web, posa'l també a la llista de dalt de tot**. Un canvi publicat es veu la segona vegada que s'obre la web amb connexió (la primera el baixa)
- `arribades.js`: llegeix l'Excel d'una caixa (`.xlsx` o `.csv`, sense cap biblioteca externa), el compara amb el full i interpreta els colors. Vegeu *Arribades*
- `manifest.webmanifest` i `icona-*.png`: el nom i la icona quan es posa a la pantalla d'inici
- `privacitat.html`: privadesa i galetes · `llicencies/`: llicències de l'escàner i de la lletra

No hi ha servidor ni Apps Script: és una web estàtica que parla directament amb Google des del navegador de cada persona.

## Com funciona per a qui la fa servir

1. Obre la web i prem **Entra amb Google**.
2. El primer cop prem **Tria'l del teu Drive** i toca el seu full (o **enganxa'n l'enllaç**: s'obre el selector amb aquell full ja marcat i només cal prémer *Selecciona*).
3. Ja pot cercar o escanejar. Quan torna a entrar, aquí o en un altre dispositiu, la web troba sola el full que ja havia triat (si n'ha triat més d'un, els mostra perquè n'esculli un).

A l'iPhone, l'iPad, Safari i Firefox, el selector s'obre a pantalla completa i després torna a la web, perquè aquests navegadors bloquegen les galetes que necessita el selector incrustat.

Botó **Menú** (a dalt a la dreta): **Canviar de full** (també a la pantalla inicial, al costat del nom del full), **Actualitza les dades**, **Com funciona**, **Tancar sessió**.

Coses que convé saber:

- **Què pot escriure.** Només les arribades (vegeu *Arribades*). «El compro» està desactivat amb `ESCRIURE:false` a `config.js` (vegeu *Tornar a activar «El compro»*).
- **Permís mínim.** La web només demana el permís `drive.file`: dona accés només al full que la persona tria, a cap altre fitxer. La finestra de Google parlarà de veure i també d'editar, perquè aquest permís no existeix en versió de només lectura; la web només fa servir l'edició per a les arribades. Els permisos de Google que són només de lectura donarien accés a tots els fulls de la persona i demanarien una revisió de Google. Per això no hi ha opció d'escriure un enllaç sense passar pel selector: el selector és el que dona el permís sobre aquell full.
- **A la fira, sense cobertura.** Les dades i la mateixa web es guarden al mòbil. En obrir-la, la cerca i l'escàner funcionen a l'instant amb l'última còpia, i la línia de sota el cercador diu de quan són («actualitzat fa 2 h · Actualitza»).
- **Pantalla d'inici.** Al menú, «Posa-la a la pantalla d'inici». A l'iPhone, la icona no comparteix dades amb el Safari: el primer cop s'ha d'entrar i triar el full des de la icona, amb connexió. Des de la icona, l'entrada amb Google es fa a pantalla completa (`entraSencera`), amb la mateixa *URI de redirecció* que el selector.
- **Colors de la resposta.** Taronja: ja el tens. Verd: no el tens, només amb un ISBN sencer i correcte. Si una cerca per paraules no troba res, la resposta és neutra («no el trobo»), perquè podria ser un error en escriure.
- **L'Ai no descansa.** A la pantalla inicial juga sola des dels 6 segons i no para: «Saps quin llibre soc si et dic…», l'inici, 3… 2… 1… i el llibre. Al cap de 69 segons sense tocar res diu `ENYOR` un cop i continua. Amb una cerca a la vista espera aquests 69 segons, i no diu mai res damunt de «Ja el tens» ni de «No el tens». El ritme és a `app.js` (`ARRENCA`, `PAUSA`, `ESTONA`).
- **Tocar l'Ai.** Un toc: es passeja per la pantalla i recomana un llibre i diu si ja és al full (hi han de coincidir el cognom i el títol, en català, castellà o l'original); després torna al seu lloc. Tocs seguits: pessigolles, fuig i s'enfada. Amb una cerca a la vista recomana sense moure's, i en tocar qualsevol altra cosa torna al seu lloc. Els llibres són els d'`inicis.js`.
- **Una hora de permís.** Google dona a les webs sense servidor un permís que dura una hora. Passat aquest temps, la cerca continua funcionant amb la còpia del mòbil; en prémer *Actualitza*, s'obre un moment la finestra de Google i es tanca sola (no torna a demanar la contrasenya).
- **Fulls compartits.** Si un equip fa servir el mateix full, n'hi ha prou de compartir-lo des de Google Drive. Cada persona entra amb el seu compte i el tria a «Compartits amb mi». Ja no cal la paraula clau ni el Gmail de la web.
- **Excel.** El selector només mostra fulls de Google. La guia de la web explica com convertir un `.xlsx`.

## Mode de prova

Mentre `CLIENT_ID` estigui buit, la web funciona en **mode de prova**: entrada i selector simulats i dades d'exemple. També s'hi pot entrar afegint `#demo` a l'adreça.

## Posada en marxa (només tu, un cop, uns 30 minuts)

### 1. Allotja la web

Necessites una adreça `https://` en un domini teu, perquè Google demana verificar el domini de la web i de la política de privadesa.

- Opció recomanada: **GitHub Pages**. Crea un repositori (per exemple `verificador`), puja-hi tots els fitxers i la carpeta `llicencies`, i activa Pages a *Settings → Pages*.
- Si `fitxerpi.cat` és teu, posa-hi un subdomini (per exemple `llibres.fitxerpi.cat`): a *Settings → Pages → Custom domain* i un registre `CNAME` al teu proveïdor de DNS cap a `raulcasadog.github.io`.

Apunta l'adreça final (a partir d'ara, **LA_TEVA_WEB**, per exemple `https://llibres.fitxerpi.cat`).

### 2. Crea el projecte de Google Cloud

1. Entra a <https://console.cloud.google.com> amb el compte que vulguis que en sigui el propietari.
2. Selector de projectes (a dalt) → **Projecte nou** → nom: `Verificador Ai` → **Crea**.
3. **API i serveis → Biblioteca**. Cerca i **activa** aquestes tres: **Google Sheets API**, **Google Drive API** i **Google Picker API**.

### 3. Configura la pantalla de consentiment (Google Auth Platform)

Menú → **Google Auth Platform** (abans es deia «Pantalla de consentiment d'OAuth») → **Comença**:

1. **Informació de l'aplicació:** nom `Ai, saps si he comprat aquest llibre?` i el teu correu d'assistència.
2. **Públic:** **Extern**.
3. **Informació de contacte:** el teu correu. Accepta les condicions i **Crea**.
4. **Marca** (Branding): pàgina d'inici `LA_TEVA_WEB/`, política de privadesa `LA_TEVA_WEB/privacitat.html`, domini autoritzat (per exemple `fitxerpi.cat` o `github.io`). El logotip és opcional; si en poses, Google demanarà verificar la marca.
5. **Accés a les dades → Afegeix o suprimeix àmbits:** marca `openid`, `.../auth/userinfo.email`, `.../auth/userinfo.profile` i `.../auth/drive.file`. Són tots àmbits **no sensibles**: no cal cap auditoria de seguretat.
6. **Públic → Publica l'aplicació** (passa de *Prova* a *En producció*). Si no ho fas, només hi podran entrar els comptes que afegeixis com a usuaris de prova (màxim 100).
7. Opcional però recomanable: **Verificació de la marca**. Cal demostrar que el domini és teu a [Google Search Console](https://search.google.com/search-console) amb el mateix compte. Mentre no estigui verificada, la finestra de Google pot mostrar el domini en lloc del nom de l'app.

### 4. Crea el client OAuth

**Google Auth Platform → Clients → Crea un client**:

- Tipus: **Aplicació web**. Nom: `Web`.
- **Orígens de JavaScript autoritzats:** `LA_TEVA_WEB` (sense barra final). Per provar-ho a l'ordinador, afegeix també `http://localhost:8000` i **treu-lo abans de publicar**.
- **URI de redirecció autoritzats:** `LA_TEVA_WEB/` (**amb** barra final). El necessita el selector a pantalla completa de l'iPhone i Safari.
- **Crea** i copia l'**ID de client** (acaba en `.apps.googleusercontent.com`).

### 5. Crea la clau d'API (per al selector de Drive)

**API i serveis → Credencials → Crea credencials → Clau d'API**. Després, **edita-la**:

- *Restriccions d'aplicació:* **Llocs web** → afegeix `LA_TEVA_WEB/*` i `https://docs.google.com/*` (sense aquesta segona, el selector falla).
- *Restriccions d'API:* només **Google Picker API**.
- Copia la clau.

### 6. Busca el número del projecte

**IAM i administració → Configuració → Número del projecte** (són només xifres).

### 7. Omple la configuració

Obre `config.js`. Hi ha:

```js
var CONFIG={
  CLIENT_ID:'',   // ID de client OAuth
  API_KEY:'',     // Clau d'API
  APP_ID:'',      // Número del projecte
  ARRIBADES:true, // La web pot marcar les arribades al full
  ESCRIURE:false  // «El compro», desactivat
};
```

Enganxa-hi els tres primers valors, deixa `ARRIBADES` i `ESCRIURE` com estan, desa i torna a pujar `config.js`. Omple també els camps en groc de `privacitat.html` (data, responsable i correu de contacte).

### 8. Prova-ho

Obre `LA_TEVA_WEB` al mòbil, entra amb Google, tria el full, cerca un ISBN que tinguis i un que no, i prova l'escàner.

## Arribades

Un llibre consta com a arribat quan **la cel·la del seu ISBN està pintada**. El color diu el lot, segons la pestanya `Llegenda` (columna A: nom del lot, amb la cel·la pintada del seu color). La web fa servir aquest mateix sistema, de manera que es pot pintar tant des del full com des de la web.

- Si tota la fila està pintada, només compta quan el color és a la `Llegenda`. Un ISBN pintat d'un color que no hi és surt com a arribat, «en un lot que no és a la Llegenda».
- Si dos lots tenen el mateix color, es descarta el que no pot ser per l'any de la pestanya; si encara hi ha dubte, es mostren tots dos.
- Un color sense nom a la `Llegenda` és del nom de sota, si aquell no en té.
- Si al full no hi ha cap arribada marcada, els resultats no en diuen res.

**Ha arribat una caixa** (menú i pantalla inicial): es tria l'Excel i la web busca cada llibre per l'ISBN i, si no el troba, pel títol i l'autor. El que no quadra del tot surt a «Per revisar». Les línies amb 0 exemplars no compten. En confirmar, torna a llegir el full, en fa una còpia al Drive i pinta els ISBN. Es pot desfer l'última caixa, i cada llibre té un botó «Esmena».

**Què pot canviar al full:** la funció `permesa()` d'`app.js` bloqueja qualsevol petició que no sigui pintar una cel·la, afegir un nom a la `Llegenda` o copiar el full. Amb `ARRIBADES:false` a `config.js`, la web no hi escriu res.

## Tornar a activar «El compro»

A `config.js`, canvia `ESCRIURE:false` per `ESCRIURE:true`. Aleshores la web:

- mostra el botó **El compro**, que afegeix una fila a la pestanya `COMPRES WEB` (la crea si no hi és);
- desa una marca invisible al fitxer per recordar el full en altres dispositius.

Abans de fer-ho, **canvia també `privacitat.html`**, que ara diu que la web només hi apunta arribades.

## Seguretat

- **Verificació en dos passos** al compte de GitHub i al de Google. Qui entrés al teu GitHub podria canviar la web per a tothom.
- **Adreça pròpia** (per exemple `llibres.fitxerpi.cat`), perquè la web no comparteixi espai amb altres webs teves a `raulcasadog.github.io`. [Verifica el domini a GitHub](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/verifying-your-custom-domain-for-github-pages) i marca *Enforce HTTPS*. Si un dia tanques la web, esborra també el registre `CNAME`.
- **Llista de llocs permesos:** a dalt d'`index.html` hi ha els únics llocs amb què la web pot connectar. Si un dia hi afegeixes un servei nou, s'hi ha d'afegir; si no, el navegador el bloquejarà.
- `CLIENT_ID`, `API_KEY` i `APP_ID` són visibles per a tothom i és normal. El que protegeix la clau són les restriccions del pas 5. No posis mai a GitHub cap «secret de client».

## Si alguna cosa falla

- **El selector o la finestra de Google surten en blanc:** pot ser que la llista de llocs permesos bloquegi alguna adreça de Google. A l'ordinador, prem F12 → *Consola* i copia el missatge que digui «Content Security Policy».
- **«Error 400: redirect_uri_mismatch» o «origin_mismatch»:** l'adreça de la web no és exactament a *Orígens de JavaScript autoritzats* (compte amb `www.` i la barra final).
- **A l'iPhone surt «redirect_uri_mismatch» en triar el full:** falta `LA_TEVA_WEB/`, amb la barra final, a *URI de redirecció autoritzats* del client OAuth.
- **El selector diu que la clau no és vàlida:** a la clau d'API hi falta `https://docs.google.com/*`, o la Google Picker API no està activada.
- **Tria el full però diu «No puc obrir»:** el número de projecte (`APP_ID`) no és del mateix projecte que el client OAuth.
- **«Aquesta aplicació no està verificada»:** l'app encara està en mode *Prova*. Publica-la (pas 3.6).
- **La finestra de Google no s'obre:** el navegador bloqueja finestres emergents. A Safari del mòbil, *Configuració → Safari → Bloqueja finestres* ha d'estar desactivat per a la web, o simplement torna a prémer el botó.

## Respecte a la versió anterior (Apps Script)

- Ja no cal el Gmail de la web ni compartir el full amb ningú. La versió antiga (`verificador-public/`) pot continuar funcionant mentre la gent es passa a la nova.
- La pestanya `CLAU WEB` ja no s'utilitza: ara qui pot escriure al full ho decideix Google Drive.
- Les columnes es reconeixen igual que abans (Títol, Autor, ISBN, Unitats/exemplars, Qui, Any, Editorial) i les pestanyes SAB / DIBA / Web / Altres també.
