# Get Meals: Design Plan (v1)

Status: **Draft** · Branch: `add-get-meals`, from `main`

Guiding rule: keep the first release small. Anything not needed to show the user's meals is parked in section 6.

No API change is needed. `GET /users/{userId}/meals` already returns everything the tiles and the detail screen need.

## 1. Scope

**In this branch**

- The This Week page lists the signed-in user's meals as tiles, in the order the API returns them.
- Selecting a tile opens a full detail screen for that meal, with a Back button to return to the list.
- The "Saved" banner is removed. The new tile appearing is the confirmation.

**Not in this branch**

- Edit, and a real detail route (the detail screen is page state at first; the route came later, see section 6).
- Meal images (a placeholder box is shown instead).
- Grouping by day or "Previous meals" (needs `planned_date` on the API).
- Explore, Like, and Save.

## 2. What the API returns

`GET /users/{userId}/meals` returns `MealPlanResponse[]`. `{userId}` must be the signed-in user.

| Field                                      | Notes                                            |
| ------------------------------------------ | ------------------------------------------------ |
| `meal_id`, `meal_name`, `meal_description` | Name is always filled. Description can be empty. |
| `prep_time_minutes`, `cook_time_minutes`   |                                                  |
| `servings`                                 |                                                  |
| `nutrition_per_serving`                    | `calories`, `carbs_g`, `protein_g`, `fat_g`      |
| `allergens`                                | Combined across the meal's side dishes           |
| `side_dishes[]`                            | See below                                        |

Each side dish has `side_dish_id`, `side_dish_name`, `side_dish_description`, `cooking_recipe` (generated from each ingredient's `cooking_step` when the meal was created), `allergens`, and `ingredients[]` (id, name, allergens, amount, unit, and per-ingredient nutrition).

The UI computes nothing. Calories, allergens, and the recipe all come from the response.

## 3. Decisions

| Question           | Decision                                                                                                                       |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------ |
| This Week contents | All of the user's meals. No date logic until the API has `planned_date`.                                                       |
| Opening a meal     | Full detail screen kept in page state (the selected `meal_id`), with a Back button. Route added later (see section 6).         |
| Saved banner       | Removed.                                                                                                                       |
| Order              | As the API returns it. No sorting, since the list has no date to sort by.                                                      |
| Image              | Neutral placeholder box.                                                                                                       |
| Empty name         | Cannot happen: the form always sends a name, and the API generates one if it is missing.                                       |
| Empty description  | Possible. The form sends `""` when blank, and the API only generates a description for `null`. Hide the line when it is empty. |

## 4. Steps

1. **Fix the type.** In `src/api/meals.ts`, extend `MealPlan` with `nutrition_per_serving`, `allergens`, and the full side dish shape (`side_dish_description`, `cooking_recipe`, `allergens`, `ingredients[]`). Reuse `SideDishIngredient` from `sideDishes.ts`. `getUserMeals` is also used by the leftover-side-dish cleanup, so check that still compiles and its tests pass.
2. **Hook.** Add `useUserMeals(userId)` with react-query and export it from `src/hooks/index.ts`. Make sure the cache does not conflict with the cleanup's call to `getUserMeals`.
3. **Refresh after create.** On success, `useCreateMeal` invalidates the meals query so the new tile appears.
4. **`MealTile` component.** A real `<button>` showing a placeholder image, meal name, "Prep X min · Cook Y min", and "N cal per serving". Selecting it calls `onSelect(meal_id)`. Styled to the form styling standard.
5. **`MealDetail` component.**
   - Back button, placeholder image, meal name, description (hidden when empty), prep and cook time, and servings.
   - Nutrition per serving (calories, carbs, protein, fat) and allergens.
   - Each side dish with its ingredients and amounts, and the recipe steps from `cooking_recipe`.
   - Hide any section that is empty. No Edit button.
6. **This Week page.**
   - Keep the heading and the **+** button. Remove the "Saved" banner and its state.
   - Page state holds the selected `meal_id` (not the meal object), so the detail screen always reflects the latest list data. Show `MealDetail` when a meal is selected, otherwise the list.
   - If the selected id is no longer in the list, fall back to the list.
   - Move focus to the detail heading on open, and back to the tile on Back.
   - The list has loading, error (using `errorMessages`), and empty ("No meals yet. Use + to build one.") states.
   - Wait for `useCurrentUser` before fetching.
   - Panels stay mounted across tab switches, so an open meal survives switching tabs.
7. **Tests** (React Testing Library, like the existing files)
   - The list renders, plus the empty, loading, and error states.
   - Selecting a tile shows its detail, and Back returns to the list.
   - A selected meal that disappears falls back to the list.
   - A newly created meal appears.
   - An empty description is not rendered.
   - The old banner tests in `ThisWeekPage.test.tsx` are removed.
   - Axe checks on the tile and the detail screen.
8. **Before the PR:** run `format:check`, `lint`, `typecheck`, `test`, and `build`, and check the layout at phone width.

## 5. Suggested commit order

1. Type and hook
2. MealTile and MealDetail
3. This Week page and banner removal
4. Tests and polish

## 6. Parked

- **API:** treat blank strings like `null` when generating the meal name and description (for example `string.IsNullOrWhiteSpace`), so a meal never has an empty description. Not needed for this branch.
- **API:** `planned_date`, then the "Previous meals" grouping (see `create-meal-design-plan.md`, question 4).
- **API:** a date on the list response, so the UI can sort newest first.
- ~~A real `/meals/:mealId` route (URL and browser Back button)~~ Done: see `meal-route-design-plan.md`. A production host must serve `index.html` for any path, so a direct visit to `/meals/:mealId` loads the app (the Vite dev server already does).
- Meal images, Edit, Explore, and Like/Save.
