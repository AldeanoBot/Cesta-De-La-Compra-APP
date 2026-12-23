export interface EmojiCategoryGroup {
  label: string;
  emojis: string[];
}

export const POPULAR_PRODUCT_EMOJIS: EmojiCategoryGroup[] = [
  {
    label: 'Deporte y Gym',
    emojis: ['🏋️', '🪢', '🧘', '➰', '🚲', '⚽', '🏀', '🎾', '👟', '🎒', '💪', '⌚'],
  },
  {
    label: 'Hogar y Limpieza',
    emojis: ['🧹', '🧽', '🧺', '🪣', '🧻', '🧴', '🪥', '💡', '🔋', '🔌', '🔧', '🔨', '✂️', '🗑️', '🕯️', '🪴'],
  },
  {
    label: 'Salud, Bebé y Mascotas',
    emojis: ['💊', '🩹', '🌡️', '👶', '🍼', '🐶', '🐱', '🦴', '🐠'],
  },
  {
    label: 'Oficina, Tech y Ropa',
    emojis: ['📓', '📚', '✏️', '📱', '🎧', '👕', '👖', '🧦', '☂️', '🔑'],
  },
  {
    label: 'Comida y Bebida',
    emojis: ['🥔', '🍅', '🥕', '🧅', '🍎', '🍌', '🍊', '🍓', '🥑', '🥖', '🥐', '🧀', '🥚', '🥛', '🥩', '🍗', '🐟', '🍝', '🍚', '🥫', '🫒', '☕', '🍺', '🍷', '💧', '🍫', '🍪'],
  },
];

// Detects any normal Unicode emoji typed directly by the user (supports ZWJ & variation selectors)
const EXPLICIT_EMOJI_REGEX =
  /(\p{Extended_Pictographic}(?:\uFE0F|\u200D\p{Extended_Pictographic})*)/u;

export function extractExplicitEmoji(text: string): string | null {
  if (!text) return null;
  const match = text.match(EXPLICIT_EMOJI_REGEX);
  return match ? match[1] : null;
}

function normalizeEmojiLookup(input: string): string {
  return (input || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

const KEYWORD_EMOJI_RULES: Array<{ keywords: string[]; emoji: string }> = [
  // Sport, gym & fitness (requested: pesas, gomas elasticas, etc.)
  {
    keywords: [
      'pesa',
      'pesas',
      'mancuerna',
      'mancuernas',
      'kettlebell',
      'barra olimpica',
      'disco pesa',
      'dumbbell',
      'barbell',
      'gimnasio',
      'gym',
    ],
    emoji: '🏋️',
  },
  {
    keywords: [
      'goma elastica',
      'gomas elasticas',
      'banda elastica',
      'bandas elasticas',
      'cinta elastica',
      'resistencia',
      'tensor',
      'banda fitness',
      'trx',
      'elastic band',
    ],
    emoji: '🪢',
  },
  {
    keywords: ['esterilla', 'colchoneta', 'yoga', 'pilates', 'mat'],
    emoji: '🧘',
  },
  {
    keywords: ['comba', 'cuerda saltar', 'jump rope', 'soga'],
    emoji: '➰',
  },
  {
    keywords: ['proteina', 'creatina', 'aminoacido', 'whey', 'preentreno', 'musculo'],
    emoji: '💪',
  },
  {
    keywords: ['bici', 'bicicleta', 'casco bici', 'ciclismo', 'patinete'],
    emoji: '🚲',
  },
  {
    keywords: ['balon', 'pelota futbol', 'futbol'],
    emoji: '⚽',
  },
  {
    keywords: ['baloncesto', 'basket'],
    emoji: '🏀',
  },
  {
    keywords: ['tenis', 'padel', 'raqueta', 'pala padel', 'pelota tenis'],
    emoji: '🎾',
  },
  {
    keywords: ['natacion', 'bañador', 'gorro piscina', 'gafas agua'],
    emoji: '🏊',
  },
  {
    keywords: ['zapatilla', 'zapatillas', 'deportivas', 'running'],
    emoji: '👟',
  },
  {
    keywords: ['mochila', 'bolsa deporte', 'macuto'],
    emoji: '🎒',
  },
  {
    keywords: ['calcetin', 'calcetines', 'media', 'medias'],
    emoji: '🧦',
  },

  // Domestic, cleaning, hardware & household
  {
    keywords: ['detergente', 'suavizante', 'lavadora', 'quitamanchas', 'cesta ropa', 'colada'],
    emoji: '🧺',
  },
  {
    keywords: ['estropajo', 'esponja', 'nanas', 'lavavajillas', 'fairy', 'pastilla lavavajillas', 'fregaplatos'],
    emoji: '🧽',
  },
  {
    keywords: ['escoba', 'fregona', 'recogedor', 'mopa', 'plumero', 'aspiradora'],
    emoji: '🧹',
  },
  {
    keywords: ['cubo fregona', 'cubo agua', 'barreno', 'cubo'],
    emoji: '🪣',
  },
  {
    keywords: ['papel higienico', 'papel cocina', 'servilleta', 'panuelo', 'kleenex', 'rollo papel', 'wc'],
    emoji: '🧻',
  },
  {
    keywords: [
      'champu',
      'gel ducha',
      'jabon',
      'acondicionador',
      'mascarilla pelo',
      'crema hidratante',
      'protector solar',
      'colonia',
      'perfume',
      'desodorante',
      'locion',
      'pegamento',
      'superglue',
      'silicona',
      'lejia',
      'amoniaco',
      'limpiacristales',
      'multiusos',
    ],
    emoji: '🧴',
  },
  {
    keywords: ['cepillo dientes', 'pasta dientes', 'dentifrico', 'enjuague bucal', 'hilo dental'],
    emoji: '🪥',
  },
  {
    keywords: ['cuchilla', 'maquinilla', 'espuma afeitar', 'afeitado'],
    emoji: '🪒',
  },
  {
    keywords: ['bombilla', 'foco', 'lampara', 'led', 'luz'],
    emoji: '💡',
  },
  {
    keywords: ['pila', 'pilas', 'bateria', 'powerbank'],
    emoji: '🔋',
  },
  {
    keywords: ['cable', 'cargador', 'enchufe', 'regleta', 'adaptador', 'usb', 'hdmi'],
    emoji: '🔌',
  },
  {
    keywords: ['destornillador', 'llave inglesa', 'alicate', 'herramienta', 'llave fija'],
    emoji: '🔧',
  },
  {
    keywords: ['martillo', 'maza'],
    emoji: '🔨',
  },
  {
    keywords: ['tornillo', 'tuerca', 'clavo', 'taco', 'arandela'],
    emoji: '🔩',
  },
  {
    keywords: ['sierra', 'serrucho'],
    emoji: '🪚',
  },
  {
    keywords: ['tijera', 'tijeras'],
    emoji: '✂️',
  },
  {
    keywords: ['candado', 'cerradura'],
    emoji: '🔒',
  },
  {
    keywords: ['llave', 'llavero'],
    emoji: '🔑',
  },
  {
    keywords: ['bolsa basura', 'basura', 'papelera'],
    emoji: '🗑️',
  },
  {
    keywords: ['vela', 'velas', 'incienso', 'ambientador'],
    emoji: '🕯️',
  },
  {
    keywords: ['linterna'],
    emoji: '🔦',
  },
  {
    keywords: ['cerilla', 'mechero', 'encendedor', 'carbon', 'lena', 'barbacoa'],
    emoji: '🔥',
  },
  {
    keywords: ['maceta', 'planta', 'semilla', 'tierra', 'sustrato', 'abono', 'cactus'],
    emoji: '🪴',
  },
  {
    keywords: ['flor', 'flores', 'ramo', 'rosa', 'tulipan'],
    emoji: '💐',
  },
  {
    keywords: ['sabana', 'almohada', 'edredon', 'funda nordica', 'colchon', 'manta'],
    emoji: '🛏️',
  },
  {
    keywords: ['toalla', 'alfombrilla bano', 'cortina ducha'],
    emoji: '🛁',
  },
  {
    keywords: ['sarten', 'plancha cocina'],
    emoji: '🍳',
  },
  {
    keywords: ['olla', 'cazo', 'cacerola', 'taper', 'tupper'],
    emoji: '🍲',
  },
  {
    keywords: ['cuchillo', 'tenedor', 'cuchara', 'cubierto'],
    emoji: '🍴',
  },
  {
    keywords: ['plato', 'vajilla', 'cuenco', 'bol'],
    emoji: '🍽️',
  },
  {
    keywords: ['despertador', 'reloj pared'],
    emoji: '⏰',
  },
  {
    keywords: ['paraguas', 'chubasquero'],
    emoji: '☂️',
  },
  {
    keywords: ['gafas sol', 'gafas', 'lentillas'],
    emoji: '👓',
  },
  {
    keywords: ['espejo'],
    emoji: '🪞',
  },

  // Stationery, electronics & clothing
  {
    keywords: ['cuaderno', 'libreta', 'agenda', 'bloc'],
    emoji: '📓',
  },
  {
    keywords: ['libro', 'novela', 'revista', 'diccionario'],
    emoji: '📚',
  },
  {
    keywords: ['lapiz', 'goma borrar', 'sacapuntas'],
    emoji: '✏️',
  },
  {
    keywords: ['boligrafo', 'boli', 'pluma'],
    emoji: '🖊️',
  },
  {
    keywords: ['rotulador', 'subrayador', 'pintura', 'cera'],
    emoji: '🖍️',
  },
  {
    keywords: ['carpeta', 'archivador', 'funda folio'],
    emoji: '📁',
  },
  {
    keywords: ['sobre', 'carta', 'postal'],
    emoji: '✉️',
  },
  {
    keywords: ['clip', 'grapa', 'grapadora'],
    emoji: '📎',
  },
  {
    keywords: ['regla', 'metro', 'cinta metrica'],
    emoji: '📏',
  },
  {
    keywords: ['movil', 'telefono', 'funda movil', 'protector pantalla'],
    emoji: '📱',
  },
  {
    keywords: ['auricular', 'auriculares', 'cascos', 'altavoz'],
    emoji: '🎧',
  },
  {
    keywords: ['teclado'],
    emoji: '⌨️',
  },
  {
    keywords: ['raton', 'alfombrilla'],
    emoji: '🖱️',
  },
  {
    keywords: ['impresora', 'cartucho tinta', 'toner', 'folio', 'papel a4'],
    emoji: '🖨️',
  },
  {
    keywords: ['camiseta', 'polo', 'top'],
    emoji: '👕',
  },
  {
    keywords: ['camisa', 'corbata'],
    emoji: '👔',
  },
  {
    keywords: ['pantalon', 'vaquero', 'jeans', 'short'],
    emoji: '👖',
  },
  {
    keywords: ['vestido', 'falda'],
    emoji: '👗',
  },
  {
    keywords: ['abrigo', 'chaqueta', 'sudadera', 'jersey', 'cazadora'],
    emoji: '🧥',
  },
  {
    keywords: ['gorra'],
    emoji: '🧢',
  },
  {
    keywords: ['guante', 'guantes'],
    emoji: '🧤',
  },
  {
    keywords: ['bufanda', 'panuelo cuello'],
    emoji: '🧣',
  },
  {
    keywords: ['bolso', 'cartera', 'monedero'],
    emoji: '👜',
  },

  // Pharmacy, baby & pets
  {
    keywords: [
      'ibuprofeno',
      'paracetamol',
      'aspirina',
      'pastilla',
      'medicamento',
      'vitamina',
      'magnesio',
      'melatonina',
      'jarabe',
      'suero',
      'farmacia',
      'capsula',
      'omeprazol',
      'antibiotico',
      'antihistaminico',
    ],
    emoji: '💊',
  },
  {
    keywords: ['tirita', 'venda', 'gasa', 'esparadrapo', 'betadine', 'alcohol sanitario', 'agua oxigenada', 'botiquin'],
    emoji: '🩹',
  },
  {
    keywords: ['termometro'],
    emoji: '🌡️',
  },
  {
    keywords: ['mascarilla quirurgica', 'ffp2'],
    emoji: '😷',
  },
  {
    keywords: ['panal', 'panales', 'toallitas bebe', 'chupete', 'bebe'],
    emoji: '👶',
  },
  {
    keywords: ['biberon', 'potito', 'papilla', 'leche infantil'],
    emoji: '🍼',
  },
  {
    keywords: ['perro', 'pienso perro', 'collar perro', 'correa perro'],
    emoji: '🐶',
  },
  {
    keywords: ['gato', 'arena gato', 'pienso gato'],
    emoji: '🐱',
  },
  {
    keywords: ['hueso', 'snack perro'],
    emoji: '🦴',
  },
  {
    keywords: ['comida pez', 'pecera'],
    emoji: '🐠',
  },

  // Fresh produce & fruit
  { keywords: ['patata', 'patatas', 'potato'], emoji: '🥔' },
  { keywords: ['boniato', 'batata'], emoji: '🍠' },
  { keywords: ['tomate', 'tomates', 'cherry'], emoji: '🍅' },
  { keywords: ['zanahoria', 'zanahorias'], emoji: '🥕' },
  { keywords: ['cebolla', 'cebollas', 'puerro'], emoji: '🧅' },
  { keywords: ['ajo', 'ajos'], emoji: '🧄' },
  { keywords: ['lechuga', 'espinaca', 'acelga', 'rucula', 'canonigo', 'col', 'repollo', 'verdura'], emoji: '🥬' },
  { keywords: ['brocoli', 'coliflor'], emoji: '🥦' },
  { keywords: ['pepino', 'calabacin'], emoji: '🥒' },
  { keywords: ['pimiento', 'pimientos'], emoji: '🫑' },
  { keywords: ['guindilla', 'chile', 'jalapeno', 'cayena'], emoji: '🌶️' },
  { keywords: ['maiz', 'mazorca'], emoji: '🌽' },
  { keywords: ['berenjena'], emoji: '🍆' },
  { keywords: ['aguacate', 'guacamole'], emoji: '🥑' },
  { keywords: ['champinon', 'seta', 'setas', 'boletus'], emoji: '🍄' },
  { keywords: ['manzana verde'], emoji: '🍏' },
  { keywords: ['manzana', 'manzanas'], emoji: '🍎' },
  { keywords: ['pera', 'peras'], emoji: '🍐' },
  { keywords: ['platano', 'platanos', 'banana'], emoji: '🍌' },
  { keywords: ['naranja', 'mandarina', 'clementina'], emoji: '🍊' },
  { keywords: ['limon', 'limones', 'lima'], emoji: '🍋' },
  { keywords: ['fresa', 'fresas', 'freson'], emoji: '🍓' },
  { keywords: ['arandano', 'arandanos', 'mora', 'frambuesa'], emoji: '🫐' },
  { keywords: ['uva', 'uvas'], emoji: '🍇' },
  { keywords: ['sandia'], emoji: '🍉' },
  { keywords: ['melon'], emoji: '🍈' },
  { keywords: ['cereza', 'cerezas', 'picota'], emoji: '🍒' },
  { keywords: ['melocoton', 'albaricoque', 'nectarina'], emoji: '🍑' },
  { keywords: ['mango', 'papaya'], emoji: '🥭' },
  { keywords: ['pina'], emoji: '🍍' },
  { keywords: ['coco'], emoji: '🥥' },
  { keywords: ['kiwi'], emoji: '🥝' },
  { keywords: ['cacahuete', 'almendra', 'nuez', 'nueces', 'pistacho', 'anacardo', 'avellana', 'fruto seco'], emoji: '🥜' },
  { keywords: ['aceite', 'aceituna', 'oliva'], emoji: '🫒' },

  // Bakery, dairy, meat, fish & pantry
  { keywords: ['croissant', 'napolitana', 'bollo', 'ensaimada', 'magdalena dulce'], emoji: '🥐' },
  { keywords: ['baguette', 'barra pan', 'pistola'], emoji: '🥖' },
  { keywords: ['pan molde', 'pan', 'tostada', 'picatoste'], emoji: '🍞' },
  { keywords: ['tortita', 'crepe'], emoji: '🥞' },
  { keywords: ['gofre'], emoji: '🧇' },
  { keywords: ['queso', 'mozzarella', 'cheddar', 'parmesano', 'requeson'], emoji: '🧀' },
  { keywords: ['mantequilla', 'margarina'], emoji: '🧈' },
  { keywords: ['huevo', 'huevos', 'clara'], emoji: '🥚' },
  { keywords: ['leche', 'avena', 'soja', 'bebida vegetal', 'yogur', 'kefir', 'nata', 'cuajada', 'batido'], emoji: '🥛' },
  { keywords: ['bacon', 'beicon', 'panceta', 'torrezno'], emoji: '🥓' },
  { keywords: ['pollo', 'pavo', 'pechuga', 'muslo', 'alitas', 'nugget'], emoji: '🍗' },
  { keywords: ['carne', 'filete', 'ternera', 'cerdo', 'lomo', 'chuleta', 'solomillo', 'jamon', 'fuet', 'chorizo', 'embutido', 'carne picada'], emoji: '🥩' },
  { keywords: ['hamburguesa', 'burger'], emoji: '🍔' },
  { keywords: ['salchicha', 'frankfurt'], emoji: '🌭' },
  { keywords: ['pizza'], emoji: '🍕' },
  { keywords: ['sandwich', 'bocadillo'], emoji: '🥪' },
  { keywords: ['taco', 'fajita', 'tortita trigo'], emoji: '🌮' },
  { keywords: ['burrito', 'wrap', 'kebab'], emoji: '🌯' },
  { keywords: ['ensalada', 'canonigos'], emoji: '🥗' },
  { keywords: ['arroz', 'risotto', 'basmati'], emoji: '🍚' },
  { keywords: ['pasta', 'espagueti', 'macarron', 'tallarin', 'ravioli', 'fideo', 'lasana'], emoji: '🍝' },
  { keywords: ['ramen', 'noodles', 'sopa instantanea'], emoji: '🍜' },
  { keywords: ['sushi', 'maki'], emoji: '🍣' },
  { keywords: ['atun', 'sardina', 'mejillon lata', 'lata', 'conserva', 'lenteja', 'garbanzo', 'alubia', 'tomate frito'], emoji: '🥫' },
  { keywords: ['salmon', 'merluza', 'bacalao', 'lubina', 'dorada', 'pescado', 'boqueron', 'trucha'], emoji: '🐟' },
  { keywords: ['gamba', 'langostino', 'gambon', 'camaron'], emoji: '🍤' },
  { keywords: ['calamar', 'pulpo', 'sepia', 'chipiron'], emoji: '🦑' },
  { keywords: ['mejillon', 'almeja', 'berberecho', 'ostra'], emoji: '🦪' },

  // Drinks & sweets
  { keywords: ['cafe', 'espresso', 'descafeinado', 'capuchino', 'nescafe'], emoji: '☕' },
  { keywords: ['te', 'infusion', 'manzanilla', 'tila', 'menta', 'matcha'], emoji: '🍵' },
  { keywords: ['zumo', 'jugo', 'nectar', 'smoothie'], emoji: '🧃' },
  { keywords: ['refresco', 'cola', 'fanta', 'sprite', 'tonica', 'nestea', 'aquarius', 'bebida energetica'], emoji: '🥤' },
  { keywords: ['cerveza', 'birra', 'clara', 'radler'], emoji: '🍺' },
  { keywords: ['vino', 'rioja', 'ribera', 'vermut', 'tinto verano', 'sangria'], emoji: '🍷' },
  { keywords: ['cava', 'champan', 'sidra', 'prosecco'], emoji: '🍾' },
  { keywords: ['agua', 'mineral', 'font vella', 'bezoya'], emoji: '💧' },
  { keywords: ['hielo', 'cubitos'], emoji: '🧊' },
  { keywords: ['chocolate', 'cacao', 'nocilla', 'nutella', 'bombon', 'tableta'], emoji: '🍫' },
  { keywords: ['galleta', 'galletas', 'oreo', 'maria', 'cookie'], emoji: '🍪' },
  { keywords: ['donut', 'berlina', 'rosquilla'], emoji: '🍩' },
  { keywords: ['tarta', 'pastel', 'bizcocho', 'cheesecake'], emoji: '🍰' },
  { keywords: ['magdalena', 'muffin', 'cupcake'], emoji: '🧁' },
  { keywords: ['helado', 'polo', 'sorbete', 'tarrina'], emoji: '🍨' },
  { keywords: ['caramelo', 'chicle', 'chuche', 'gominola'], emoji: '🍬' },
  { keywords: ['piruleta'], emoji: '🍭' },
  { keywords: ['flan', 'natilla', 'pudin'], emoji: '🍮' },
  { keywords: ['miel', 'sirope'], emoji: '🍯' },
  { keywords: ['sal', 'pimienta', 'especia', 'oregano', 'pimenton', 'comino', 'curry'], emoji: '🧂' },
  { keywords: ['palomitas'], emoji: '🍿' },
  { keywords: ['mermelada', 'ketchup', 'mayonesa', 'mostaza', 'vinagre', 'alioli', 'salsa', 'tarro'], emoji: '🫙' },
  { keywords: ['azucar', 'harina', 'levadura', 'pan rallado'], emoji: '🌾' },
];

export function resolveProductEmoji(name: string, category?: string): string {
  const explicit = extractExplicitEmoji(name);
  if (explicit) return explicit;

  const clean = normalizeEmojiLookup(name);
  if (clean) {
    // 1. Phrase / exact word-boundary pass first so multi-word names like "goma elastica" or "papel higienico" match accurately
    for (const rule of KEYWORD_EMOJI_RULES) {
      for (const kw of rule.keywords) {
        if (clean.includes(kw)) {
          const boundaryRegex = new RegExp(
            `(^|[^a-z0-9])${kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(s|es)?($|[^a-z0-9])`
          );
          if (boundaryRegex.test(clean)) {
            return rule.emoji;
          }
        }
      }
    }

    // 2. Prefix / partial stem fallback pass
    for (const rule of KEYWORD_EMOJI_RULES) {
      if (rule.keywords.some((kw) => clean.includes(kw))) {
        return rule.emoji;
      }
    }
  }

  switch (category) {
    case 'Frescos y Fruta':
      return '🥦';
    case 'Lácteos y Bebidas':
      return '🥛';
    case 'Carnes y Pescado':
      return '🥩';
    case 'Panadería y Café':
      return '🥖';
    case 'Limpieza y Hogar':
      return '🧹';
    case 'Higiene Personal':
      return '🧴';
    case 'Deporte y Fitness':
      return '🏋️';
    case 'Farmacia y Salud':
      return '💊';
    case 'Mascotas':
      return '🐾';
    default:
      return '🛍️';
  }
}

export function stripLeadingEmoji(text: string): string {
  return (text || '')
    .replace(/^(\p{Extended_Pictographic}(?:\uFE0F|\u200D\p{Extended_Pictographic})*)\s*/u, '')
    .trim();
}
