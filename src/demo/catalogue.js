/**
 * Demo catalogue: shared by the in-memory demo mode and `npm run seed`
 * (which loads the same data into a real MongoDB database).
 */
const demoUser = {
  name: "Amine Bensalem",
  email: "demo@stockly.dz",
  password: "demo1234",
};

const demoProducts = [
  {
    key: "headphones",
    name: "Casque Bluetooth Pro",
    price: 18900,
    category: "Audio",
    stock: 24,
    lowStockThreshold: 5,
    image: "demo-headphones.jpg",
  },
  {
    key: "sneakers",
    name: "Sneakers Urban Flex",
    price: 9500,
    category: "Sport",
    stock: 12,
    lowStockThreshold: 5,
    image: "demo-sneakers.jpg",
  },
  {
    key: "mug",
    name: "Mug Céramique Terracotta",
    price: 2400,
    category: "Maison",
    stock: 40,
    lowStockThreshold: 8,
    image: "demo-mug.jpg",
  },
  {
    key: "lamp",
    name: "Lampe de Bureau Luna",
    price: 6750,
    category: "Maison",
    stock: 3,
    lowStockThreshold: 6,
    image: "demo-lamp.jpg",
  },
  {
    key: "backpack",
    name: "Sac à Dos Cuir Atlas",
    price: 14200,
    category: "Accessoires",
    stock: 0,
    lowStockThreshold: 4,
    image: "demo-backpack.jpg",
  },
  {
    key: "coffee",
    name: "Café Filtre Blida 250g",
    price: 1850,
    category: "Épicerie",
    stock: 60,
    lowStockThreshold: 10,
    image: "demo-coffee.jpg",
  },
];

const demoOrders = [
  {
    daysAgo: 7,
    status: "delivered",
    items: [
      { key: "headphones", quantity: 1 },
      { key: "mug", quantity: 2 },
    ],
    userInfo: {
      name: "Yacine Belkacem",
      number: "0551234567",
      city: "Blida",
      address: "12 Rue des Lilas, Ouled Yaïch",
      delivery: "Domicile",
    },
  },
  {
    daysAgo: 5,
    status: "shipped",
    items: [{ key: "sneakers", quantity: 2 }],
    userInfo: {
      name: "Nadia Cherifi",
      number: "0661987654",
      city: "Alger",
      address: "Cité 1200 Logements, Bab Ezzouar",
      delivery: "Desk",
    },
  },
  {
    daysAgo: 3,
    status: "confirmed",
    items: [
      { key: "coffee", quantity: 4 },
      { key: "mug", quantity: 1 },
    ],
    userInfo: {
      name: "Sofiane Haddad",
      number: "0771456321",
      city: "Oran",
      address: "45 Boulevard de la Soummam",
      delivery: "Domicile",
    },
  },
  {
    daysAgo: 2,
    status: "pending",
    items: [{ key: "lamp", quantity: 1 }],
    userInfo: {
      name: "Imane Zerrouki",
      number: "0555332211",
      city: "Constantine",
      address: "Rue Abane Ramdane, El Khroub",
      delivery: "Desk",
    },
  },
  {
    daysAgo: 1,
    status: "pending",
    items: [
      { key: "headphones", quantity: 2 },
      { key: "coffee", quantity: 3 },
    ],
    userInfo: {
      name: "Karim Meziane",
      number: "+213661223344",
      city: "Blida",
      address: "7 Avenue de l'ALN, Centre-ville",
      delivery: "Domicile",
    },
  },
  {
    daysAgo: 9,
    status: "cancelled",
    items: [{ key: "sneakers", quantity: 1 }],
    userInfo: {
      name: "Lila Bouzid",
      number: "0559876543",
      city: "Sétif",
      address: "Cité El Hidhab, Bloc B",
      delivery: "Desk",
    },
  },
];

module.exports = { demoUser, demoProducts, demoOrders };
