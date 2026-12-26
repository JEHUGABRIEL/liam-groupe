const formatter = new Intl.NumberFormat("fr-FR");

export function formatFitnessPrice(price) {
  return formatter.format(price) + " FCFA";
}
