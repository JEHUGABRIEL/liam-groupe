import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "../lib/api/client.ts";
import { formatFitnessPrice } from "../lib/fitnessPrice.js";

export const menuCategories = { ENTREE: "Entrées", PLAT: "Plats", DESSERT: "Desserts", BOISSON: "Boissons", AUTRE: "Autres" };

function displayItem(item) {
  return { ...item, image: item.imageUrl, priceAmount: item.price, price: formatFitnessPrice(item.price) };
}

export function useProducts() {
  return useQuery({
    queryKey: ["spring", "products"],
    queryFn: ({ signal }) => apiRequest("/api/shop/products", { signal }),
    select: (items) => items.map((item) => ({ ...displayItem(item), slug: item.slug || String(item.id) })),
  });
}

export function useRestaurantMenu() {
  return useQuery({
    queryKey: ["spring", "menu"],
    queryFn: ({ signal }) => apiRequest("/api/restaurant/menu", { signal }),
    select: (items) => Object.entries(menuCategories).map(([key, category]) => ({
      category,
      items: items.filter((item) => item.category === key).map(displayItem),
    })).filter((section) => section.items.length),
  });
}
