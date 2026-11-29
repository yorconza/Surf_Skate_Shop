// src/data/mockData.js
// Datos semilla del catálogo. Se consumen desde productsService.js mientras
// Firebase no esté conectado; luego este archivo queda solo como respaldo.

/**
 * @typedef {"board" | "apparel"} ProductType  board = tablas, apparel = ropa y calzado (misma colección del CRUD)
 * @typedef {"Tablas" | "Ropa" | "Calzado"} ProductCategory
 * @typedef {"Surf" | "Skate"} ProductSport
 *
 * @typedef {Object} Product
 * @property {string} id          Identificador único (prefijo según el tipo)
 * @property {ProductType} type   Colección del CRUD al que pertenece
 * @property {string} name        Nombre comercial
 * @property {string} brand       Marca
 * @property {ProductSport} sport Deporte (Surf | Skate)
 * @property {ProductCategory} category Tipo de producto (Tablas | Ropa | Calzado)
 * @property {number} price       Precio en dólares
 * @property {number} stock       Unidades disponibles (0 = agotado)
 * @property {string} imageUrl    Imagen (hoy Unsplash, mañana Firebase Storage)
 * @property {string} specs       Especificaciones cortas para la tarjeta
 * @property {string} description Texto largo para la página de producto
 * @property {{ label: string, stock: number }[]} [sizes] Tallas con su stock (ropa y calzado)
 * @property {boolean} [featured] Destacado en la portada
 */

/** @type {Product[]} */
export const products = [
  // ============================ SURF ============================
  {
    id: "board-001",
    type: "board",
    name: "Paddle board",
    brand: "Rusty",
    sport: "Surf",
    category: "Tablas",
    price: 420,
    stock: 4,
    imageUrl:
      "https://sup.co.uk/cdn/shop/files/wave-sup-woody-action2.png?crop=center&height=800&v=1785349339&width=800",
    specs: "10'9\" · iSUP WST · Central fin · 172 kg",
    description:
      "Acabado símil madera que rinde homenaje al surf clásico, con el núcleo de PVC de grado militar y costuras termofusionadas de última generación. La exploradora con estilo que no negocia fuerza, rendimiento ni presencia en el agua.",
    featured: true,
  },
  {
    id: "board-002",
    type: "board",
    name: "Longboard 9'0 Classic",
    brand: "Local Shaper",
    sport: "Surf",
    category: "Tablas",
    price: 690,
    stock: 2,
    imageUrl:
      "https://images.unsplash.com/photo-1655715708861-afd9593b4962?q=80&w=800&auto=format&fit=crop",
    specs: "9'0\" · PU · Single fin · 78 L",
    description:
      "Longboard de estilo clásico para olas suaves y días de poca energía. Construcción en PU con stringer de madera, terminado mate y single fin de 9 pulgadas incluido.",
  },
  {
    id: "apparel-001",
    type: "apparel",
    name: "Traje Neopreno 3/2 mm",
    brand: "Rip Curl",
    sport: "Surf",
    category: "Ropa",
    price: 219,
    stock: 3,
    sizes: [
      { label: "S", stock: 1 },
      { label: "M", stock: 1 },
      { label: "L", stock: 1 },
      { label: "XL", stock: 0 },
    ],
    imageUrl:
      "https://images.unsplash.com/photo-1520045892732-304bc3ac5d8e?q=80&w=800&auto=format&fit=crop",
    specs: "3/2 mm · Back zip · Tallas S–XL",
    description:
      "Neopreno de 3/2 mm para agua templada. Costuras selladas en los puntos críticos y cierre trasero para entrar y salir rápido entre series.",
  },
  {
    id: "apparel-002",
    type: "apparel",
    name: "Lycra Manga Larga",
    brand: "Rip Curl",
    sport: "Surf",
    category: "Ropa",
    price: 45,
    stock: 18,
    sizes: [
      { label: "S", stock: 4 },
      { label: "M", stock: 6 },
      { label: "L", stock: 5 },
      { label: "XL", stock: 3 },
    ],
    imageUrl:
      "https://images.unsplash.com/photo-1555529771-835f59fc5efe?q=80&w=800&auto=format&fit=crop",
    specs: "UPF 50+ · Tallas S–XL",
    description:
      "Camiseta de lycra con protección UV para sesiones largas. Seca rápido y no irrita la piel bajo el neopreno.",
  },
  {
    id: "apparel-007",
    type: "apparel",
    name: "Sandalia Fanning",
    brand: "Reef",
    sport: "Surf",
    category: "Calzado",
    price: 55,
    stock: 3,
    sizes: [
      { label: "38", stock: 1 },
      { label: "40", stock: 1 },
      { label: "42", stock: 1 },
      { label: "44", stock: 0 },
    ],
    imageUrl:
      "https://images.unsplash.com/photo-1655715708861-afd9593b4962?q=80&w=800&auto=format&fit=crop",
    specs: "Suela con abridor · Tallas 38–45",
    description:
      "Sandalia de playa con suela acolchada y abridor integrado. La favorita para después del surf.",
  },
  {
    id: "apparel-008",
    type: "apparel",
    name: "Camiseta Logo Tee",
    brand: "Rip Curl",
    sport: "Surf",
    category: "Ropa",
    price: 29,
    stock: 30,
    sizes: [
      { label: "S", stock: 6 },
      { label: "M", stock: 9 },
      { label: "L", stock: 8 },
      { label: "XL", stock: 5 },
      { label: "XXL", stock: 2 },
    ],
    imageUrl:
      "https://images.unsplash.com/photo-1555529771-835f59fc5efe?q=80&w=800&auto=format&fit=crop",
    specs: "Algodón 180 g · Tallas S–XXL",
    description:
      "Camiseta de algodón suave con logo serigrafiado al pecho. Corte regular, para todos los días.",
  },
  {
    id: "apparel-009",
    type: "apparel",
    name: "Chaqueta Windbreaker",
    brand: "Quiksilver",
    sport: "Surf",
    category: "Ropa",
    price: 95,
    stock: 6,
    sizes: [
      { label: "S", stock: 1 },
      { label: "M", stock: 2 },
      { label: "L", stock: 2 },
      { label: "XL", stock: 1 },
    ],
    imageUrl:
      "https://images.unsplash.com/photo-1609870025624-98b62826e80a?q=80&w=800&auto=format&fit=crop",
    specs: "Cortaviento · Capucha plegable",
    description:
      "Cortaviento ligero que se guarda en su propio bolsillo. Imprescindible para revisar el pico temprano en la mañana.",
  },

  // ============================ SKATE ============================
  {
    id: "board-003",
    type: "board",
    name: "Surf Skate",
    brand: "Element",
    sport: "Skate",
    category: "Tablas",
    price: 129,
    stock: 8,
    imageUrl:
      "https://www.mundo-surf.com/91773-thickbox_default/surfskate-slide-cmc-dawn-31.jpg",
    specs: "8.0\" · Maple 7 capas · Ruedas 53 mm",
    description:
      "Tabla armada lista para andar: deck de maple de 7 capas, trucks de aluminio, rodamientos ABEC 7 y ruedas de 53 mm. Perfecta para street y parque.",
    featured: true,
  },
  {
    id: "board-004",
    type: "board",
    name: "Cruiser Bamboo 29\"",
    brand: "Globe",
    sport: "Skate",
    category: "Tablas",
    price: 159,
    stock: 0,
    imageUrl:
      "https://images.unsplash.com/photo-1520045892732-304bc3ac5d8e?q=80&w=800&auto=format&fit=crop",
    specs: "29\" · Bamboo · Ruedas 62 mm",
    description:
      "Cruiser de bamboo con ruedas grandes y blandas para moverse por la ciudad. Cómoda sobre asfalto irregular y aceras.",
  },
  {
    id: "board-005",
    type: "board",
    name: "Deck Santa Cruz 8.25\"",
    brand: "Santa Cruz",
    sport: "Skate",
    category: "Tablas",
    price: 89,
    stock: 12,
    imageUrl:
      "https://images.unsplash.com/photo-1601247309037-a3e434b07906?q=80&w=800&auto=format&fit=crop",
    specs: "8.25\" · Maple 7 capas · Concave medium",
    description:
      "Solo el deck, para quien ya tiene sus trucks y ruedas. Concave medium, tail y nose simétricos y gráfico serigrafiado de alta duración.",
  },
  {
    id: "apparel-003",
    type: "apparel",
    name: "Hoodie Wave Washed",
    brand: "Volcom",
    sport: "Skate",
    category: "Ropa",
    price: 79,
    stock: 15,
    sizes: [
      { label: "S", stock: 3 },
      { label: "M", stock: 5 },
      { label: "L", stock: 5 },
      { label: "XL", stock: 2 },
    ],
    imageUrl:
      "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRrTICNPxo3LdHofEAb-mX5jdKD3VwQ1tiQphy52WuWoxReDBho-5LN-EHr&s=10",
    specs: "Algodón 320 g · Tallas S–XL",
    description:
      "Sudadera con capucha de algodón pesado y lavado desgastado. Bolsillo canguro y puños acanalados; abriga para las sesiones de tarde.",
    featured: true,
  },
  {
    id: "apparel-004",
    type: "apparel",
    name: "Pantalón Cargo Skate",
    brand: "Element",
    sport: "Skate",
    category: "Ropa",
    price: 65,
    stock: 9,
    sizes: [
      { label: "28", stock: 2 },
      { label: "30", stock: 3 },
      { label: "32", stock: 2 },
      { label: "34", stock: 1 },
      { label: "36", stock: 1 },
      { label: "38", stock: 0 },
    ],
    imageUrl:
      "https://images.unsplash.com/photo-1609870025624-98b62826e80a?q=80&w=800&auto=format&fit=crop",
    specs: "Ripstop · Tallas 28–38",
    description:
      "Cargo de ripstop resistente a los raspones, con corte holgado y bolsillos laterales con cierre. Pensado para andar sin que estorbe.",
  },
  {
    id: "apparel-005",
    type: "apparel",
    name: "Sk8-Hi",
    brand: "Vans",
    sport: "Skate",
    category: "Calzado",
    price: 69,
    stock: 20,
    sizes: [
      { label: "38", stock: 2 },
      { label: "39", stock: 3 },
      { label: "40", stock: 4 },
      { label: "41", stock: 4 },
      { label: "42", stock: 3 },
      { label: "43", stock: 2 },
      { label: "44", stock: 1 },
      { label: "45", stock: 1 },
    ],
    imageUrl:
      "https://assets.vans.eu/images/t_img/c_fill,g_center,f_auto,h_815,e_unsharp_mask:100,w_652/dpr_2.0/v1751997585/VN0A5FCCY28-ALT2/Skate-SK8Hi-Shoes-VANS-Black-ALT2.jpg",
    specs: "Suela vulcanizada · Tallas 38–45",
    description:
      "El clásico de suela vulcanizada con refuerzo en la puntera. Pegada al pedaleo y con buen agarre en la tabla.",
    featured: true,
  },
  {
    id: "apparel-006",
    type: "apparel",
    name: "Zapatilla Skate Pro",
    brand: "Etnies",
    sport: "Skate",
    category: "Calzado",
    price: 85,
    stock: 7,
    sizes: [
      { label: "39", stock: 1 },
      { label: "40", stock: 1 },
      { label: "41", stock: 2 },
      { label: "42", stock: 1 },
      { label: "43", stock: 1 },
      { label: "44", stock: 1 },
      { label: "45", stock: 0 },
      { label: "46", stock: 0 },
    ],
    imageUrl:
      "https://images.unsplash.com/photo-1547447134-cd3f5c716030?q=80&w=800&auto=format&fit=crop",
    specs: "Palmilla STI · Tallas 39–46",
    description:
      "Zapatilla técnica con plantilla de impacto y refuerzo interno. Amortigua bien los aterrizajes de escalera.",
  },
];

// ============================ MARCAS ============================

/**
 * @typedef {Object} Brand
 * @property {string} id
 * @property {string} name
 * @property {string} country
 * @property {boolean} active
 */

/** @type {Brand[]} */
export const brands = [
  { id: "brand-001", name: "Rusty", country: "Australia", active: true },
  { id: "brand-002", name: "Local Shaper", country: "Costa Rica", active: true },
  { id: "brand-003", name: "Rip Curl", country: "Australia", active: true },
  { id: "brand-004", name: "Element", country: "Estados Unidos", active: true },
  { id: "brand-005", name: "Globe", country: "Australia", active: true },
  { id: "brand-006", name: "Santa Cruz", country: "Estados Unidos", active: true },
  { id: "brand-007", name: "Volcom", country: "Estados Unidos", active: true },
  { id: "brand-008", name: "Vans", country: "Estados Unidos", active: true },
  { id: "brand-009", name: "Etnies", country: "Estados Unidos", active: true },
  { id: "brand-010", name: "Reef", country: "Estados Unidos", active: true },
  { id: "brand-011", name: "Quiksilver", country: "Australia", active: true },
];

// ============================ USUARIOS ============================

/**
 * @typedef {Object} User
 * @property {string} id
 * @property {string} name
 * @property {string} email
 * @property {"cliente"|"admin"} role
 * @property {string} phone
 * @property {string} address
 * @property {string} [city]
 * @property {boolean} active
 */

/** @type {User[]} */
export const users = [
  {
    id: "user-001",
    name: "Jeremy Delgado",
    email: "jeremy@surfskate.cr",
    role: "admin",
    phone: "8888-1111",
    address: "Puntarenas, Costa Rica",
    active: true,
  },
  {
    id: "user-002",
    name: "Francisco Quirós",
    email: "francisco@surfskate.cr",
    role: "cliente",
    phone: "8777-2222",
    address: "Jaco, Puntarenas",
    active: true,
  },
  {
    id: "user-003",
    name: "Yordi Contreras",
    email: "yordi@surfskate.cr",
    role: "cliente",
    phone: "8666-3333",
    address: "Quepos, Puntarenas",
    active: true,
  },
  {
    id: "user-004",
    name: "María Solano",
    email: "maria.solano@example.com",
    role: "cliente",
    phone: "8555-4444",
    address: "Heredia, Costa Rica",
    active: false,
  },
];

// Alias para no romper el import que ya existía en src/js/catalog.js.
export const initialProducts = products;
