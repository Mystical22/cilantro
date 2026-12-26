import { addToPlan, deleteRecipe, emptyBook, place, saveRecipe, type Book } from './core/book'
import { addDays, today } from './core/days'
import { shopFor } from './core/groceries'
import { newRecipe, type Recipe } from './core/recipe'

export const isSample = (recipe: Recipe) => recipe.id.startsWith('sample-')
const pantry = 'eggs, scallions, soy sauce, sugar, oats'

/** Takes the samples out and leaves everything the user added. */
export function withoutSamples(book: Book): Book {
  const left = book.recipes.filter(isSample).reduce((b, r) => deleteRecipe(b, r.id), book)
  const listed = book.shopFor.some((id) => id.startsWith('sample-')) ? shopFor(left, left.shopFor) : left
  return { ...listed, meals: left.meals.filter((m) => !m.id.startsWith('sample-')), pantry: book.pantry === pantry ? '' : book.pantry }
}

/** What a first-time visitor sees. */
export function sampleBook(): Book {
  const ago = (...days: number[]) => days.map((d) => addDays(today(), -d))
  const recipes = [
    newRecipe({
      id: 'sample-noodles', title: 'Scallion oil noodles', minutes: 15, makes: 2, vibes: ['lunch', 'dinner'], cookedOn: ago(30, 16, 9, 2),
      ingredients: ['200g noodles', '6 scallions', '4 tbsp oil', '2 tbsp soy sauce', '1 tsp sugar'],
      steps: ['Fry the scallions slowly in the oil until crisp and brown', 'Stir in the soy sauce and sugar', 'Boil the noodles, then toss them in the oil'],
    }),
    newRecipe({
      id: 'sample-eggs', title: 'Tomato and egg', minutes: 15, makes: 2, vibes: ['lunch', 'dinner'], cookedOn: ago(21, 12, 5),
      ingredients: ['4 eggs', '3 tomatoes', '2 scallions', '1 tsp sugar', 'salt'],
      steps: ['Scramble the eggs softly and set them aside', 'Cook the tomatoes down until saucy', 'Fold the eggs back in with the scallions'],
      notes: 'More sugar than you think.',
    }),
    newRecipe({
      id: 'sample-pancakes', title: 'Banana oat pancakes', minutes: 20, makes: 2, vibes: ['breakfast'], cookedOn: ago(14, 7),
      ingredients: ['1 banana', '2 eggs', '1/2 cup oats', '1/2 tsp cinnamon'],
      steps: ['Blend everything', 'Fry small pancakes until golden on both sides'],
    }),
    newRecipe({
      id: 'sample-rice', title: 'Cilantro lime rice bowl', minutes: 30, makes: 3, vibes: ['dinner'], cookedOn: ago(11),
      ingredients: ['200g rice', '1 bunch cilantro', '2 limes', '1 can black beans', '1 avocado', '1 red onion'],
      steps: ['Cook the rice', 'Stir in chopped cilantro and lime juice', 'Top with the beans, avocado and onion'],
    }),
    newRecipe({
      id: 'sample-cucumber', title: 'Smashed cucumber salad', minutes: 10, makes: 2, vibes: ['lunch', 'snack'], cookedOn: ago(24, 19, 6),
      ingredients: ['2 cucumbers', '2 cloves garlic', '1 tbsp vinegar', '1 tbsp soy sauce', '1 tsp sesame seeds', '1 tsp chili oil'],
      steps: ['Smash the cucumbers and tear them into pieces', 'Salt them for 10 minutes, then drain', 'Toss with everything else'],
    }),
    newRecipe({
      id: 'sample-cookies', title: 'Miso chocolate cookies', minutes: 35, makes: 12, vibes: ['dessert'], cookedOn: ago(26, 4),
      ingredients: ['120g butter', '150g sugar', '1 egg', '1 tbsp miso', '180g flour', '100g dark chocolate'],
      steps: ['Beat the butter, sugar and miso', 'Mix in the egg, then the flour and chocolate', 'Bake at 180C for 11 minutes'],
    }),
    newRecipe({
      id: 'sample-curry', title: 'Pumpkin chickpea curry', minutes: 40, makes: 4, vibes: ['dinner'], cookedOn: ago(28, 13, 1),
      ingredients: ['400g pumpkin', '1 can chickpeas', '1 can coconut milk', '1 onion', '3 cloves garlic', '1 piece ginger', '2 tbsp curry powder', '1 bunch cilantro'],
      steps: ['Soften the onion, garlic and ginger', 'Toast the curry powder for a minute', 'Add the pumpkin, chickpeas and coconut milk and simmer for 25 minutes', 'Finish with plenty of cilantro'],
    }),
    newRecipe({
      id: 'sample-cod', title: 'Miso black cod', shelf: 'wantToTry', vibes: ['dinner'], source: 'restaurant', restaurant: 'the sushi place downtown',
      notes: 'Sweet, almost caramel on top. Flaky all the way through.',
    }),
    newRecipe({
      id: 'sample-mousse', title: 'Tofu chocolate mousse', shelf: 'wantToTry', minutes: 130, makes: 6, vibes: ['dessert'],
      ingredients: ['180g dark chocolate', '600g silken tofu', '1/3 cup maple syrup', '1 tsp vanilla'],
      steps: ['Melt the chocolate', 'Blend it with everything else', 'Chill for 2 hours'],
    }),
  ]
  let book = recipes.reduce(saveRecipe, emptyBook())
  for (const id of ['sample-pancakes', 'sample-eggs', 'sample-noodles']) book = place(book, id, 0)
  book = addToPlan(book, [{ day: today(), slot: 'dinner', recipeId: 'sample-rice' }, { day: addDays(today(), 1), slot: 'lunch', recipeId: 'sample-eggs' }])
  // The recipes above were cooked on these days, so the calendar isn't empty.
  const meals = recipes.flatMap((r) => r.cookedOn.map((day, i) => ({ id: `${r.id}-${i}`, day, title: r.title, recipeId: r.id, photo: null })))
  return { ...book, meals, pantry }
}
