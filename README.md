# Tiny Racers · Curses ben dolces

Joc de karts en Canvas 2D amb vista des de dalt, quatre pilots originals, quatre cotxes i cinc ambients. Tota la interfície és en català. Es pot jugar en solitari contra tres pilots automàtics o en una sala de dues a quatre persones, sense comptes ni contrasenyes.

Aquesta versió substitueix el canvi de circuit per volta: **es tria un únic traçat i s'hi fan tres voltes**. La variant queda fixada fins que s'acaba la cursa.

## Arrencada

Cal Node.js 22 o superior i un navegador d'escriptori amb Canvas 2D. No es necessita WebGL.

```powershell
npm.cmd ci
npm.cmd start
```

Obre <http://localhost:3000>. Deixa la terminal oberta i atura el servidor amb Ctrl+C. En una terminal que admeti les ordres directament també pots fer servir `npm ci` i `npm start`. La dependència `ws` es manté fixada a `package-lock.json`. No cal compilació, CDN ni un compte extern.

Per canviar de port en PowerShell:

```powershell
$env:PORT = "3001"
npm.cmd start
```

El mode solitari també es pot obrir des d'`index.html`; les sales requereixen el servidor Node.

## Una partida en solitari

1. Prem **Juga en solitari**.
2. Tria entre **Nora de Nata**, **Roc de Cacau**, **Ona de Gelea** i **Pol de Menta**.
3. Tria, independentment, **Galeta de Xocolata**, **Gominola**, **Cupcake** o **Bastó de Caramel**. Els dibuixos 2D tenen formes i decoracions diferents, amb el personatge visible des de dalt.
4. Escull **Vall de les Galetes**, **Fàbrica de Xocolata**, **Jardí de Llaminadures**, **Port de Caramel** o **Bosc de Cotó de Sucre**. La vista prèvia mostra el traçat real. **Genera una altra variant** canvia la geometria i els obstacles.
5. Prem **Comença la cursa**. La sortida és **3, 2, 1, SOM-HI!**. Les tecles premudes abans de la sortida no queden accelerant el kart.
6. Completa tres voltes seguint els punts interns i travessant la meta en sentit correcte. El primer a acabar guanya.

Els botons **Enrere** conserven les seleccions. Des dels resultats, **Torna a jugar** permet tornar a triar; **Menú principal** torna a l'inici.

## Ajust de velocitat en solitari

La classificació per voltes i controls validats regula la màxima durant la cursa. Si el jugador va primer, els tres bots tenen un **25 % addicional**: 326,25 unitats/s sobre la base de 261. Quan el jugador deixa de ser primer, tornen progressivament a 261. El jugador té aquesta màxima objectiu:

| Posició | Bonus | Màxima, unitats/s |
| --- | --- | ---: |
| 1a | Cap | 261 |
| 2a | +5 % | 274,05 |
| 3a | +10 % | 287,10 |
| 4a | +15 % | 300,15 |

Cada canvi s'interpola durant un segon, incloent la reducció de velocitat si el límit baixa. Els percentatges sempre es calculen sobre 261; no s'acumulen. El bonus de cada pilot es congela en arribar i tots comencen de zero en una nova cursa. La xocolata i l'exterior mantenen els seus límits; els bots continuen frenant abans dels revolts i esquivant els obstacles. El multijugador conserva la base de 261 i no activa aquesta ajuda.

## Correcció de l'arribada i retorn a 2D

En la versió anterior dels mapes es va reproduir el problema conduint el jugador amb esdeveniments de teclat en Chrome: tres voltes físiques deixaven només una volta registrada i el control 29 pendent. La traça de la Vall de les Galetes d'aquella versió mostrava que, als 10,35 segons, el mateix moviment travessava els controls 28 i 29, però el validador només en registrava un. Aquesta correcció es conserva amb els cinc traçats nous.

Ara els punts interns s'ordenen segons el progrés projectat sobre la carretera real. Un moviment vàlid pot completar diversos punts interns d'un revolt. Es rebutgen salts de posició i moviments fora de la carretera. La meta continua exigint travessar-la en sentit correcte després de tots els controls; una volta incompleta no pot aprofitar controls de la volta següent. El mateix mòdul s'utilitza per al jugador, els bots i el servidor.

La primera travessa des de la parrilla no compta. Es mostra **Volta 1/3**, després **Volta 2/3**, **Volta 3/3** i, en completar la tercera, **Has acabat!** amb posició i temps. El cotxe deixa de conduir, la posició i el temps es registren una sola vegada i es mostra l'estat dels altres corredors mentre acaben. Els límits d'espera només tanquen la classificació: mai marquen automàticament el jugador com a finalitzat.

El dibuix de cursa i les previsualitzacions són Canvas 2D. La càmera segueix suaument el jugador i s'avança cap al recorregut; el minimapa continua fix i mostra el circuit complet. S'han retirat el renderer WebGL, els shaders i la càmera 3D; no hi havia dependències 3D externes al paquet.

## Controls i indicadors

| Acció | Tecla | Alternativa |
| --- | --- | --- |
| Accelerar | W | ↑ |
| Frenar i retrocedir | S | ↓ |
| Girar a l'esquerra | A | ← |
| Girar a la dreta | D | → |

Fes clic a la pista per recuperar el focus. En solitari, perdre el focus pausa la simulació; en grup el servidor continua i el teu kart deixa de rebre acceleració. Les tecles es netegen quan canvies de finestra, pestanya o pantalla.

## Moviment fluid

La física conserva el pas fix de 25 ms i les velocitats actuals. El dibuix amb `requestAnimationFrame` interpola les posicions entre dos estats i els angles pel camí curt, també en passar de 359° a 0°. Els pedals tenen un filtre de 18 ms i la direcció de 35 ms; deixar el gas continua aplicant fregament. Perdre el focus neteja les ordres i el temps sobrant, i tornar a la pestanya no intenta recuperar tot el temps absent.

La càmera utilitza coordenades decimals i una anticipació filtrada segons la direcció del kart. Paisatge i base del minimapa es desen per circuit; el HUD només modifica els textos que canvien. Un empat de progrés validat conserva l'ordre anterior, evitant canvis artificials del bonus per número de kart.

En multijugador, els rivals es dibuixen entre snapshots amb un marge de 75 ms. El kart local utilitza un marge menor de 25 ms, una correcció visual breu i, com a màxim, 25 ms d'extrapolació visual. Un rellotge de reproducció gradual absorbeix irregularitats d'arribada dels paquets. Les ordres de teclat s'envien immediatament i el servidor continua calculant el moviment i validant controls i meta.

Les col·lisions aturen el kart al primer contacte segur, sense deixar un buit que després es recorri a petits salts. Mantenir l'accelerador contra un obstacle no teletransporta el jugador; es pot girar i retrocedir. La recuperació automàtica al darrer punt segur queda reservada als bots bloquejats.

La pantalla mostra **Posició**, **Volta** i **Temps**. El minimapa fix és a baix a la dreta, representa el circuit real, marca la meta i dibuixa els quatre corredors amb número i color estable. El jugador local té vora blanca i fletxa. La llegenda inclou el personatge i el pilot; els noms complets es poden consultar sobre cada entrada. El mapa s'oculta fora de la cursa.

No hi ha controls tàctils. Els menús tenen botons natius, selectors etiquetats, focus visible i avisos de text. Els pilots s'identifiquen per número, nom i personatge, a més del color.

## Sales en grup i xarxa local

1. Connecta els ordinadors a la mateixa xarxa. Només un ordinador ha d'executar el servidor Node.
2. En aquest ordinador, executa `ipconfig` i busca l'adreça IPv4 del Wi-Fi o Ethernet actiu.
3. Als altres ordinadors obre `http://IP_DEL_SERVIDOR:3000`. Per exemple, si la IPv4 és `192.168.1.50`, obre `http://192.168.1.50:3000`. Als altres equips, `localhost` apuntaria al mateix equip, no al servidor.
4. Entra a **Juga en grup**. Una persona prem **Crea una sala**; les altres escriuen el codi i premen **Uneix-te a una sala**.
5. Cadascú tria personatge i cotxe i prem **Estic a punt**. Canviar una selecció cancel·la la confirmació d'aquell participant.
6. L'amfitrió tria l'ambient i la variant. Tothom veu la mateixa vista prèvia. Canviar el mapa cancel·la totes les confirmacions.
7. L'amfitrió pot prémer **Inicia la cursa** quan hi ha almenys dues persones i totes estan a punt. La cinquena persona rep un error clar de sala plena.

El servidor escolta a `0.0.0.0`. Si un altre ordinador no hi pot accedir, comprova la IP, la xarxa compartida i l'autorització de Node al tallafoc per a xarxes privades. No es modifica el tallafoc automàticament.

Sortir de la sala o tornar al menú tanca la connexió. Si surt l'amfitrió, un altre participant assumeix el paper. Durant la cursa, el corredor desconnectat queda aturat i consta als resultats; no bloqueja els altres. La sala es tanca quan no hi queda ningú. No hi ha reentrada en una cursa en marxa ni recuperació automàtica d'una identitat desconnectada.

Des dels resultats, **Torna a jugar** retorna els participants a la sala amb les seleccions conservades i la preparació pendent de confirmar.

## Mapes, obstacles i pilots automàtics

La carretera transitable passa de **98 a 128 unitats d'amplada (+30,6 %)**. El dibuix, els límits de col·lisió, els punts de pas, els obstacles, les línies dels bots, les previsualitzacions i el minimapa utilitzen el mateix ample. La parrilla manté quatre posicions separades i el circuit té espai per avançar i passar pels costats dels sòlids.

| Ambient | Traçat i identitat |
| --- | --- |
| Vall de les Galetes | Silueta triangular ampla i revolts oberts entre galetes |
| Fàbrica de Xocolata | Volta exterior rectangular amb una entrada interior profunda de càrrega |
| Jardí de Llaminadures | Lòbuls i canvis de direcció, amb piruletes |
| Port de Caramel | Rectes llargues, dues horquilles amples i zigzags; aigua de refresc, molls i caixes fora de pista |
| Bosc de Cotó de Sucre | Recorregut sinuós i una S ampla; arbres de cotó, piruletes i glassejat fora de pista |

Les cinc rutes són geometries pròpies, sense reutilitzar un traçat girat o amb altres colors. Una B-spline cúbica periòdica arrodoneix les corbes, amb variants deterministes de punts i obstacles segons la llavor.

El generador valida la parrilla, el pas al voltant dels sòlids, un radi interior de corba amb marge i la separació entre segments llunyans. Requereix un radi mínim de 72 unitats i almenys 148 unitats entre trams no veïns, incloent-hi marge per a les vores. Si una deformació no passa, en redueix l'amplitud de manera determinista i torna a validar. La mateixa llavor i ambient produeixen la mateixa geometria en Node i al navegador; la sala fixa aquesta variant per a les tres voltes.

Hi ha bassals de xocolata que limiten la velocitat només mentre s'hi passa, i galetes i caramels sòlids. Es pot girar en contacte i retrocedir per separar-se'n. La física es calcula en passos de com a màxim 25 ms per evitar travessar obstacles entre fotogrames.

La velocitat màxima és **261 unitats/s (+50 % respecte de 174)** i l'acceleració, **120 unitats/s²**: s'arriba a la màxima des de repòs en **2,175 s**. La frenada és de 420 unitats/s² i el gir de 3,9 radians/s. El fregament de 65 unitats/s² només s'aplica en deixar l'accelerador. Jugador, bots i servidor comparteixen tots aquests paràmetres; els bots poden arribar a 261 en recta i anticipen la frenada segons la curvatura i la distància disponible.

La xocolata continua limitada a **57,6 unitats/s** i la marxa enrere a 48. Una franja exterior de 32 unitats permet recuperar la traçada a **85 unitats/s**; el límit exterior atura el kart. Els controls i voltes només validen moviments dins de la carretera. La carretera lliure, incloent les línies laterals on hi cap el kart, conserva tota la velocitat.

**Després de modificar la física, cal reiniciar Node i recarregar la pàgina.** El servidor carrega el mòdul en arrencar; servir el fitxer JavaScript nou no actualitza la física que ja té en memòria. En aquesta revisió s'ha detectat i reiniciat un procés local que encara limitava les sales a 145 unitats/s, tot i servir el fitxer amb la configuració nova. La sala local actual s'ha tornat a mesurar a 261.

Solitari i servidor executen la mateixa simulació amb passos fixos de **25 ms** i acumulen el temps sobrant entre fotogrames. Un pas a la màxima base recorre 6,525 unitats. Si el bonus fa superar 7 unitats en un pas, el moviment es divideix en subpassos per conservar les col·lisions i el validador de controls; el límit de rebuig de salts de posició continua en 8. Les col·lisions comproven tot el segment, també en entrar a la xocolata. El rellotge de joc funciona a velocitat real i la càmera no modifica les distàncies recorregudes.

**Mesura de la mateixa recta de 300 unitats**, a Galetes variant 1, accelerador premut i sense gir: en Chrome, des de repòs, **2,468 s abans → 2,224 s ara**. La mesura física de la mateixa recta amb sortida a velocitat màxima passa de **1,724 s → 1,149 s**. El primer cas inclou l'acceleració; el segon reflecteix l'augment del 50 % de distància recorreguda per segon. Una sala de dos navegadors amb servidor a temps real confirma **261 unitats/s per a tots dos**.

Els tres pilots automàtics fan servir el mateix accelerador, fre, gir, límits de carretera, xocolata, col·lisions i validador de voltes que el jugador. Anticipen els revolts amb punts del traçat, regulen la velocitat i trien un desplaçament lateral per esquivar els obstacles. No s'actualitzen directament a una posició avançada del circuit. La recuperació dels bots bloquejats retorna al darrer punt segur ja assolit i no modifica voltes ni punts de pas.

Els karts no xoquen entre ells; sí que comparteixen les col·lisions amb el circuit i els obstacles.

## Monedes de victòria

Una cursa acabada amb tres voltes vàlides concedeix **100 monedes virtuals al guanyador**. Els resultats mostren **Has guanyat!**, **+100 monedes** i el saldo total; el menú també mostra el saldo. La celebració de monedes i confeti dura aproximadament un segon i mig i s'omet amb la preferència de moviment reduït. Les altres posicions no anuncien cap premi de victòria. No hi ha compres ni diners reals.

El saldo es desa en `localStorage` amb la clau `tiny-racers.wallet.v1`. Cada cursa té un identificador únic; un únic registre desa tant el saldo com els identificadors ja premiats. Reobrir un resultat, repetir un missatge o recarregar no torna a sumar les monedes. Les curses abandonades, incompletes o sense guanyador vàlid no donen premi. Un bloqueig del navegador coordina les pestanyes que comparteixen saldo; si no es pot escriure l'emmagatzematge, es mostra l'error sense anunciar un premi desat.

En grup, el servidor emet una confirmació amb l'identificador de cursa, el guanyador i les 100 monedes només quan el resultat és definitiu. El client exigeix aquesta confirmació i aplica el mateix registre de premis per evitar duplicats.

**El saldo és local al perfil i a l'origen del navegador; no es comparteix entre dispositius ni es vincula a cap compte.** Canviar d'adreça o port, de navegador o de perfil utilitza un altre saldo. Esborrar les dades locals elimina el saldo i el registre de premis.

## Autoritat del servidor i consulta de resultats

En grup, el navegador envia ordres d'acceleració i gir. **El servidor calcula el moviment**, la sortida, els punts de pas, les tres voltes, els temps i la classificació. Els missatges antics que pretenien enviar coordenades o declarar una arribada ja no serveixen per guanyar progrés.

Els clients reben instantànies per WebSocket i interpolen el dibuix. La classificació prioritza corredors que han arribat, després voltes i punts de pas validats; els empats exactes es resolen pel número estable. No es confonen un punt de pas amb una volta completada ni un canvi de circuit amb una volta.

La cursa acaba quan tots els corredors actius han arribat, quan passen 35 segons des del primer que arriba o quan s'arriba al límit total de quatre minuts. Els altres consten com a **no finalitzat** o **desconnectat**, sense inventar un temps d'arribada.

`GET /api/matches/:id` retorna:

- `id`, `status`, `track`, `laps` i `elapsed`.
- `participants` i `standings`, amb seleccions, número, posició, voltes validades, temps i estat.
- `winner`, amb l'identificador del primer que ha completat les tres voltes, o `null` si no n'hi ha cap.
- `reward`, amb la confirmació estable de les 100 monedes del guanyador quan el resultat és definitiu, o `null` abans i en curses sense arribada vàlida.

L'identificador de partida és únic entre sales. Les dades es guarden en memòria, fins a 200 partides recents, i es perden en reiniciar Node. Les rutes HTTP públiques es limiten als fitxers del client: no s'exposen `.env`, `.git`, el servidor ni `node_modules`.

## Verificació

```powershell
npm.cmd test
npm.cmd run test:browser
npm.cmd run test:browser:speed
npm.cmd run test:browser:smooth
npm.cmd run test:browser:full
```

`npm.cmd test` executa **53 proves**: deu de lògica i carretera, sis de velocitat i passos fixos, deu d'ajuda en solitari, deu de fluïdesa, tres d'arribada, sis de monedes i vuit de servidor. Inclou l'amplada física, col·lisions i un avançament, 150 variants sense solapaments, seleccions, arribada i reinici. Quatre bots completen tres voltes en quinze variants dels cinc ambients, sense col·lisions, sortides de pista ni recuperacions, i tots arriben a la mateixa màxima base que el jugador. Es comproven controls, meta, obstacles, frenada i superfície a velocitat base i amb bonus, canvis de posició en tots dos sentits, transició d'un segon, 20.000 actualitzacions sense acumulació, reinici i congelació en arribar. Curses amb ajuda completen els cinc circuits sense bloquejos. Els resultats són idèntics a 20, 30, 60, 120 i 144 FPS. Les proves de fluïdesa inclouen interpolació, angle circular, filtres, fregament en deixar el gas, pausa, empats, contacte segur i paquets irregulars. Es verifiquen premi únic, derrota, abandonament, recàrrega, missatges repetits, falta de confirmació, pestanyes concurrents i error d'emmagatzematge. Sales amb **dos o quatre clients als cinc circuits** completen curses, comparen resultats i confirmen el premi només al guanyador. Els sockets són reals; aquestes proves de curses llargues acceleren el temps del servidor de prova.

`npm.cmd run test:browser:speed` mesura la recta amb teclat en Chrome i comprova la màxima de dos clients humans en una sala. Tant el navegador com el servidor avancen en **temps real**, sense accelerar el rellotge. Desa la mesura a `.tmp/straight-after-browser.json`. Amb `node tests/speed-browser.cjs --baseline`, es pot desar una mesura prèvia abans de canviar la física.

`npm.cmd run test:browser:smooth` compara rectes, revolts, esquiva i contacte sostingut, canvis de posició, pausa i sales de dos clients a cadències de 30, 60 i 120 FPS. Chrome executa cadències de RAF controlades i lligades al temps real: **no és una prova d'una pantalla física de 120 Hz**. El resum és a `.tmp/smooth-browser.json`. La mesura inicial de la recta repetia posició en el 32,9 % dels fotogrames a 60 FPS i el 66,3 % a 120; amb interpolació, la mateixa mesura baixa a zero a les tres cadències. Es mantenen pendents la valoració manual de sensació i una xarxa física amb latència real.

Les proves de navegador utilitzen Chrome o Edge reals en mode sense finestra amb un perfil separat sota `.tmp/`. Necessiten un navegador ja instal·lat; si no es troba al camí habitual, configura `BROWSER_PATH`. No descarreguen navegadors ni afegeixen dependències.

La prova curta recorre les cinc seleccions, variants, miniatures, sortida, conducció, minimapa i quatre finestres connectades. Desa una comparativa a `.tmp/circuits-cinc.png`. La prova completa condueix **dues curses reals de navegador amb esdeveniments de teclat** i comprova canvis reals de posició en tots dos sentits, bonus acotats, congelació en arribar, reinici, recàrrega i saldo del menú. El premi es contrasta amb la classificació real de cada cursa. També completa una cursa de dos clients sense ajuda, amb saldos aïllats, premi només al guanyador, missatges finals repetits i moviment reduït. No altera voltes ni força `finished`. Les captures són a `.tmp/browser-*.png` i `.tmp/2d-*.png`. Aquestes comprovacions són diferents de les simulacions sense navegador i d'una partida manual.

**Limitacions de verificació:** no s'ha jugat manualment tota la cursa ni s'ha provat una xarxa física entre dos o quatre ordinadors. Les finestres de Chrome i els clients WebSocket de les proves s'executen en un únic ordinador. Queden pendents Wi-Fi real, tallafoc, navegadors diferents i validació amb lector de pantalla.

## Fitxers principals

| Fitxer | Responsabilitat |
| --- | --- |
| `js/catalog.js` | Personatges, cotxes, ambients i colors estables |
| `js/track.js` | Generació, geometria compartida, obstacles i validació |
| `js/race.js` | Punts de pas, tres voltes i classificació |
| `js/physics.js` | Moviment compartit, col·lisions i conducció dels pilots automàtics |
| `js/presentation.js` | Snapshots de xarxa, angles i correccions visuals sense modificar la validació |
| `js/wallet.js` | Saldo local i registre de premis de victòria sense duplicats |
| `js/renderer2d.js` | Vista des de dalt, càmera amb anticipació, vehicles, paisatge i minimapa real |
| `js/network.js` | Connexió asíncrona, ordres i avisos en català |
| `js/lobby.js` | Seleccions, preparació i variant compartida |
| `js/game.js` | Navegació, solitari, controls, cursa i resultats |
| `server.js` | HTTP, sales i simulació autoritativa |
| `tests/` | Proves de lògica, xarxa i navegador real |
| `docs/diario-ia.md` | Historial conservat i nova verificació |

`.gitignore` conserva les exclusions de dependències, temporals, logs i configuracions locals, i permet `.env.example`.
