# Meal Route: Design Plan (v2)

Status: **Ready to build** (API step 1 is done) · Branch: `add-get-meals` (same branch as the list and detail work)

Guiding rule: keep the first release small. Anything not needed to open one meal by its URL is parked in section 7.

Depends on the API branch `get-meal-by-mealId` in the MealPlan API: `GET /meals/{mealId}` is public, returns the same meal plan shape as the list, and answers `204 No Content` for an unknown id.

## 1. Scope

**In this branch**

- A URL, `/meals/:mealId`, that shows one meal inside the tabs, with the existing `MealDetail`.
- Selecting a tile on This Week opens that URL instead of switching page state.
- The browser Back and Forward buttons work, and a copied URL opens the same meal.
- The link decides which tab is active (section 3).
- A meal that does not exist shows "Meal not found".

**Not in this branch**

- Edit, and hiding Edit for meals the user does not own.
- Explore listing other people's meals, Like, Save, and share buttons.
- Private or shared meals.

## 2. What the API returns

`GET /meals/{mealId}` returns one `MealPlan` (the type added in `get-meals`), or `204` with an empty body.

The UI client turns an empty body into `undefined`, and React Query does not allow a query to return `undefined`. So the new API function returns `MealPlan | null`, with `null` meaning "no such meal".

The response includes the owner's `user_id` (added on the API branch for this), which the tab rule compares with the signed-in user.

## 3. Which tab a meal link opens

When a meal link is opened (a fresh load, a new tab, or a pasted link):

| Who opens it                   | Tab shown |
| ------------------------------ | --------- |
| Signed out                     | Explore   |
| Signed in, and owns the meal   | This Week |
| Signed in, and does not own it | Explore   |
| Any meal that does not exist   | Explore   |

Signed-out users only have the home and Explore tabs, so Explore is the only tab they can show a meal in. The starting tab is decided once, when the page first loads, so the page shows "Loading…" until the meal and the sign-in check are both known. After that, opening a meal from a tile stays on the tab the user is already on.

The meal fills the active tab's panel, replacing that tab's usual content. Back returns to `/`, and the tab's usual content comes back. Clicking another tab while a meal is open goes to `/` and shows that tab.

## 4. Decisions so far

| Question                | Decision                                                                           |
| ----------------------- | ---------------------------------------------------------------------------------- |
| Who can open a meal URL | Anyone. The API is public, and signed-out users see it in the Explore tab.         |
| Tabs                    | Kept. The meal appears inside the active tab, and the link picks the tab.          |
| Unknown meal id         | The API answers `204`. The UI shows "Meal not found" in the Explore tab.           |
| Leaving a meal          | Back goes to `/`. Focus returns to that meal's tile when This Week shows its list. |
| Clicking another tab    | Goes to `/` and shows that tab.                                                    |
| Reuse                   | `MealDetail` is used as it is.                                                     |

## 5. Steps

1. **API (MealPlan API repo, on `get-meal-by-mealId`). Done.** `user_id` is added to `MealPlanResponse`, so the UI can tell whether the signed-in user owns the meal. It is checked on `GET /meals/{mealId}`; the list builds the same response, but it needs sign-in, so it was not called.
2. **UI type and API function.** Add `user_id` to `MealPlan` in `src/api/meals.ts`, and update the test data that builds meals. Add `getMeal(mealId, signal)`, which returns `MealPlan | null`. Encode the id with `encodeURIComponent`, as `getUserMeals` does.
3. **Hook.** Add `useMeal(mealId)` with React Query and the key `['meals', mealId]`. Export it from `src/hooks/index.ts`.
4. **`MealView` component.** Reads the meal with `useMeal` and shows loading ("Loading meal…"), an error alert with Try again, "Meal not found" with a way back, or `MealDetail`. Back navigates to `/` with the meal id in the navigation state.
5. **Route and tab choice.**
   - In `App.tsx`, make `AppShell` a layout route so it stays mounted when only the URL changes, with `/` and `/meals/:mealId` as its children.
   - `AppShell` reads the meal id from the URL. On first load it waits for the sign-in check and the meal, then picks the starting tab with the table in section 3.
   - The active tab's panel shows `MealView` when there is a meal id, otherwise the tab's page.
   - Clicking a tab while a meal is open navigates to `/`.
6. **This Week page.**
   - A tile navigates to `/meals/<id>`.
   - The selected-meal state, the detail branch, and the effect that returns focus are removed from `ThisWeekPage`.
   - When the list shows after Back, it focuses the tile named in the navigation state.
7. **Tests**
   - `getMeal`: returns the meal, returns `null` for an empty response, and encodes the id.
   - `useMeal`: loads, stays idle without an id, and reports errors.
   - `MealView`: loading, found, not found, error with Try again, and Back.
   - `App`: the section 3 table (signed out, owner, not the owner, unknown id), the browser Back button, and clicking another tab while a meal is open.
   - `ThisWeekPage`: a tile navigates to the meal URL, and focus returns to the tile. These tests move to a router wrapper, and the old selected-state tests are replaced.
   - Axe check on `MealView`.
8. **Before the PR:** run `format:check`, `lint`, `typecheck`, `test`, and `build`, and check the page at phone width. Also check it by hand against the running APIs: open a meal from This Week, paste its URL into a new tab, open it signed out, open another user's meal, and open an unknown id.
9. **Docs:** update `get-meals-design-plan.md` so the "Parked" route item is marked done, and note that a production host must serve `index.html` for any path. The Vite dev server already does.

## 6. Open questions (all decided)

1. ~~How does the UI know who owns a meal?~~ **Decided:** the API adds `user_id` to `MealPlanResponse`, and the UI compares it with the signed-in user. This reverses the earlier "no owner info" decision, and it also lets Edit be hidden later for other people's meals.
2. ~~Which branch?~~ **Decided:** the same branch, `add-get-meals`. The route replaces the selected-state code written earlier on this branch, so that code is never merged.
3. ~~Should the meal show instantly from the list data while it loads?~~ **Decided:** no, left out of this branch (see section 7).

## 7. Parked

- Hiding Edit for meals the user does not own (`user_id` is now in the response, so this only needs the Edit button).
- Showing the meal instantly from the list data while the full meal loads.
- Explore listing other people's meals, Like, Save, and share buttons.
- Page titles per meal.
- Re-deciding the tab if a user signs in while a meal link is open.
