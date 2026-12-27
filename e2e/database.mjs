const truncate = `
  TRUNCATE shop_order_item, shop_order, shop_product,
           restaurant_order_item, restaurant_order, restaurant_menu_item,
           user_subscription, subscription_plan, contestant_registration, pageant_edition
  RESTART IDENTITY
`;

export async function clearFixtures(db) {
  await db.query(truncate);
}

export async function seedFixtures(db) {
  await db.query("BEGIN");
  try {
    await clearFixtures(db);
    await db.query(`
      INSERT INTO shop_product (name, slug, category, price)
      VALUES ('Article E2E A', 'article-e2e-a', 'Accessoires', 3500.00),
             ('Article E2E B', 'article-e2e-b', 'Accessoires', 6500.00);
      INSERT INTO restaurant_menu_item (name, category, price)
      VALUES ('Plat E2E A', 'PLAT', 8000.00), ('Plat E2E B', 'PLAT', 5000.00);
      INSERT INTO subscription_plan (name, description, duration_days, price)
      VALUES ('Mensuel E2E', 'Abonnement de recette', 30, 25000.00);
      INSERT INTO pageant_edition (year, title, registration_open)
      VALUES (2030, 'Miss Centrafrique E2E', TRUE);
    `);
    await db.query("COMMIT");
  } catch (failure) {
    await db.query("ROLLBACK");
    throw failure;
  }
}
