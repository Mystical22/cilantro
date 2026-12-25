import { addToPlan, deleteRecipe, emptyBook, place, saveRecipe, type Book } from './core/book'
import { addDays, today } from './core/days'
import { newRecipe, type Recipe } from './core/recipe'

export const isSample = (recipe: Recipe) => recipe.id.startsWith('sample-')
const pantry = 'eggs, scallions, soy sauce, sugar, oats'

/** Takes the samples out and leaves everything the user added. */
export function withoutSamples(book: Book): Book {
  const left = book.recipes.filter(isSample).reduce((b, r) => deleteRecipe(b, r.id), book)
  return { ...left, groceries: [], pantry: book.pantry === pantry ? '' : book.pantry }
}

/** What a first-time visitor sees. */
export function sampleBook(): Book {
  const ago = (...days: number[]) => days.map((d) => addDays(today(), -d))
  const recipes = [
    newRecipe({
      id: 'sample-noodles', title: 'Scallion oil noodles', minutes: 15, vibes: ['lunch', 'dinner'], cookedOn: ago(30, 16, 9, 2),
      ingredients: ['200g noodles', '6 scallions', '4 tbsp oil', '2 tbsp soy sauce', '1 tsp sugar'],
      steps: ['Fry the scallions slowly in the oil until crisp and brown', 'Stir in the soy sauce and sugar', 'Boil the noodles, then toss them in the oil'],
    }),
    newRecipe({
      id: 'sample-eggs', title: 'Tomato and egg', minutes: 15, vibes: ['lunch', 'dinner'], cookedOn: ago(21, 12, 5),
      ingredients: ['4 eggs', '3 tomatoes', '2 scallions', '1 tsp sugar', 'salt'],
      steps: ['Scramble the eggs softly and set them aside', 'Cook the tomatoes down until saucy', 'Fold the eggs back in with the scallions'],
      notes: 'More sugar than you think.',
    }),
    newRecipe({
      id: 'sample-pancakes', title: 'Banana oat pancakes', minutes: 20, vibes: ['breakfast'], cookedOn: ago(14, 7),
      ingredients: ['1 banana', '2 eggs', '1/2 cup oats', '1/2 tsp cinnamon'],
      steps: ['Blend everything', 'Fry small pancakes until golden on both sides'],
    }),
    newRecipe({
      id: 'sample-rice', title: 'Cilantro lime rice bowl', minutes: 30, vibes: ['dinner'], cookedOn: ago(11),
      ingredients: ['200g rice', '1 bunch cilantro', '2 limes', '1 can black beans', '1 avocado', '1 red onion'],
      steps: ['Cook the rice', 'Stir in chopped cilantro and lime juice', 'Top with the beans, avocado and onion'],
    }),
    newRecipe({
      id: 'sample-cod', title: 'Miso black cod', shelf: 'wantToTry', vibes: ['dinner'], source: 'restaurant', restaurant: 'the sushi place downtown',
      notes: 'Sweet, almost caramel on top. Flaky all the way through.',
    }),
    newRecipe({
      id: 'sample-mousse', title: 'Tofu chocolate mousse', shelf: 'wantToTry', minutes: 130, vibes: ['dessert'],
      ingredients: ['180g dark chocolate', '600g silken tofu', '1/3 cup maple syrup', '1 tsp vanilla'],
      steps: ['Melt the chocolate', 'Blend it with everything else', 'Chill for 2 hours'],
    }),
  ]
  let book = recipes.reduce(saveRecipe, emptyBook())
  for (const id of ['sample-pancakes', 'sample-eggs', 'sample-noodles']) book = place(book, id, 0)
  book = addToPlan(book, [{ day: today(), recipeId: 'sample-rice' }, { day: addDays(today(), 1), recipeId: 'sample-eggs' }])
  return { ...book, pantry }
}
