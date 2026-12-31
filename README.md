# Empire of Ants

![Empire of Ants](assets/logo.webp)

**[Jugar en línea](https://z1r1uz.github.io/empire-of-ants/)**

Tower defense 3D low poly para PC, en el navegador. Arma a tus hormigas con espinas, ramitas, cáscaras y seda, y defiende el nido de insectos y animales.

- 7 hormigas y 35 armas naturales: cada nivel cambia el arma y la plataforma, y los altos añaden casco y coraza, y al final eliges una de dos armas de élite
- Dos niveles más tras la élite: reforzada y maestra, con 14 efectos propios (contagio, réplica, tiro perforante…)
- 19 invasores, con 5 jefes gigantes: sapo, lagartija, pájaro, oso hormiguero y gato atacan desde fuera del mapa y solo se les hiere mientras asoman
- 7 mapas vistos por ojos humanos, del jardín a la cocina de noche, el tronco podrido y el interior del hormiguero, con senderos curvos, barrancos y un modo sin fin tras ganar cada uno
- Puentes de cada lugar: ramitas, juncos, pajitas, corteza con hongos, astillas, raíces, paletas de helado y cucharillas
- En cada descanso, seis obreras traen comida al nido: esperar o adelantarse es decisión tuya
- El escarabajo bombardero escalda a varias hormigas juntas; si cae entre los suyos, su ácido los hiere
- El escarabajo pelotero empuja una bola que para los disparos dirigidos a quien va detrás; rómpela, tírale una piedra o usa soldados
- La mantis religiosa llega camuflada y se lleva a tu mejor hormiga hasta que la hieres
- En el mapa final, los invasores excavan nuevas entradas hacia la cámara de la reina
- En el tronco podrido, los túneles protegen a los invasores; solo entran las piedras y el enjambre
- En la cocina alguien enciende la luz: los invasores se quedan quietos y luego echan a correr
- Entorno que se toca: piedras que ruedan, hongos que envenenan, ramas que cortan el paso, migas que distraen y jugo que frena, una vez por oleada
- Hormigas que se mudan gratis entre oleadas
- 3 poderes: enjambre, rocío y feromonas
- Se juega con ratón y teclado; el progreso se guarda en el navegador

Todo es JavaScript puro, sin dependencias ni compilación. Los modelos 3D, los escenarios y los sonidos se generan por código. Necesita un navegador con WebGL 2.

## Jugar en local

Abre `index.html` en el navegador, o usa el servidor incluido (requiere Node):

```
node tools/serve.js
```

## Publicar en GitHub Pages

Sube el proyecto a un repositorio y, en **Settings → Pages**, elige *Deploy from a branch*, rama `main`, carpeta `/ (root)`.

## Controles

| Tecla | Acción |
| --- | --- |
| 1 a 7 | Elegir hormiga |
| Q, W, E | Enjambre, rocío, feromonas |
| Espacio | Llamar la siguiente oleada |
| U / M / S | Mejorar / mover / vender la hormiga seleccionada |
| Clic en un objeto del mapa | Usarlo contra los invasores |
| F / P | Velocidad / pausa |
| Esc o clic derecho | Cancelar |
| Rueda | Acercar la cámara |
| Arrastrar | Mover la cámara |

## Rendimiento

El botón **Gráficos** (portada y pausa) alterna entre automático, alta, media y baja. En automático el juego baja de nivel solo si no llega a unos 45 cuadros por segundo, y lo recuerda.

## Estructura

| Archivo | Contenido |
| --- | --- |
| `js/data.js` | Hormigas, enemigos, poderes y mapas: aquí se ajusta el equilibrio |
| `js/engine.js` | Reglas del juego, sin DOM |
| `js/gl.js` | Motor 3D: mallas, luces, sombras y partículas |
| `js/models.js` | Hormigas, armas, enemigos y plantas |
| `js/world.js` | Terreno, acantilados y decorado de cada mapa |
| `js/render.js` | Cámara, animación y efectos de la partida |
| `js/audio.js` | Efectos y música |
| `js/ui.js` | Pantallas, controles y guardado |
| `tools/serve.js` | Servidor local |

## Prototipo 2D

`prototipo-2d/` es una prueba aparte, con su propia copia del código, que el juego no usa. Muestra el jardín en 2D isométrico. Sus botones cambian entre 2D y 3D sobre la misma partida para comparar aspecto y fluidez.

## Jefes gigantes

En `js/data.js`, `giant` marca a un jefe que no camina: `hide`, `warn` y `show` son los segundos que pasa escondido, avisando y expuesto; `step`, lo que avanza hacia el nido en cada golpe; y `flinch`, la parte de su vida que debe perder de una vez para soltar y retroceder.

## Cambiar un mapa

En `js/data.js`, `paths` son los senderos, `grietas` los barrancos (siguen solos fuera del tablero) `river` el arroyo `luz` los tiempos de la luz de la cocina `tuneles` los tramos cubiertos del sendero y `abre` la oleada en que se abre cada entrada. Basta con dar unos puntos en casillas (20 × 12): el juego los une con curvas. No pongas obstáculos encima; las pruebas lo comprueban.

## Pruebas

```
node --test tests/engine.test.js
node tests/sim.js 30 todos bosque
NIVEL=4 node tests/sim.js 30 maestro bosque   # sin los niveles 5 y 6, para comparar
```

`sim.js` juega partidas automáticas y muestra el porcentaje de victorias, útil al cambiar `data.js`.
