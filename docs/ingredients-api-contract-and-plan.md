# API Changes: Data Contract and Branch Plans (v2, simplified)

Status: **Draft, trimmed after mentor feedback** · Needed by: the UI's `add-create-meal` branch ([create-meal-design-plan.md](create-meal-design-plan.md))

Guiding rule: keep the first release small. The create-meal form needs only **one change** in the Ingredients API: a few new fields on each ingredient, plus seed data. A second, separate change to `pref_units` is kept below but doesn't block create-meal.

## 1. What changes and why

| UI need                                       | Today                          | Change                               |
| --------------------------------------------- | ------------------------------ | ------------------------------------ |
| Amounts calculated from servings              | No portion size on ingredients | New `default_serving_g` field        |
| A sauce on a protein row                      | No sauce ingredients           | New `sauce` category, seed data only |
| Dishes in the sketch (steak, potatoes, pasta) | Not in the seed data           | New seed entries                     |

Also needed, so the app can generate prep time, cook time, and the recipe: `prep_minutes`, `cook_minutes`, and `cooking_step` on each ingredient (section 3.1). Each ingredient has one way of being cooked.

Everything else is unchanged. Removed from the earlier draft: the `cooking-methods` resource, `dish_name`, and the add-on ingredients (see the parked list in the create-meal plan).

## 2. How the Ingredients API works today

- .NET 10 minimal API in layers: Domain, Application, Infrastructure, Repository, Api.
- Data is an **EF Core in-memory database**, filled at startup from `ingredients.json` when it is empty. Anything created through `POST` is lost on restart, so the seed file is the only lasting source of data.
- 20 seeded ingredients. Categories in use: `protein`, `dairy`, `fruit`, `vegetable`, `grain`, `fat_and_oil`, `nuts_and_seeds`, `spice`. `category` is free text (max 50), so a new category needs data, not code.
- Reading is public. `POST`, `PUT` and `DELETE` need the sign-in cookie.
- No test project exists.

## 3. Data contract

JSON uses snake_case, like the rest of the API.

### 3.1 Ingredient: four new fields

```json
{
  "ingredient_id": "ing_001",
  "name": "Chicken",
  "category": "protein",
  "allergens": [],
  "default_serving_g": 150,
  "prep_minutes": 5,
  "cook_minutes": 20,
  "cooking_step": "Grill the chicken ({amount}) until it reaches 165°F.",
  "nutrition_per_100g": {
    "calories": 165,
    "carbs_g": 0,
    "protein_g": 31,
    "fat_g": 3.6
  },
  "created_date": "2026-01-01T00:00:00Z",
  "updated_date": "2026-06-01T00:00:00Z"
}
```

| Field               | Type   | Rule                                                                                                                                                                    |
| ------------------- | ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `default_serving_g` | int    | **New.** Grams for one person's serving. Required, 1 to 1000.                                                                                                           |
| `prep_minutes`      | int    | **New.** Minutes to prepare. Required, 0 to 1440 (same limit as a meal's prep time).                                                                                    |
| `cook_minutes`      | int    | **New.** Minutes to cook. Required, 0 to 1440.                                                                                                                          |
| `cooking_step`      | string | **New.** One sentence saying how it is cooked. Required, max 500. May contain `{amount}`, which the UI replaces with the amount in grams. This is the only placeholder. |

`CreateIngredientRequest` and `UpdateIngredientRequest` gain the same fields.

### 3.2 `sauce` category

A sauce is an ordinary ingredient with `"category": "sauce"` and a small `default_serving_g` (for example 30). A sauce is attached to the same side dish as the protein it goes with. The category keeps sauces out of the Protein dropdown, and searching by an ingredient such as chicken still works. No new data model and no new endpoint.

Starter sauces: BBQ sauce, marinara, teriyaki. A sauce has 0 prep and cook minutes, and a step such as "Serve with BBQ sauce ({amount})." Nutrition values are drafted from general references and accepted as estimates (decided). The UI labels nutrition as "estimated", and values can be corrected later in the seed file.

### 3.3 What the UI works out itself

- `amount_g` = `default_serving_g` × servings, rounded to the nearest gram, saved with unit `"g"`.
- Calories and macros = per-100 g value × `amount_g` ÷ 100.
- "Per serving" = total ÷ servings.
- Meal prep time = the sum of the chosen ingredients' `prep_minutes`. Meal cook time = the largest `cook_minutes` (the dishes cook at the same time).
- Each side dish's recipe = its ingredient's `cooking_step` with `{amount}` filled in, plus the sauce's step if there is one. The meal detail screen shows these in order as a numbered list.

Trade-off: each ingredient has **one** way of being cooked, so the user can't choose roasted or steamed. Steps are plain text, so temperatures are written in °F for now. The starter values are drafted from general references and accepted as estimates (decided).

## 4. Ingredients API branch plan

Branch name: `add-ingredient-cooking-info`, branched from `main`. `add-validation-and-sign-in` is merged into `origin/main` (PR #2). The local `main` is two commits behind, so run `git checkout main` then `git pull` before creating the branch.

1. **Agree the contract** (this document).
2. **Seed data:** add `default_serving_g`, `prep_minutes`, `cook_minutes`, and `cooking_step` to every entry in `ingredients.json`, add the sauces, and add the missing dishes (steak, potato, pasta).
3. **Code:** add `DefaultServingG` (range 1 to 1000), `PrepMinutes` and `CookMinutes` (range 0 to 1440), and `CookingStep` (required, max 500) to the `Ingredient` entity, `IngredientSeedRecord`, the seeder, `IngredientDto`, and both request records, and map them in `IngredientsService` for create and update.
4. **Verify:** run the API, call `GET /ingredients`, check `/openapi/v1.json` shows the new field, restart and confirm the seed loads again. There is no test project, so decide whether to add one or note it as a follow-up.
5. **Docs and PR:** update the README, then open the PR.
6. **Hand off:** the UI branch writes its TypeScript types from the OpenAPI document.

## 5. Open question

1. ~~Where do portions live?~~ **Decided:** `default_serving_g` on each ingredient. It is more accurate than fixed numbers per category (an egg is not 150 g), at the cost of this one small API change.

## 6. Separate and optional: split `pref_units` into measurement and temperature

This is in `MealPlan.MealPlan.Api`. It **no longer blocks create-meal**, because the generated recipe steps are plain text with temperatures written in °F, so the temperature preference doesn't change them yet. It stays here as its own small branch to do whenever it suits.

### 6.1 Today

`pref_units` is a single string (`"metric"` or `"imperial"`) with no validation. It appears in the user entity, the user and profile DTOs, the sign-in and `/auth/me` response, both user request records, `users.json`, and `UsersService`. In the UI, the Settings page reads it and has a TODO to let the user change it.

### 6.2 Contract

Keep the name, make it an object:

```json
"pref_units": { "measurement": "imperial", "temperature": "fahrenheit" }
```

| Field         | Allowed values              | Rule     |
| ------------- | --------------------------- | -------- |
| `measurement` | `"imperial"`, `"metric"`    | Required |
| `temperature` | `"fahrenheit"`, `"celsius"` | Required |

This is a **breaking change** to every response and request listed above. The only client is the UI, which has no write call for it yet, so the cost is small now and grows later. The server should check the allowed values.

### 6.3 Branch plan: `add-pref-units-object`, from `main`

`add-sign-in` is merged into `origin/main` (PR #7). Local `main` is three commits behind, so run `git checkout main` then `git pull` first.

1. Add a `PrefUnits` object (owned type) to the user entity.
2. Update the DTOs and request records, with validation of the allowed values.
3. Update `UsersService`, the sign-in and `/auth/me` mapping, the seed record and seeder, and `users.json`.
4. Run the API and check `/users/{id}/profile`, `/auth/login`, `/auth/me`, and `/openapi/v1.json`. Update the README if needed, then open the PR.

### 6.4 UI follow-up

`UserProfile.pref_units` changes from a string to the object in `src/api/users.ts`, `src/api/auth.ts` (if it carries the field), and `SettingsPage.tsx`. Saving a changed preference needs a profile update endpoint that doesn't exist yet, which is separate work.

### 6.5 Open question

~~Cups.~~ **Decided:** imperial shows ounces and pounds only. Cups can't be calculated from grams without each ingredient's density (a cup of flour weighs far less than a cup of rice), so the Settings label "US (oz, cups)" should become "US (oz, lb)" when this is built.

## 7. Order of work

1. Ingredients API: `add-ingredient-cooking-info`.
2. UI: `add-create-meal`.
3. Any time: MealPlan API `add-pref-units-object`, then the matching UI update.

Branch names follow the `add-` pattern used in the UI repo (`add-tabs`, `add-themes`, `add-sign-in`).
