# Firebase: estat del desplegament

Projecte: `sugarrush-6f27e`. Hosting: https://sugarrush-6f27e.web.app.

`public/index.html` és l'entrada del joc. `npm run build` copia scripts i CSS a `public`; Hosting executa aquesta construcció abans de publicar. No es publiquen servidor, credencials, tests ni dependències.

## Backend i Realtime Database

El mode solitari funciona a Hosting. Les sales necessiten el servidor Node autoritatiu amb WebSocket. El `Dockerfile` el prepara per a Cloud Run; aquest backend encara no està desplegat. No s'ha convertit cap navegador en autoritat de curses.

Diagnosi verificada el 15 de desembre: `billingEnabled=false` al projecte. `public/backend-config.js` continua amb origen buit perquè no existeix un servidor publicat. Les regles no són la causa d'aquesta absència: obrir lectura o escriptura no executaria la física ni crearia el servidor. Cal activar facturació abans de desplegar aquesta arquitectura amb Cloud Run. No s'ha activat ni vinculat cap compte de facturació automàticament.

Les rules especifiquen `/game/rooms` i `/game/matches`, amb índexs per fase i estat. L'accés directe dels navegadors queda denegat: només la identitat autoritzada del backend utilitzarà Firebase Admin. El client actual parla WebSocket, no el protocol de Realtime Database; enganxar-hi només la configuració Firebase tampoc substitueix aquest transport.

Amb `FIREBASE_DATABASE_URL` configurada, `firebase-store.cjs` utilitza Firebase Admin i les credencials de la identitat del servidor per desar sales a `/game/rooms` (màxim quatre cops per segon) i resultats definitius a `/game/matches`. El moviment continua per WebSocket. Les regles deneguen accés directe dels clients; no es publiquen claus de comptes de servei.

Variables del servidor:

```
FIREBASE_DATABASE_URL=https://sugarrush-6f27e-default-rtdb.europe-west1.firebasedatabase.app
ALLOWED_ORIGINS=https://sugarrush-6f27e.web.app,https://sugarrush-6f27e.firebaseapp.com
```

Cal Cloud Run amb facturació activa i una identitat amb permisos sobre Realtime Database. Configurar una sola instància màxima, afinitat de sessió i timeout de WebSocket fins a 3600 segons. Les curses actives resideixen en memòria i no es reprenen després d'un reinici. Els resultats definitius es desen a la base; l'API actual de resultats continua consultant la memòria del procés.

Després de desplegar el contenidor, posar el seu origen HTTPS a `public/backend-config.js` i tornar a publicar Hosting. El navegador es connectarà directament a `/ws` d'aquest origen. Sense aquest origen, el joc publicat avisa en català que les sales estan pendents i permet jugar en solitari.

Publicació de fitxers i regles:

```powershell
npx -y firebase-tools@latest deploy --only 'hosting,database' --project sugarrush-6f27e
```

Pendent: desplegament i IAM del backend Cloud Run, prova d'escriptura real amb la seva identitat i cursa de dos navegadors contra el backend publicat. Les proves locals de sales i aïllament passen; no equivalen a aquestes comprovacions al núvol.
