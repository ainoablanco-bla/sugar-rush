# Tiny Racers · Curses ben dolces

Joc de karts 3D amb WebGL natiu, quatre pilots originals, quatre cotxes i tres ambients. Tota la interfície és en català. Es pot jugar en solitari contra tres pilots automàtics o en una sala de dues a quatre persones, sense comptes ni contrasenyes.

Aquesta versió substitueix el canvi de circuit per volta: **es tria un únic traçat i s'hi fan tres voltes**. La variant queda fixada fins que s'acaba la cursa.

## Arrencada

Cal Node.js 22 o superior i un navegador d'escriptori amb WebGL.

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
3. Tria, independentment, **Galeta de Xocolata**, **Gominola**, **Cupcake** o **Bastó de Caramel**. Els models tenen geometries diferents i el personatge va assegut al vehicle.
4. Escull **Vall de les Galetes**, **Fàbrica de Xocolata** o **Jardí de Llaminadures**. La vista prèvia mostra el traçat real. **Genera una altra variant** canvia la geometria i els obstacles.
5. Prem **Comença la cursa**. La sortida és **3, 2, 1, SOM-HI!**. Les tecles premudes abans de la sortida no queden accelerant el kart.
6. Completa tres voltes seguint els punts interns i travessant la meta en sentit correcte. El primer a acabar guanya.

Els botons **Enrere** conserven les seleccions. Des dels resultats, **Torna a jugar** permet tornar a triar; **Menú principal** torna a l'inici.

## Controls i indicadors

| Acció | Tecla | Alternativa |
| --- | --- | --- |
| Accelerar | W | ↑ |
| Frenar i retrocedir | S | ↓ |
| Girar a l'esquerra | A | ← |
| Girar a la dreta | D | → |

Fes clic a la pista per recuperar el focus. En solitari, perdre el focus pausa la simulació; en grup el servidor continua i el teu kart deixa de rebre acceleració. Les tecles es netegen quan canvies de finestra, pestanya o pantalla.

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

Els tres ambients tenen rutes base diferents amb rectes, canvis de direcció, esses i revolts tancats. S'hi aplica una deformació determinista segons la llavor i una spline tancada amb tangents contínues. La carretera té 98 unitats d'amplada i la parrilla reparteix quatre karts en dues files separades.

El generador valida la parrilla, la separació de trams llunyans i l'existència d'un pas amb marge per al kart al voltant dels sòlids. Si una deformació acosta massa dos trams, en redueix l'amplitud de manera determinista i torna a validar. La mateixa llavor i ambient produeixen la mateixa geometria en Node i al navegador.

Hi ha bassals de xocolata que limiten la velocitat només mentre s'hi passa, i galetes i caramels sòlids. Es pot girar en contacte i retrocedir per separar-se'n. La física es calcula en passos de com a màxim 25 ms per evitar travessar obstacles entre fotogrames.

Els tres pilots automàtics fan servir el mateix accelerador, fre, gir, límits de carretera, xocolata, col·lisions i validador de voltes que el jugador. Anticipen els revolts amb punts del traçat, regulen la velocitat i trien un desplaçament lateral per esquivar els obstacles. No s'actualitzen directament a una posició avançada del circuit. La recuperació per bloqueig retorna al darrer punt segur ja assolit i no modifica voltes ni punts de pas.

Els karts no xoquen entre ells; sí que comparteixen les col·lisions amb el circuit i els obstacles.

## Autoritat del servidor i consulta de resultats

En grup, el navegador envia ordres d'acceleració i gir. **El servidor calcula el moviment**, la sortida, els punts de pas, les tres voltes, els temps i la classificació. Els missatges antics que pretenien enviar coordenades o declarar una arribada ja no serveixen per guanyar progrés.

Els clients reben instantànies per WebSocket i interpolen el dibuix. La classificació prioritza corredors que han arribat, després voltes i punts de pas validats; els empats exactes es resolen pel número estable. No es confonen un punt de pas amb una volta completada ni un canvi de circuit amb una volta.

La cursa acaba quan tots els corredors actius han arribat, quan passen 35 segons des del primer que arriba o quan s'arriba al límit total de quatre minuts. Els altres consten com a **no finalitzat** o **desconnectat**, sense inventar un temps d'arribada.

`GET /api/matches/:id` retorna:

- `id`, `status`, `track`, `laps` i `elapsed`.
- `participants` i `standings`, amb seleccions, número, posició, voltes validades, temps i estat.
- `winner`, amb l'identificador del primer que ha completat les tres voltes, o `null` si no n'hi ha cap.

L'identificador de partida és únic entre sales. Les dades es guarden en memòria, fins a 200 partides recents, i es perden en reiniciar Node. Les rutes HTTP públiques es limiten als fitxers del client: no s'exposen `.env`, `.git`, el servidor ni `node_modules`.

## Verificació

```powershell
npm.cmd test
npm.cmd run test:browser
npm.cmd run test:browser:full
```

`npm.cmd test` executa nou proves de lògica i quatre proves de servidor. Comprova variants transitables, seleccions independents, parrilla, sentit de meta i tres voltes, xocolata, separació de col·lisions, recuperació sense progrés i classificació. Els pilots automàtics completen curses en nou variants dels tres ambients. Quatre clients WebSocket condueixen una cursa completa a través d'ordres, amb temps de simulació accelerat al servidor de proves, i comparen resultats i guanyador. També es comproven preparació, cinquena persona rebutjada, canvi d'amfitrió, aïllament i rutes privades.

Les proves de navegador utilitzen Chrome o Edge reals en mode sense finestra amb un perfil separat sota `.tmp/`. Necessiten un navegador ja instal·lat; si no es troba al camí habitual, configura `BROWSER_PATH`. No descarreguen navegadors ni afegeixen dependències.

La prova curta recorre seleccions, navegació, variants, sortida, conducció, WebGL, minimapa i quatre finestres connectades. La prova completa afegeix una cursa de tres voltes del jugador mitjançant esdeveniments de teclat automatitzats, amb els tres pilots automàtics competint. Desa captures a `.tmp/browser-*.png` i detecta errors de consola o recursos. Aquestes comprovacions són diferents de les simulacions sense navegador.

**Limitacions de verificació:** no s'ha jugat manualment tota la cursa ni s'ha provat una xarxa física entre dos o quatre ordinadors. Les finestres de Chrome i els clients WebSocket de les proves s'executen en un únic ordinador. Queden pendents Wi-Fi real, tallafoc, navegadors diferents i validació amb lector de pantalla.

## Fitxers principals

| Fitxer | Responsabilitat |
| --- | --- |
| `js/catalog.js` | Personatges, cotxes, ambients i colors estables |
| `js/track.js` | Generació, geometria compartida, obstacles i validació |
| `js/race.js` | Punts de pas, tres voltes i classificació |
| `js/physics.js` | Moviment compartit, col·lisions i conducció dels pilots automàtics |
| `js/renderer3d.js` | Geometria 3D, càmera, models, paisatge i mapa 2D real |
| `js/network.js` | Connexió asíncrona, ordres i avisos en català |
| `js/lobby.js` | Seleccions, preparació i variant compartida |
| `js/game.js` | Navegació, solitari, controls, cursa i resultats |
| `server.js` | HTTP, sales i simulació autoritativa |
| `tests/` | Proves de lògica, xarxa i navegador real |
| `docs/diario-ia.md` | Historial conservat i nova verificació |

`.gitignore` conserva les exclusions de dependències, temporals, logs i configuracions locals, i permet `.env.example`.
