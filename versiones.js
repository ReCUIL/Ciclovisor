// Historial de versiones del Ciclovisor. Es lo que muestra la ventana «Cambios realizados» al pulsar la versión del pie del panel.
//
// Para publicar una versión nueva: copia un bloque, pégalo AL PRINCIPIO de la lista (la primera es la más reciente) y cambia sus datos.
// La etiqueta del pie («Versión X.Y.Z») y el título de la ventana salen automáticamente de la primera.
//
//   version  texto, por ejemplo '1.2.0' (obligatorio)
//   fecha    texto libre, por ejemplo 'enero de 2027' (opcional)
//   titulo   nombre corto de la versión; aparece en el título de la ventana cuando es la más reciente (opcional)
//   resumen  párrafo breve debajo del encabezado (opcional)
//   cambios  lista de apartados: { seccion: 'Nombre', items: ['cambio 1', 'cambio 2'] } (opcional)
//   nota     párrafo final de la versión (opcional)
//
// Criterio sugerido (versionado semántico): 1.0.1 corrige errores; 1.1.0 agrega funciones sin romper lo anterior;
// 2.0.0 cambia o quita algo de forma incompatible.
// Si este archivo no existe o está vacío, se usan «version» y «ventanaVersion» de config.js.
window.VISOR_VERSIONES = [
  {
    version: '1.1.0',
    fecha: 'diciembre de 2026',
    titulo: 'Ciudades y reparto de evaluaciones',
    cambios: [
      {
        seccion: 'Ciudades y ubicación',
        items: [
          'Las ciudades del menú ahora pueden definirse a mano en la configuración, con país, ciudad, centro, zoom y filtros de fechas iniciales. Se combinan con las detectadas automáticamente sin repetirse, y todo el menú se ordena por país y ciudad.',
          'Al elegir una ciudad se aplican su zoom y sus filtros iniciales; después se pueden cambiar libremente.',
          'Si la ubicación del visitante cae dentro de una ciudad del menú, se selecciona esa ciudad. «Mi ubicación (aproximada)» solo aparece fuera de ellas.',
          'Se quitó la ciudad principal fija del menú: ya no aparece León duplicada y la detección automática incluye todas las ciudades.'
        ]
      },
      {
        seccion: 'Administración de evaluaciones',
        items: [
          'Reparto entre personas evaluadoras: asignación de tramos uno por uno o con una zona dibujada en el mapa, y descarga de un paquete por persona.',
          'Combinación de los paquetes devueltos en una sola evaluación, con resumen y avisos de traslapes, tramos sin entregar y tramos ajenos.',
          '«Generar tramos» ahora usa siempre el área visible del mapa y genera solo lo que está dentro de ella, sin necesidad de abrir otra evaluación antes. Se quitó el menú de zonas.',
          '«Descargar tramos.js» en Video mapeos guarda el archivo como evaluacion.js; «Descargar evaluacion.js» en Evaluación usa el nombre de la evaluación elegida.',
          'Se quitó «Probar datos automáticos»; las sugerencias en la ficha del tramo se mantienen.'
        ]
      }
    ],
    nota: 'Los archivos de evaluación de la versión 1.0.0 siguen funcionando sin cambios.'
  },
  {
    version: '1.0.0',
    fecha: 'diciembre de 2026',
    titulo: 'Primera edición',
    resumen: 'Primera edición pública del Ciclovisor.',
    cambios: [
      {
        seccion: 'Video mapeos',
        items: [
          'Visor de los levantamientos en video de Mapillary de los usuarios y organizaciones de la red.',
          'Filtros predefinidos por rango de fechas y fechas personalizadas.',
          'Conteo de kilómetros mapeados, sin contar dos veces los tramos empalmados.',
          'Descarga de los levantamientos en CSV y GeoJSON.'
        ]
      },
      {
        seccion: 'Evaluación de ciclovías',
        items: [
          'Primera evaluación de la red ciclista de León, con tramos calificados según la metodología adaptada del manual de Mapasin y Estrategia Misión Cero.',
          'Clasificación de los tramos por puntaje, con sus estados: no evaluable, en proceso, fuera de evaluación y sin clasificar.',
          'Ficha de cada tramo con su puntaje por categoría (seguridad vial, usabilidad y confort).',
          'Descarga de la evaluación en CSV y GeoJSON, con los datos de la ficha de cada tramo.',
          'Ventana de metodología con los criterios del manual, las modificaciones hechas y los criterios de la persona evaluadora.'
        ]
      }
    ]
  }
];
