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
  "understanding-the-mj-hierarchy": {
    title: "Entendiendo la Jerarquía de Michael Jordan",
    excerpt: "Qué significan los cuatro niveles, por qué ayuda un mapa de 378 tarjetas y cómo usarlo para armar una colección enfocada.",
    body: [
      "El universo de tarjetas de Michael Jordan es enorme y, para quien empieza, desconcertante. La jerarquía organiza unas ~378 de las tarjetas de MJ más importantes en cuatro niveles —desde los grails inalcanzables hasta la base fundamental— para que veas cómo encaja todo.",
      "El Nivel 1 (La Cima) reúne las tarjetas más raras y emblemáticas: paralelos de numeración baja, inserts casi 1/1 y las tarjetas que definen el pasatiempo. El Nivel 2 abarca los clásicos de gama alta: inserts difíciles, paralelos premium y autógrafos clave. El Nivel 3 son los favoritos de los coleccionistas: reconocibles, alcanzables, queridos. El Nivel 4 es la amplia base de inserts, paralelos y tarjetas base que sostienen cualquier colección.",
      "Con el rastreador, marca cada copia que tienes con su grado y condición, sigue el valor de mercado estimado y en vivo (precio pedido en eBay) y mira cómo sube tu progreso nivel por nivel. Crea una lista de deseos con precios objetivo y verás cuándo una tarjeta que persigues aparece a tu precio o por debajo.",
      "La clasificación en niveles es editorial, no dogma: es un mapa para priorizar. El crédito por el concepto original de la Jerarquía de Michael Jordan es de Cajun Cardboard; este rastreador es una herramienta independiente para recorrerla.",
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
};

export const GUIDE_SLUGS_ES = Object.keys(GUIDES_ES);
