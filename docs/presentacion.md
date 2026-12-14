# Exposició · Tiny Racers

1. **Idea:** un joc de karts 2D amb vista des de dalt en un món de dolços, amb pilots i vehicles propis.
2. **Flux:** menú → personatge → cotxe → circuit → tres voltes → resultats. En grup, sala sense comptes, selecció independent i confirmació «Estic a punt».
3. **Models:** quatre personatges asseguts en quatre carrosseries diferents. Les seleccions no alteren les prestacions.
4. **Mapes:** Vall de les Galetes, Fàbrica de Xocolata, Jardí de Llaminadures, Port de Caramel i Bosc de Cotó de Sucre. Cinc siluetes pròpies amb variants per llavor i carretera real un 30,6 % més ampla.
5. **Regles compartides:** moviment, carretera, obstacles, xocolata i validació de tres voltes tant per a humans com per a pilots automàtics.
6. **Xarxa:** fins a quatre persones. El servidor calcula les posicions, controla la sortida i decideix el resultat; les sales comparteixen seleccions i una única variant fixada.
7. **Minimapa:** geometria real, meta i corredors numerats, a baix a la dreta. Identificació per número, personatge, nom i color.
8. **Tecnologia:** HTML, CSS, JavaScript, Canvas 2D per a cursa i mapa, Node.js i WebSocket amb `ws`.
9. **Demostració:** `npm.cmd ci`, `npm.cmd start`; obrir `http://localhost:3000` o la IP del servidor des dels altres equips. Ensenyar variants, seleccions, preparació, cursa i `GET /api/matches/:id`.
10. **Monedes i proves:** 100 monedes virtuals per victòria, confirmada pel servidor en grup, amb registre per evitar duplicats. Saldo local al navegador, sense compres ni diners reals. Les proves de lògica, sockets locals i Chrome automatitzat no equivalen a una partida manual ni a una LAN física.
