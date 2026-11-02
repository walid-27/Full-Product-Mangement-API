export const ORDER_STATUSES = ["pending", "confirmed", "shipped", "delivered", "cancelled"];

export const STATUS_FLOW = ["pending", "confirmed", "shipped", "delivered"];

export const DELIVERY_OPTIONS = [
  { value: "Domicile", label: "Home delivery", hint: "Courier to the customer's address" },
  { value: "Desk", label: "Pickup desk", hint: "Customer collects at a desk" },
];

export const PRODUCT_SORTS = [
  { value: "createdAt", label: "Newest first" },
  { value: "name", label: "Name (Z–A)" },
  { value: "price", label: "Highest price" },
];

export const ORDER_SORTS = [
  { value: "createdAt", label: "Newest first" },
  { value: "totalPrice", label: "Highest total" },
];

export const PAGE_SIZES = [12, 24, 48];

// The backend validates Algerian mobile numbers (05/06/07 + 8 digits, or +213 + 5/6/7 + 7 digits).
export const PHONE_REGEX = /^(0[567]\d{8}|\+213[567]\d{7})$/;

export const PHONE_HINT = "0551 23 45 67 or +213661234567";

export const CURRENCY = "DA";
