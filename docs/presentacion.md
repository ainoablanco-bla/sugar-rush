# Exposició · Tiny Racers

1. **Idea:** un joc original de karts 3D en un món de dolços, amb pilots i vehicles propis.
2. **Flux:** menú → personatge → cotxe → circuit → tres voltes → resultats. En grup, sala sense comptes, selecció independent i confirmació «Estic a punt».
3. **Models:** quatre personatges asseguts en quatre carrosseries diferents. Les seleccions no alteren les prestacions.
4. **Mapes:** Vall de les Galetes, Fàbrica de Xocolata i Jardí de Llaminadures. Variants per llavor amb vista prèvia i validació de passos i parrilla.
5. **Regles compartides:** moviment, carretera, obstacles, xocolata i validació de tres voltes tant per a humans com per a pilots automàtics.
6. **Xarxa:** fins a quatre persones. El servidor calcula les posicions, controla la sortida i decideix el resultat; les sales comparteixen seleccions i una única variant fixada.
7. **Minimapa:** geometria real, meta i corredors numerats, a baix a la dreta. Identificació per número, personatge, nom i color.
8. **Tecnologia:** HTML, CSS, JavaScript, WebGL natiu, Canvas 2D per al mapa, Node.js i WebSocket amb `ws`.
9. **Demostració:** `npm.cmd ci`, `npm.cmd start`; obrir `http://localhost:3000` o la IP del servidor des dels altres equips. Ensenyar variants, seleccions, preparació, cursa i `GET /api/matches/:id`.
10. **Proves i límits:** proves de lògica i sockets locals, més automatització en Chrome real amb captures. No equivalen a una partida manual ni a una prova física entre ordinadors de la mateixa xarxa.
