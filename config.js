// =====================================================================
//  CONFIGURACIÓN DEL VISOR DE CICLOVÍAS
//  Solo el administrador edita este archivo. Los visitantes no pueden
//  agregar ni quitar usuarios u organizaciones desde la página.
// =====================================================================
window.VISOR_CONFIG = {

  // Token de cliente de Mapillary (solo lectura de datos públicos).
  token: 'MLY|29084692624491167|90cc76c5586164bdfaab4e4bf8ee80da',

  titulo: 'Ciclovisor',
  // {organizaciones} se reemplaza solo por las organizaciones de más abajo.
  subtitulo: 'Levantamientos en video de Mapillary de las organizaciones:\n{organizaciones}.',

  // Imagen que aparece arriba del título en el panel lateral (logotipo o banner).
  // ruta: archivo junto a index.html (p. ej. 'img/logo.png') o una URL completa. Vacío = solo queda el espacio reservado.
  // alto: altura máxima de la imagen en píxeles (conserva su proporción). alt: texto alternativo.
  imagenPanel: { ruta: 'Ciclovisor_panel.png', alto: 140, alt: 'Logotipo' },

  // Iconito de la pestaña del navegador (favicon). Ruta de archivo (.png, .ico o .svg) o URL. Vacío = el predeterminado del navegador.
  iconoPestana: 'Ciclovisor_miniLogo.png',

  // Ventana emergente que se abre al pulsar el nombre de la red en el pie del panel.
  // texto: separa los párrafos con una línea en blanco (\n\n); admite ## subtítulos, listas con «- », **negritas** y [texto](enlace).
  ventanaRed: {
    titulo: 'Red de ciclistas urbanos independientes de León (ReCUIL)',
    texto: "La Red de ciclistas urbanos independientes de León (ReCUIL) es un colectivo de activistas de la movilidad creado en noviembre de 2022.\n\nPara contactar a la persona administradora de la página, escribe un correo a [recui.leon@gmail.com](mailto:recui.leon@gmail.com)."
  },

  // Vista inicial del mapa: [latitud, longitud] y nivel de zoom.
  mapa: { centro: [21.1074, -101.7159], zoom: 12 },

  // Al abrir la página se estima la ubicación del visitante por su dirección IP (ciudad aproximada; no se pide
  // permiso al navegador). La IP se envía a los servicios de "proveedores" (se prueban en orden); no se guarda nada.
  // Si todos fallan, o el visitante ya movió el mapa, el mapa se queda en la vista inicial de "mapa" (León).
  // zoom: acercamiento al ubicarlo (por IP la precisión es de ciudad, así que 12). esperaMs: espera máxima por proveedor.
  // Pon activa: false para desactivarlo.
  ubicacionUsuario: {
    activa: true, zoom: 12, esperaMs: 4000,
    proveedores: ['https://ipwho.is/', 'https://get.geojs.io/v1/ip/geo.json', 'https://ipapi.co/json/']
  },

  // Ciudad que aparece por defecto en el menú de ciudades (usa la vista inicial de "mapa").
 ciudadPrincipal: 'México, León',

  // Evaluaciones de ciclovías disponibles (pestaña «Evaluación»). Una por ciudad, cada una en su archivo .js.
  // La primera de la lista es la que se abre por defecto. La página no puede listar la carpeta sola,
  // así que al agregar una evaluación nueva se añade aquí una línea con su archivo y el título del menú.
  // Nombre sugerido para los archivos nuevos: evaluacion_ciudad.js. Dentro de cada archivo viaja además
  // la ubicación de su ciudad (variable «ciudad»), con la que el mapa se centra al elegirla.
  evaluaciones: [
    { archivo: 'evaluacion_Leon_2026.js', titulo: 'León, México, 2026' },
  ],

  // Ventana emergente del botón «Metodología» (pestaña «Evaluación»). Mismo formato que ventanaRed. Además de párrafos (separados por una línea en blanco)
  // admite: «## Título» (subtítulo), líneas que empiezan con «- » (lista), **negritas** y [texto](enlace).
  ventanaMetodologia: {
    titulo: 'Metodología',
    texto: "Esta evaluación es adaptada del [«Manual para evaluar calles seguras para ciclistas»](https://estrategiamisioncero.mx/wp-content/uploads/2022/02/Manual-Calles-Biciamigables.pdf) (si el enlace no abre, [descarga una copia del manual](MAPASIN_ManualCallesBiciamigablesPrint.pdf)), de Mapasin y Estrategia Misión Cero (1.ª edición, junio 2022), publicado bajo licencia CC BY-NC-SA. Los puntajes y criterios son los del manual, salvo los que aparecen señalados en negritas como **Modificación al manual**.\n\n## Qué se evalúa\n\nSe evalúa qué tan segura, usable y cómoda es una calle para transitar en bicicleta. Son tres categorías, con un máximo de 105 puntos:\n\n- **Seguridad vial (60 puntos):** tipo de infraestructura ciclista (30) y velocidad (30).\n- **Usabilidad (25 puntos):** habitabilidad (10: fachadas activas 5 y destinos cercanos 5), vitalidad nocturna (10: actividad nocturna 5 y alumbrado 5) y convivencia vial (5).\n- **Confort (20 puntos):** gestión del calor (5), superficie de rodamiento (5) y obstáculos (10).\n\n## 1. Cómo se generan los tramos\n\nLa evaluación no se hace sobre calles completas, sino sobre **tramos**: segmentos de ciclovía o de calle que se califican por separado. Los tramos no se dibujan a mano: salen de los levantamientos en video de Mapillary que ya están en el visor, así que cada tramo tiene detrás un recorrido real con imágenes que se pueden consultar.\n\nSe toman los levantamientos de los usuarios y organizaciones registrados que tocan la zona elegida y cuya fecha cae dentro de los filtros de fechas activos. Cada levantamiento pasa como un tramo entero, sin recortes. Mapillary entrega los recorridos largos en pedazos, y las partes cuyos extremos quedan a 3 m o menos se unen en una sola línea. Después la línea se simplifica (con tolerancia de 2 m). Cada tramo guarda su longitud, su punto medio y los datos de su levantamiento de origen: secuencia, usuario, organización y fecha.\n\nSi varios levantamientos pasan por la misma calle, se conservan todos. En el mapa de evaluación los tramos se pintan de rojo (el más reciente) a azul (el más antiguo), con el más reciente encima. Así se puede elegir el levantamiento más reciente de la calle (solo visible para administradores).\n\nUna vez generados, la persona administradora los ajusta a mano:\n\n- **Dividir** un tramo en el punto elegido, cuando un mismo recorrido cambia de condiciones (por ejemplo, pasa de ciclovía a carril compartido). Cada mitad debe medir al menos 10 m y hereda los datos ya capturados, marcados para revisión.\n- **Eliminar** los tramos que sobran: desvíos, traslados sin ciclovía, trazos fuera de la zona o levantamientos repetidos. Los eliminados no entran en la evaluación ni en las descargas.\n\nAl volver a generar tramos (por ejemplo, porque hay levantamientos nuevos) se aplican otra vez las divisiones y eliminaciones guardadas, y lo capturado pasa al tramo nuevo si es el mismo. Si el tramo cambió un poco, pasa cuando al menos el 60 % de su trazo queda a 10 m o menos del anterior y con rumbo parecido, y llega marcado para revisión. Los tramos con captura que ya no aparecen se conservan como obsoletos.\n\n## 2. Ubicación de la ciclovía\n\nLo primero que se captura en la ficha de cada tramo es dónde está la infraestructura ciclista. Solo se califica la ubicación **convencional**: sobre el arroyo vial, junto a los carriles de circulación, o de trazo independiente.\n\nEl manual no considera las ciclovías **de camellón, en banqueta, elevadas ni del lado izquierdo** de la vía. Argumenta que suelen ser caras y de poco impacto, que se usan más como vías recreativas que de movilidad urbana, que exigen rampas y pendientes, que al estar segregadas se perciben como propicias para actos delictivos y que las de banqueta le restan espacio a las personas peatonas. Para el manual, la solución más segura y accesible es la ciclovía unidireccional del lado derecho, a nivel de calle.\n\nEsta evaluación adopta el mismo criterio, pero esos tramos **no se descartan: se clasifican como «no evaluables»**. Siguen visibles en el mapa, en gris, y se puede conocer su peso en kilómetros frente al total de la red. No reciben puntaje ni clasificación, y no afectan las estadísticas de los tramos evaluados.\n\n## 3. ¿Existe la ciclovía?\n\nCada tramo viene de un levantamiento con una fecha, y la infraestructura pudo haber cambiado desde entonces. Un tramo se marca como **«La ciclovía ya no existe»** cuando en el levantamiento más reciente de esa calle la ciclovía ya no aparece.\n\nUn tramo marcado así queda **fuera de evaluación**: la ficha no pide los demás campos, no recibe puntaje ni clasificación y no entra en las estadísticas de tramos evaluados. No se elimina: sigue visible en el mapa con línea punteada y tenue, y cuenta como su propio grupo en el resumen. Sus datos capturados se conservan por si la ciclovía vuelve a aparecer en un levantamiento posterior.\n\nNo es lo mismo que eliminar un tramo. Un tramo eliminado es un trazo que nunca debió evaluarse; uno marcado como «ya no existe» sí era una ciclovía, pero desapareció, y por eso se queda como registro.\n\n## 4. Seguridad vial (60 puntos)\n\n**Tipo de infraestructura (30 puntos).** El manual distingue cuatro tipos: ciclovía, ciclocarril, carril compartido y carril bus-bici. La herramienta tiene un solo control que fija el tipo y, si es ciclovía, su separación:\n\n- Ciclovía de trazo independiente: 30 puntos.\n- Ciclovía con barrera permanente: 30 puntos.\n- Ciclovía con estacionamiento como amortiguamiento: 25 puntos.\n- Ciclovía con confinadores: 20 puntos.\n- Ciclocarril (sin separación): 15 puntos.\n- Carril compartido: 7.5 puntos.\n- Carril bus-bici: 7.5 puntos.\n\n**Modificación al manual: la ciclovía se divide en cuatro subtipos** según cómo se separa de los vehículos. De trazo independiente: corre aparte de una vialidad. Con barrera permanente: separada por concreto, arbolado u otro elemento que no se desarme ni se mueva con facilidad. Con estacionamiento como amortiguamiento: los autos estacionados hacen de separación. Con confinadores: elementos desmontables y semifranqueables, como delineadores, postes plásticos o confibicis.\n\n**Modificación al manual: puntajes de los subtipos.** El trazo independiente y la barrera permanente reciben el máximo del manual (30), porque la persona ciclista no convive con vehículos y la separación no se franquea fácilmente. Los puntajes de 25 (estacionamiento como amortiguamiento) y 20 (confinadores) son valores propuestos por esta evaluación, entre 7.5 y 30. El estacionamiento recibe más porque, aunque puede causar conflicto al abrirse las puertas del lado derecho, protege mucho más que unos elementos que un auto puede franquear.\n\n**Modificación al manual: definición de ciclocarril.** Se considera ciclocarril el carril que solo se delimita con pintura, botones o boyas, elementos muy franqueables que aportan poco a la seguridad.\n\n**Modificación al manual: ciclovías bidireccionales.** El manual solo considera evaluables las unidireccionales. Aquí también se incluyen las bidireccionales, porque en algunos casos es ventajoso poder circular en ambos sentidos y porque excluirlas reduciría mucho los tramos evaluables.\n\n**Velocidad (30 puntos).** Es el principal factor de riesgo en un siniestro vial: la probabilidad de morir al ser impactado es mínima a 30 km/h o menos y crece al aumentar la velocidad.\n\n- Menor a 30 km/h: 30 puntos.\n- Entre 30 y 50 km/h: 15 puntos.\n- Mayor a 50 km/h: 7.5 puntos.\n\nEl manual recomienda estimarla con instrumentos y evaluar la velocidad a la que realmente circulan los vehículos, no el límite señalizado, porque depende sobre todo del diseño de la vía.\n\nApoyo automatizado de Mapillary: para quien administra la evaluación, la herramienta puede sugerir la velocidad a partir de las señales de límite de velocidad que Mapillary detecta a 40 m o menos del tramo. Solo cuentan las señales de límite máximo (no las de «fin de límite» ni las nocturnas). Se sugiere una opción solo si todas las señales cercanas caen en el mismo rango; si no hay señales o se contradicen, no se sugiere nada. Una sugerencia no suma puntos mientras no se confirme.\n\n## 5. Usabilidad (25 puntos)\n\n**Fachadas activas (5 puntos).** Una fachada activa es un frente de edificación con puertas, ventanas o servicios hacia el espacio público. Un muro ciego genera percepción de inseguridad. Sí: 5 puntos. No: 0 puntos. Cada tramo recibe un solo valor.\n\n**Destinos cercanos (hasta 5 puntos).** Se suma 1 punto por cada tipo de destino que haya en la cercanía: hospitales, escuelas, comercios, parques o áreas verdes y biciestacionamientos. Cuenta la presencia del tipo de destino, no cuántos hay.\n\n**Modificación al manual: distancia.** El manual dice «en la cercanía» sin precisar una distancia. Esta evaluación toma 200 m alrededor del tramo.\n\nApoyo automatizado: para quien administra la evaluación, la herramienta puede sugerir los destinos combinando OpenStreetMap, el DENUE del INEGI y los biciestacionamientos que Mapillary detecta en las imágenes. Un destino se sugiere si alguna fuente lo encuentra; no encontrarlo no se sugiere.\n\n**Actividad nocturna (5 puntos).** Hay actividad nocturna cuando las actividades, servicios y comercios del entorno se mantienen abiertos durante al menos una parte de la noche. Sí: 5 puntos. No: 0 puntos.\n\n**Alumbrado público (5 puntos).** Hay (suficiente): 5 puntos. Insuficiente: 2.5 puntos. No hay: 0 puntos. Apoyo automatizado de Mapillary: la herramienta cuenta las luminarias que Mapillary detecta a 25 m o menos del tramo y las compara con su longitud. Con 2 o más por cada 100 m sugiere «Hay»; entre 0.7 y 2, «Insuficiente»; con menos de 0.7, «No hay». En tramos de menos de 30 m no sugiere nada.\n\n**Convivencia vial (5 puntos).** Por su peso, altura, radios de giro y puntos ciegos, convivir con un vehículo pesado exige más pericia. Vehículos ligeros (automóviles y motocicletas): 5 puntos. Vehículos pesados (carga, góndolas y transporte público): 2.5 puntos.\n\n## 6. Confort (20 puntos)\n\n**Gestión del calor: arbolado (5 puntos).** El manual la estima mediante el arbolado con sombra suficiente para un traslado cómodo y con posibilidad de descanso. Hay (suficiente): 5 puntos. Insuficiente: 2.5 puntos. No hay (inexistente): 0 puntos.\n\n**Superficie de rodamiento (5 puntos).**\n\n- Concreto y asfalto: 5 puntos.\n- Estampado y adoquín: 3.75 puntos.\n- Empedrado y terracería: 1.25 puntos.\n\n**Obstáculos (hasta 10 puntos).** Son los únicos indicadores con valor negativo. Se parte de 10 puntos y se resta por cada obstáculo presente; se pueden marcar varios y el mínimo es 0.\n\n- Alcantarilla vertical o diagonal: −2.\n- Accesos o cruces inseguros: −2.\n- Ciclovía invadida: −2.\n- Baches o mal estado: −2.\n- Encharcamiento: −1.\n- Estacionamiento lateral (entre la ciclovía y la banqueta): −1.\n\n**Modificación al manual: accesos o cruces inseguros.** El manual considera solo los accesos inseguros a predios. Aquí se incluyen también los cruces e intersecciones inseguros.\n\n**Modificación al manual: ciclovía invadida y mal estado.** El manual los trata como una sola condición. Aquí se separaron, porque una ciclovía puede estar en buen estado y estar invadida, o al revés. Se dejó sola la invasión como obstáculo y el mal estado se sumó a los baches.\n\n**Modificación al manual: estacionamiento.** Se divide en tres opciones, para que sea congruente con el tipo de infraestructura. Sin estacionamiento: 0. Entre el arroyo vial y la ciclovía (amortiguamiento): 0, no resta puntos y solo describe cómo funciona la separación. Entre la ciclovía y la banqueta (lateral): −1, porque es una condición de riesgo y se aplica la deducción del manual. Así, una ciclovía amortiguada por estacionamiento no se penaliza: ya se califica en el tipo de infraestructura.\n\n## 7. Advertencia de riesgo de criminalidad\n\nLa ficha tiene una casilla de **«Riesgo de criminalidad»**. Al marcarla aparece ⚠️ junto al tramo en el mapa y en su ficha. Es solo una advertencia: no es un indicador del manual, no suma ni resta puntos y no cambia la clasificación del tramo.\n\n## 8. Puntaje, estados y clasificación\n\nLos campos sin capturar no suman. El puntaje total (máximo 105) y la clasificación solo existen cuando el tramo tiene todos sus campos capturados. Según el puntaje total, el manual clasifica el tramo evaluado así:\n\n- **Biciamigable:** 75 puntos o más.\n- **Recomendable:** de 62 a menos de 75.\n- **Con precaución:** de 45 a menos de 62.\n- **Con práctica:** menos de 45.\n\nAntes de eso, un tramo puede estar en alguno de estos estados:\n\n- **Sin clasificar:** todavía no se ha elegido su ubicación.\n- **Sin evaluar:** ya se eligió la ubicación convencional, pero no hay más datos.\n- **En proceso:** tiene algunos campos, pero faltan otros.\n- **No evaluable:** su ubicación no se califica (camellón, banqueta, elevada o lado izquierdo).\n- **Fuera de evaluación:** la ciclovía ya no existe.\n\n## 9. Resumen de modificaciones al manual\n\n- **Ciclovía dividida en cuatro subtipos** (trazo independiente, barrera permanente, estacionamiento como amortiguamiento y confinadores), con puntajes de 30, 30, 25 y 20.\n- **Ciclocarril** definido como el carril delimitado solo con pintura, botones o boyas.\n- **Ciclovías bidireccionales** incluidas en la evaluación.\n- **Destinos cercanos** medidos a 200 m del tramo.\n- **Accesos inseguros** ampliados a cruces e intersecciones inseguros.\n- **Ciclovía invadida** separada del mal estado, que se suma a los baches.\n- **Estacionamiento** dividido en tres opciones: sin estacionamiento, amortiguamiento y lateral.\n- **Ubicaciones no evaluables** (camellón, banqueta, elevada, lado izquierdo) visibilizadas como «no evaluables» en lugar de descartarse."
  },

  // Detección automática de otras ciudades con levantamientos de los usuarios y
  // organizaciones de arriba. La página revisa esta región (Latinoamérica) en segundo
  // plano y guarda el resultado 7 días en el navegador.
  // limites: [oeste, sur, este, norte]. Pon activa: false para desactivarla.
  deteccionCiudades: { activa: true, limites: [-118.5, -56, -34, 33] },

  // Ciudades que agregas a mano al menú «Ciudad». Se muestran junto con las detectadas automáticamente; si una
  // detectada cae en el mismo lugar que una tuya (el centro queda dentro de su zona), solo se muestra la tuya.
  // nombre: texto del menú. centro: [latitud, longitud]. zoom: opcional (12 si se omite).
  // filtros: opcional. Títulos de los filtros de fecha de «filtros» (más abajo) que quedan ACTIVADOS al elegir la ciudad
  //   en el menú; los demás se desactivan y el rango de fechas personalizado se limpia. Solo se aplica al elegir la ciudad
  //   en el menú (no al mover el mapa ni al abrir una evaluación): después puedes cambiar los filtros libremente.
  //   Si se omite, los filtros se dejan como estén.
  // Ejemplo: { nombre: 'Tacna, Perú', centro: [-18.0505, -70.2283], zoom: 14, filtros: ['2025-2027'] }
  ciudades: [
    { pais: 'México', ciudad: 'León', centro: [21.125062, -101.651815], zoom: 13, filtros: ['2025-2027']},
    { pais: 'México', ciudad: 'Queretaro', centro: [20.621612, -100.422287], zoom: 13, filtros: ['2022-2024', '2025-2027']},
    { pais: 'México', ciudad: 'Ciudad de México', centro: [19.397626, -99.133656], zoom: 13, filtros: ['2022-2024', '2025-2027']},
    { pais: 'México', ciudad: 'Ciudad Juárez', centro: [31.671722, -106.4120], zoom: 13, filtros: ['2022-2024', '2025-2027']},
    { pais: 'México', ciudad: 'Ensenada', centro: [31.841581, -116.5977], zoom: 13, filtros: ['2022-2024', '2025-2027']},
    { pais: 'México', ciudad: 'Hermosillo', centro: [29.088432, -110.974977], zoom: 13, filtros: ['2022-2024', '2025-2027']},
    { pais: 'México', ciudad: 'Puebla', centro: [19.043423, -98.207602], zoom: 13, filtros: ['2022-2024', '2025-2027']},
    { pais: 'México', ciudad: 'Pachuca', centro: [20.096667, -98.767439], zoom: 13, filtros: ['2022-2024', '2025-2027']},
    { pais: 'México', ciudad: 'Saltillo', centro: [25.442203, -100.979541], zoom: 13, filtros: ['2022-2024', '2025-2027']},
    { pais: 'México', ciudad: 'Tijuana', centro: [32.495689, -116.957484], zoom: 13, filtros: ['2022-2024', '2025-2027']},
    { pais: 'México', ciudad: 'Monterrey', centro: [25.674207, -100.317455], zoom: 13, filtros: ['2022-2024', '2025-2027']},
    { pais: 'Aregentina', ciudad: 'Bahia Blanca', centro: [-38.712354, -62.257567], zoom: 13, filtros: ['2022-2024', '2025-2027']},
    { pais: 'Perú', ciudad: 'Tacna', centro: [-18.0505, -70.2283], zoom: 13, filtros: ['2022-2024', '2025-2027'] },
    { pais: 'Perú', ciudad: 'Arequipa', centro: [-16.405582, -71.535649], zoom: 13, filtros: ['2022-2024', '2025-2027'] },
    { pais: 'Perú', ciudad: 'Lima', centro: [-12.017043, -77.009816], zoom: 13, filtros: ['2022-2024', '2025-2027'] },
    { pais: 'Colombia', ciudad: 'Cali', centro: [3.408988, -76.522247], zoom: 13, filtros: ['2022-2024', '2025-2027'] },
    { pais: 'Ecuador', ciudad: 'Quito', centro: [-0.193458, -78.451205], zoom: 13, filtros: ['2022-2024', '2025-2027'] },
    { pais: 'Brasil', ciudad: 'Balneario Camboriú', centro: [-27.012595, -48.634659], zoom: 13, filtros: ['2022-2024', '2025-2027'] }
  ],

  // Zonas que se cargan completas al abrir la página. Los kilómetros se
  // calculan sobre estas zonas y sobre lo que se vaya visitando en el mapa.
  // limites: [oeste, sur, este, norte]
  zonas: [
    { nombre: 'León', limites: [-101.82, 21.00, -101.55, 21.25] }
  ],

  // Usuarios de Mapillary cuyos levantamientos se muestran.
  // Si conoces el ID numérico, ponlo en "id" (la página carga más rápido).
  // Para descubrir los IDs abre la página con  index.html?admin
  usuarios: [
    { nombre: 'yaretzimorales', id: '2772926719563934' },
    { nombre: 'Hadid', id: '1086791646747093' },
    { nombre: 'andrea3a', id: '714900291419641' },
    { nombre: 'Gaby_CyclingEye', id: '851043116983686' },
    { nombre: 'IsaacCh', id: '578637301634534' },
    { nombre: 'Luis_Bi_Ci', id: '1379911493234869' },
    { nombre: 'ilianatienefrio', id: '706907498786975' },
    { nombre: 'dsrtsndnts', id: '101974312048946' },
    { nombre: 'PaulGoni', id: '951083067130771' },
    { nombre: 'jesuscolcasdiaz', id: '1276871410763206' },
    { nombre: 'puentecorral', id: '1470548850767879' },
    { nombre: 'IntegradosLatam', id: '1098295335438173' }

  ],

  // Organizaciones de Mapillary cuyos levantamientos se muestran.
  // Aquí el ID numérico es obligatorio (abre ?admin para ver los IDs
  // de las organizaciones que hay en el área).
  organizaciones: [
    { nombre: 'viasciclistaslatinoamerica', id: '1382400986196122' },
    { nombre: 'cicloviascdmx', id: '848055823701693' }
  ],

  // Tarjetas de kilómetros que se muestran en el panel lateral.
  // usuarios / organizaciones: nombres tal como aparecen arriba.
  // Si ambos están vacíos, cuenta todo lo configurado.
  // desde / hasta: fechas 'AAAA-MM-DD' (vacío = sin límite).
  resumen: [
    { titulo: 'Total mapeado', usuarios: [], organizaciones: [], desde: '', hasta: '' }
    // Ejemplos:
    // { titulo: 'Solo laBiciPitera', usuarios: ['laBiciPitera'], organizaciones: [], desde: '', hasta: '' },
    // { titulo: 'Este año', usuarios: [], organizaciones: [], desde: '2026-01-01', hasta: '' }
  ],

  // Datos automáticos de Mapillary para la evaluación (luminarias y bolardos). Solo en ?admin.
  // Se usan los objetos que Mapillary detecta en las imágenes (capa «point», zoom 14).
  // Todo es ajustable; el botón «Probar Mapillary» muestra cómo coincide con lo capturado a mano.
  datosMapillary: {
    radioM: 25,                                // m: objetos a esta distancia (o menos) de la línea del tramo
    luminarias: ['object--street-light'],      // clases de Mapillary que cuentan como luminaria
    separadores: ['object--bollard'],          // clases que cuentan como bolardo / pista de separación (ver «clases cercanas» en la prueba)
    luzHay: 2,                                 // luminarias por 100 m para «Hay»
    luzInsuficiente: 0.7,                      // por 100 m para «Insuficiente»; menos = «No hay»
    sepMinN: 2,                                // bolardos mínimos para considerar que hay separación
    sepMinPor100: 1.5,                         // y densidad mínima por 100 m
    minLongM: 30,                              // tramos más cortos no reciben sugerencia
    biciestacionamientos: ['object--bike-rack'], // clases que cuentan como biciestacionamiento
    destinosRadioM: 200,                       // m: distancia de «destinos cercanos» (biciestacionamientos incluidos)
    biciMin: 1,                                // biciestacionamientos mínimos a esa distancia
    velRadioM: 40,                             // m: señales de límite de velocidad a esta distancia de la línea del tramo
    velBajo: 30, velAlto: 50,                  // cortes de las opciones de velocidad (km/h)
    velBajoInclusivo: true                    // false: «Menor a 30» es < 30 (una señal de 30 km/h cae en «Entre 30 y 50»); true: ≤ 30
  },

  // Destinos cercanos para la evaluación (hospitales, escuelas, comercios, parques, biciestacionamientos). Solo en ?admin.
  // La distancia es datosMapillary.destinosRadioM (200 m). Fuentes: OpenStreetMap (Overpass, sin token), DENUE de INEGI y
  // los biciestacionamientos de Mapillary. Un destino se sugiere si alguna fuente lo encuentra; no encontrarlo no se sugiere.
  // denueToken: token gratuito de INEGI (https://www.inegi.org.mx/app/api/denue/v1/tokenVerify.aspx). Vacío = DENUE no se consulta.
  // OJO: este archivo es público; cualquiera que lo abra verá el token (el de DENUE es gratuito y solo de consulta).
  datosDestinos: {
    denueToken: '39e4861d-4e74-42f4-bf28-eb61ef92c4a2',
    // Se pueden ajustar las reglas; si se quitan, se usan las de evaluador.js.
    // osm: por destino, pares [clave, expresión regular del valor]; denue: prefijos del código SCIAN.
    // overpass: servidores de OpenStreetMap, en orden.
    overpass: ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter']
  },

  // Filtros predefinidos del panel lateral (se activan y desactivan con una casilla).
  // Todos incluyen a todos los usuarios y organizaciones de arriba; solo cambia el rango de fechas.
  // titulo: texto que se muestra. desde / hasta: 'AAAA-MM-DD' (vacío = sin límite).
  // activo: false = el filtro inicia desactivado al abrir la página (si se omite, inicia activado).
  // El mapa muestra los levantamientos que caigan en alguno de los filtros activados.
  filtros: [
    { titulo: '2022-2024', desde: '2022-01-01', hasta: '2024-12-31', activo: false },
    { titulo: '2025-2027', desde: '2025-01-01', hasta: '2027-12-31', activo: true }
  ]
};
