// Spanish editions of selected guides (data/guides.ts). Only the words are translated: the
// slug, date and live card list always come from the English guide, so the two can't drift on
// facts. tests/i18n.test.ts checks that every number in the English text appears in the Spanish
// one. Written to be read by a native speaker before it is widely promoted.
export type GuideEs = {
  title: string;
  excerpt: string;
  body: string[];
  /** Heading for the guide's live card block, if the English guide has one. */
  cardHeading?: string;
};

export const GUIDES_ES: Record<string, GuideEs> = {
  "whats-new-december-2026": {
    "title": "Novedades en Coqui Cardboard: diciembre 2026",
    "excerpt": "Una jerarquía de Tom Brady, la jerarquía Mamba renovada, revisión semanal de precios, comparación lado a lado y una forma nueva de decirnos qué falta.",
    "body": [
      "Este mes cambiaron muchas cosas. Esto es lo que ya puedes usar.",
      "## Una jerarquía para Tom Brady",
      "99 tarjetas en cuatro niveles, armada igual que las jerarquías de Jordan y Mamba. Cada tarjeta tiene foto y página propia, y puedes marcar las que tienes o las que buscas.",
      "## La jerarquía Mamba, renovada",
      "La jerarquía de Kobe se reordenó según las ventas en PSA 10, se añadieron 22 tarjetas de alto valor y se corrigieron nueve números de tarjetas base. No incluye autógrafos ni ejemplares únicos.",
      "## Precios revisados cada semana",
      "Cada tarjeta de las jerarquías, además de las bóvedas de Clemente y Killebrew, se revisa ahora contra los precios pedidos en eBay aproximadamente una vez por semana. Algunas todavía no muestran precio porque hay muy pocos anuncios que coincidan para dar uno honesto. Las bóvedas de Jordan y Kobe no están en el calendario semanal, así que conservan el último precio registrado.",
      "## Mejores herramientas para tu colección",
      "Puedes comparar dos o tres tarjetas lado a lado, seguir listas de sets con tu progreso en cada una, importar y exportar tu colección en un archivo CSV y ganar niveles y trofeos a medida que crece tu bóveda. Las páginas de las tarjetas ahora muestran la tendencia del precio y hace cuánto se revisó.",
      "## Más español",
      "Ya hay una portada en español y varias guías se pueden leer en español.",
      "## Dinos qué falta",
      "Hay un nuevo buzón de comentarios. Escribe tu comentario, inicia sesión y nos llega. Si una tarjeta está mal, una foto no corresponde o falta un jugador, esa es la forma más rápida de avisarnos. Nuestros correos también tienen un diseño nuevo, y puedes detenerlos todos desde cualquier página para darte de baja."
    ]
  },
  "introducing-the-brady-hierarchy": {
    "title": "Llega la Jerarquía de Brady: 99 tarjetas de Tom Brady en cuatro niveles",
    "excerpt": "De los grails a la base de la sexta ronda: cómo ordenamos las tarjetas más importantes de Tom Brady y qué dejamos fuera.",
    "cardHeading": "Las 16 tarjetas del Nivel 1",
    "body": [
      "Tom Brady tiene una cantidad enorme de tarjetas y no había una jerarquía publicada para ordenarlas. Así que armamos una: 99 tarjetas, desde su año de novato en 2000 hasta 2021, en cuatro niveles.",
      "## Los cuatro niveles",
      "El Nivel 1, The GOAT, reúne 16 grails cuyas copias en el grado más alto se venden por unos $25,000 o más. El Nivel 2, Seven Rings, reúne 24 paralelos de novato premium e inserts clave de unos $5,000 a $25,000. El Nivel 3, Patriot Way, reúne 22 favoritos de coleccionistas de unos $1,000 a $5,000. El Nivel 4, Sixth Round, reúne 37 tarjetas alcanzables pero esenciales, con un nombre que recuerda que fue la selección 199 del sorteo.",
      "## Qué quedó fuera",
      "Sin autógrafos, así que no está la Rookie Ticket de Playoff Contenders. Sin ejemplares únicos. Las tarjetas numeradas entran siempre que exista más de una copia, y 28 tarjetas de la lista son numeradas.",
      "## Cómo las ordenamos",
      "Los niveles siguen las últimas ventas en PSA 10 registradas por Card Ladder, revisadas el 29 de diciembre de 2026, junto con listas de expertos publicadas. Algunas tarjetas no tenían una venta verificada y se ubicaron según su tiraje y el lugar que les dan esas listas. Los rangos en dólares describen ventas en el grado más alto, no lo que vale una copia sin graduar.",
      "Ordenar es cuestión de criterio. Si crees que una tarjeta está en el nivel equivocado, o que falta una, envíanos un comentario."
    ]
  },
  "tom-brady-rookie-cards": {
    "title": "Las tarjetas de novato de Tom Brady: las 34 del 2000 en nuestra jerarquía",
    "excerpt": "Ocho grails, diez de élite y dieciséis más fáciles de alcanzar. Cómo se reparte el año de novato 2000 entre los niveles.",
    "cardHeading": "Las ocho tarjetas de novato del Nivel 1",
    "body": [
      "Todas las tarjetas de novato de la Jerarquía de Brady son del 2000, y son 34. Es cerca de un tercio de toda la lista.",
      "## Cómo se reparten",
      "Ocho están en el Nivel 1, diez en el Nivel 2, doce en el Nivel 3 y cuatro en el Nivel 4. Las ocho de arriba aparecen abajo. La mayoría son paralelos de tiraje bajo o tarjetas numeradas, encabezadas por la 2000 Bowman Chrome Refractor #236.",
      "## Por dónde empezar",
      "No necesitas un grail para tener una tarjeta de novato de Brady. El Nivel 3 incluye tarjetas de Pacific, SkyBox, Fleer y Ultra, y el Nivel 4 incluye la 2000 Score #316. Revisa el número de la tarjeta y cualquier diferencia de brillo o color antes de comprar, porque un paralelo y su tarjeta base pueden verse muy parecidos en la foto de un anuncio.",
      "## Sin graduar o graduada",
      "Los rangos de los niveles salen de ventas en PSA 10. Una copia sin graduar o de grado menor de la misma tarjeta suele venderse por mucho menos, así que anota el grado cuando añadas una copia a tu colección."
    ]
  },
  "understanding-the-mj-hierarchy": {
    title: "Entendiendo la Jerarquía de Michael Jordan",
    excerpt: "Qué significan los cuatro niveles, por qué ayuda un mapa de 378 tarjetas y cómo usarlo para armar una colección enfocada.",
    body: [
      "El universo de tarjetas de Michael Jordan es enorme y, para quien empieza, desconcertante. La jerarquía organiza 378 de las tarjetas de MJ más importantes en cuatro niveles —desde los grails inalcanzables hasta la base fundamental— para que veas cómo encaja todo.",
      "## ¿Qué es la jerarquía de Michael Jordan?",
      "Es un mapa ordenado, no una guía de precios. En lugar de tratar todas las tarjetas de Jordan como iguales, clasifica las que importan en niveles según su rareza e importancia, para que un coleccionista responda rápido dos preguntas: ¿qué tarjetas definen el pasatiempo?, ¿y cuáles debo buscar primero? El concepto original es de Cajun Cardboard; este rastreador es una herramienta independiente para recorrerlo.",
      "## Los cuatro niveles de un vistazo",
      "El Nivel 1 (La Cima) tiene 27 tarjetas, el Nivel 2 (Élite) tiene 54, el Nivel 3 (Núcleo) tiene 81 y el Nivel 4 (Base) tiene 216 — 378 en total. La pirámide es deliberada: cuanto más alto el nivel, menos tarjetas y más difícil encontrar cada una.",
      "## Nivel 1: La Cima (27 tarjetas)",
      "Las tarjetas más raras y emblemáticas: paralelos de numeración baja, inserts casi 1/1 y las tarjetas que definen el pasatiempo. La mayoría de los coleccionistas persigue un puñado de estas durante años. Puedes ver la lista completa en nuestra guía de todas las tarjetas del Nivel 1 de Jordan (en inglés).",
      "## Nivel 2: Élite (54 tarjetas)",
      "Los clásicos de gama alta: inserts difíciles, paralelos premium y autógrafos clave. Están al alcance de un coleccionista serio con paciencia y presupuesto.",
      "## Nivel 3: Núcleo (81 tarjetas)",
      "Los favoritos de los coleccionistas: reconocibles, alcanzables y queridos. Aquí es donde muchas colecciones toman personalidad.",
      "## Nivel 4: Base (216 tarjetas)",
      "La amplia base de inserts, paralelos y tarjetas base que sostienen cualquier colección. Es el nivel más grande y el más fácil para empezar, y completarlo es un verdadero logro.",
      "## Cómo usar la jerarquía para armar una colección",
      "Elige el nivel que se ajuste a tu presupuesto y avanza por él. Marca cada copia que tienes con su grado y condición, sigue el valor de mercado estimado y en vivo (precio pedido en eBay) y mira cómo sube tu progreso nivel por nivel. Crea una lista de deseos con precios objetivo y verás cuándo una tarjeta que persigues aparece a tu precio o por debajo.",
      "## En qué se diferencia este rastreador de la jerarquía original",
      "La jerarquía original es la idea: qué tarjetas importan y en qué orden. Coqui Cardboard añade las herramientas alrededor: seguimiento por copia con grados, precios de eBay en vivo, historial de precios, listas de deseos con precios objetivo, listas de sets con progreso y perfiles de colección para compartir. Cada tarjeta de la jerarquía tiene su propia página.",
      "La clasificación en niveles es editorial, no dogma: es un mapa para priorizar. El crédito por el concepto original de la Jerarquía de Michael Jordan es de Cajun Cardboard.",
    ],
  },
  "raw-vs-graded": {
    title: "Sin graduar vs. graduada: cómo registrar tus copias correctamente",
    excerpt: "Por qué conviene registrar cada copia física por separado, y cómo afecta el grado al valor.",
    body: [
      "Una misma línea de tarjeta puede representar cosas muy distintas: una copia sin graduar (raw), un PSA 10, un BGS 9.5. En el rastreador, cada copia física es su propio registro, así que puedes tener la misma tarjeta varias veces en distintos grados y cantidades.",
      "El grado cambia el valor de forma drástica: un PSA 10 de un insert clave puede valer muchas veces más que su versión sin graduar. El rastreador valora cada registro según su grado y, si no hay dato, usa el precio de la copia sin graduar y luego una estimación del catálogo, de modo que el total de tu colección refleje lo que realmente tienes.",
      "Cuando anotas cuánto pagaste, el panel de la colección muestra tu costo base y la ganancia o pérdida no realizada frente al valor actual. Es la forma honesta de ver cómo le va a tu colección.",
    ],
  },
  "roberto-clemente-topps-run": {
    title: "Roberto Clemente en Topps, 1955–1973: todas las tarjetas del set principal y los años en que fue «Bob»",
    excerpt: "Una tarjeta Topps al año durante diecinueve años, y en trece de ellos el nombre en el frente no es el que él usaba.",
    cardHeading: "Todas las tarjetas del set principal de Topps de Clemente, 1955–1973",
    body: [
      "El Clemente Vault reúne 256 tarjetas emitidas durante su carrera como jugador, desde la tarjeta de novato Topps de 1955 hasta el set de 1973, que salió después de su muerte. La columna vertebral de esa lista es Topps: una tarjeta base del set principal cada año, diecinueve seguidas, desde la 1955 #164 hasta la 1973 #50. Dos años tienen variantes que los coleccionistas tratan como tarjetas distintas —la 1956 #33 con reverso gris o blanco, y la 1958 #52 con el nombre del equipo en letras blancas o amarillas—, así que la serie completa suma 21 tarjetas.",
      "Si lees los frentes en orden, el nombre cambia. Las tarjetas de 1955 y 1956 dicen Roberto Clemente. De 1957 a 1969, todas las tarjetas del set principal de Topps lo llaman Bob. Roberto vuelve en 1970, en la #350, y se queda en las últimas cuatro tarjetas. Él era Roberto Clemente, de Carolina, Puerto Rico, y durante trece años su propia tarjeta principal decía otra cosa.",
      "El vault deja claro de quién era esa costumbre. Entre 1957 y 1969, las tarjetas Topps del vault dicen Bob 51 veces y Roberto 19. Bazooka, la marca de chicle de la propia Topps, dice Bob en las 18 tarjetas que tiene, y O-Pee-Chee, que imprimía los diseños de Topps en Canadá, en 7 de 8. Las emisiones de equipos y regionales van en sentido contrario: todos los paquetes de fotos de Jay Publishing, las tarjetas de Kahn's Wieners y las emisiones de Sportservice, KDKA y Dexter Press de esos años lo llaman Roberto, y los cereales Post lo hacen en 10 de sus 12. El nombre en la tarjeta dependía, sobre todo, de quién la imprimía.",
      "El vault no es solo Topps. Aparecen emisiones de equipos de Pittsburgh, paquetes de fotos de Jay Publishing, Kahn's Wieners, paneles de cereal Post, cajas de Bazooka, Dexter Press y tarjetas de KDKA, y los años más movidos están al final de su carrera: 32 tarjetas de 1968, 27 de 1971 y 26 de 1972. Un set queda más cerca de casa. Los Stickers de la Liga de Invierno de Puerto Rico de 1972 incluyen nueve paneles de Clemente, del #198 al #206, emitidos para la liga en la que jugaba durante los inviernos.",
      "La Topps 1972 #309 es la última tarjeta del set principal emitida en vida de Clemente. Llegó a los 3000 hits el 30 de septiembre de 1972 y murió el 31 de diciembre de ese año en un accidente aéreo mientras llevaba ayuda a Nicaragua tras el terremoto. La Topps 1973 #50, que cierra la serie, se imprimió después.",
      "Una nota sobre lo que esta página no muestra. El vault registra todas las tarjetas de Clemente de sus días como jugador, pero muchas de las emisiones menos comunes —paquetes de fotos de equipo, fotos publicitarias, tatuajes y stickers— rara vez se negocian, y de algunas no hay ninguna copia con imagen que podamos conseguir. Esas tarjetas dicen «No recent sales yet» o muestran una imagen de relleno. Eso refleja lo pocas que sobreviven y cambian de manos, no un vacío que se resolvería buscando más.",
    ],
  },
  "harmon-killebrew-topps-run": {
    title: "Harmon Killebrew en Topps, 1955–1975: el set principal y ocho tarjetas de líderes de jonrones",
    excerpt: "Una tarjeta Topps casi todos los años durante dos décadas, un vacío en 1957 que dice dónde estaba, y las tarjetas de líderes que siguen su poder.",
    cardHeading: "Todas las tarjetas del set principal de Topps de Killebrew, 1955–1975",
    body: [
      "El Killebrew Vault reúne 252 tarjetas emitidas de 1955 a 1976. Topps suma 114 de ellas, y O-Pee-Chee, Post, Bazooka y los paquetes de fotos de Jay Publishing completan casi todo el resto. La columna vertebral es la serie del set principal: una tarjeta base de Topps cada año, desde la de novato 1955 #124 hasta la 1975 #640, con una sola excepción.",
      "Esa excepción es 1957. No existe una Topps de Killebrew de 1957. Su única tarjeta de 1957 en el vault es una emisión del equipo Chattanooga Lookouts, porque ahí pasó gran parte de esa temporada, en las menores. Regresa al set de Topps en 1958 con la #288 y ya no sale de él. Si contamos las dos variantes de la #164 de 1956, reverso gris y reverso blanco, la serie completa del set principal suma 21 tarjetas en 20 años. Una de ellas lleva una nota que importa a los coleccionistas: la 1963 #500 está marcada como short print.",
      "Las tarjetas más reveladoras son las que comparte. Killebrew lideró la Liga Americana en jonrones seis veces, y las tarjetas de Líderes de jonrones de la Liga Americana de Topps que hay en el vault lo incluyen en ocho temporadas distintas: 1961, 1962, 1963, 1964, 1966, 1967, 1969 y 1970. La temporada de 1969 también produjo la Topps 1975 #207, que lo une a Willie McCovey como los Jugadores Más Valiosos de las dos ligas. Leídas en orden, esas tarjetas de líderes son el resumen de su mejor época, impreso un año a la vez.",
      "El vault también muestra cómo la franquicia se mudó con él. Los primeros paquetes de fotos son emisiones de los Washington Senators, de Jay Publishing en 1959 y 1960. Desde 1961 el equipo fue los Minnesota Twins, y la cantidad de tarjetas sube con él: 26 tarjetas de 1962, 28 de 1968 y 26 de 1971, los tres años más movidos del vault.",
      "Una nota sobre lo que esta página no muestra. Muchas de las emisiones poco comunes —paquetes de fotos de equipos, cajas de fósforos, estampillas y premios promocionales— rara vez se negocian, así que dicen «No recent sales yet» o muestran una imagen de relleno. Eso refleja lo pocas veces que cambian de manos, no un vacío que se resolvería buscando más.",
    ],
  },
  "black-mamba-tier-kobe-grails": {
    title: "El nivel Black Mamba: los 22 grails de Kobe Bryant, y por qué diez vienen de su temporada de novato",
    excerpt: "La cima de la Jerarquía Mamba es su año de novato, los inserts premium que le siguieron y unos pocos Prizm Gold modernos.",
    cardHeading: "Las 22 tarjetas Black Mamba",
    body: [
      "La Jerarquía Mamba ordena 163 tarjetas de Kobe Bryant en cuatro niveles: 22 en Black Mamba, 54 en Mamba Mentality, 53 en Purple & Gold y 34 en Foundation. No hay una jerarquía de Kobe publicada que seguir, así que esta es una selección propia, construida como la Jerarquía de Michael Jordan: sin autógrafos, sin tarjetas únicas, y con niveles definidos por lo que realmente se pagan las copias PSA 10. Los niveles son una decisión de criterio. Los patrones dentro de ellos no lo son.",
      "Diez de las 22 tarjetas Black Mamba son de una sola temporada, 1996–97, su año de novato. La lista parece un recorrido por los productos premium de la época: la Topps Chrome Refractor #138, la Bowman's Best Atomic Refractor, la Finest Bronze Refractor y la Gold Refractor, la Flair Showcase Legacy Collection Row 0, la SkyBox Z-Force Zebut Z-peat, la Ultra Gold Medallion y Platinum Medallion, la SkyBox Premium Star Rubies y la E-X2000 Credentials.",
      "Ocho más vienen de las dos temporadas siguientes, cuando se impuso la numeración en serie. De 1997–98 hay seis: tres paralelas Metal Universe Precious Metal Gems, numeradas /10, /90 y /50 para la versión Championship, las E-X2001 Essential Credentials Now a /8 y Future a /73, y la E-X2001 Jambalaya. De 1998–99 hay dos: la SkyBox Molten Metal Fusion Titanium a /40 y la SkyBox Thunder Noyz Boyz.",
      "Las últimas cuatro son modernas: la Topps Chrome Gold Refractor de 2008–09 a /50, las paralelas Panini Prizm Gold de 2013–14 y 2015–16, cada una numerada a /10, y la Panini Kaboom! Gold de 2018 a /10. Casi nada queda entre 1999 y 2008, las temporadas que incluyen sus cinco campeonatos. El mismo peso se repite en toda la jerarquía: 86 de sus 163 tarjetas son de 1996. La cima del mercado de Kobe son sus tres primeras temporadas, no los años en que ganaba títulos.",
      "Es lo opuesto al panorama de Jordan. El nivel superior de la Jerarquía de MJ se concentra en 1996–98, cerca del final de su carrera, cuando la numeración en serie y los inserts de tirada corta se impusieron. La temporada de novato de Kobe cayó justo en esa misma ventana. Sus primeras tarjetas se imprimieron en pleno auge de los inserts premium, y la jerarquía lo refleja.",
    ],
  },
  "every-tier-1-jordan-card": {
    title: "Todas las tarjetas del Nivel 1 de Michael Jordan, y qué significa realmente el Nivel 1",
    excerpt: "Las 27 tarjetas del nivel superior, y por qué 25 de ellas vienen de solo tres años.",
    cardHeading: "Las 27 tarjetas del Nivel 1",
    body: [
      "El Nivel 1, La Cima, reúne 27 tarjetas. Si miras cuándo se imprimieron, algo salta a la vista: 25 de las 27 son de 1996, 1997 o 1998, y 15 son solo de 1997. La cima del mundo de las tarjetas de Michael Jordan no está repartida a lo largo de su carrera. Se concentra casi por completo en una ventana de tres años cerca del final.",
      "Esa ventana es la era de los inserts premium. La numeración en serie se volvió común, los fabricantes empezaron a imprimir paralelos de tirada deliberadamente diminuta y se inventó, más o menos como la conocemos hoy, la tarjeta que todos persiguen. Veintitrés de estas 27 tarjetas llevan una tirada indicada, desde /150 hasta la NBA Hoops Starting Five #23 de 1998 a /5. La escasez dejó de ser un accidente de supervivencia y pasó a ser un número impreso en la tarjeta.",
      "Solo dos tarjetas escapan de esa ventana, y son las dos de novato: la Star #101 de 1984 y la Fleer #57 de 1986. Ninguna está numerada en serie. Se ganan su lugar de otra manera: son el comienzo, y de eso solo hay uno. Otras dos tarjetas están en la era pero no llevan tirada alguna, la Ultra Stars Gold #1 de 1997 y la E-X2001 Jambalaya #6 de 1997, ambas raras por la realidad de su producción y no por un número estampado.",
      "También se ve cómo se agrupan los sets. La Flair Showcase Legacy Collection de 1997 aporta cuatro tarjetas —las Rows 0 a 3, la escalera completa— y la edición de 1996 aporta tres más. En todo el nivel, 27 tarjetas vienen de 17 sets distintos, así que aproximadamente un tercio llega en grupo y no solo. Cuando un set aparece más de una vez aquí, suele ser porque el set mismo se diseñó como una persecución por niveles.",
      "Una nota honesta sobre el valor. Diez de estas 27 muestran hoy un precio pedido en vivo en eBay; el resto dice «No recent sales yet». Eso no es tanto un vacío del rastreador como un hecho sobre las tarjetas. El precio aquí solo cuenta anuncios que realmente coinciden con la tarjeta, y no valora un paralelo numerado con comparables de su versión base. Para una tarjeta con una tirada de 5, muchas veces no hay nada en el mercado con qué compararla. Un precio vacío suele decirte algo cierto sobre la escasez.",
      "La forma práctica de usar este nivel: tómalo como un mapa de cómo se ve el techo, no como una lista de compras. La mayoría de las colecciones nunca tendrán una PMG. Pero saber que la cima es un fenómeno de 1996–98 te dice dónde buscar cuando quieres una tarjeta que se sienta como lo más alto del pasatiempo, y los niveles de abajo completan la versión alcanzable de la misma historia.",
    ],
  },
};

export const GUIDE_SLUGS_ES = Object.keys(GUIDES_ES);
