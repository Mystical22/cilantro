/**
 * The cilantro voice, all in one place.
 * Jokes go on titles, lists and fun buttons. Save, Cancel, Delete and form labels stay plain.
 */
export const words = {
  garden: 'Garden',
  kitchen: 'Kitchen',
  harvest: 'Harvest',

  mine: 'My bunch',
  wantToTry: 'Seedlings',
  mineEmpty: 'Your bunch is empty. Add something you cook a lot.',
  wantToTryEmpty: 'Nothing planted yet. Add a dish you want to try.',
  noMatch: 'Nothing growing under that.',
  fromInstagram: 'Picked from Instagram',
  fromRestaurants: 'Transplanted from restaurants',
  fromElsewhere: 'Everything else',
  sample: 'Some of these are samples.',
  startFresh: 'Clear the bed',
  clearSamples: 'Compost the samples?',

  add: 'Plant a recipe',
  tidyTitle: 'Toss it all in',
  tidyHint: "Paste a recipe, a caption or a link. To say it instead, tap the mic on your phone's keyboard.",
  tidyExample: 'Boil 200g spaghetti, then melt 3 tbsp butter with 2 cloves garlic...',
  tidy: 'Trim it into a recipe',
  reelHint: "Instagram won't hand over the recipe with a link, so copy the caption and paste it in too.",
  writeUp: 'Write up the recipe',

  cooked: 'I cooked a fresh batch',
  rank: 'Do the sniff test',
  rankAgain: 'Redo the sniff test',
  compare: 'Which was more fragrant?',
  skip: 'Leaf it for now',
  deleteRecipe: 'Compost this recipe?',

  pantryTitle: 'What can I make?',
  pantryDetail: "Match your recipes to what's at home",
  pantryExample: 'Half a bag of spinach, 4 eggs, some rice...',
  ready: 'Ripe for tonight',
  nearly: 'Missing a sprig or two',
  notToday: 'Not in season',
  planTitle: 'Plan my week',
  planDetail: 'Meal prep from your own recipes',
  plan: 'Plant a plan',
  replan: 'Shake it up',
  keepPlan: 'Add it to my Harvest',
  shopTitle: 'Grocery run',
  shopDetail: "One list for everything you're cooking",
  shop: 'Bundle my list',

  logMeal: 'Log a meal',
  noMeals: 'Nothing harvested this day.',
  deleteMeal: 'Compost this meal?',
  backupTitle: 'Save some seeds',
  calendarKey: 'Faded dishes are planned, not eaten yet.',
  cutDish: 'Snip it out',
  cutHint: 'Fit the outline loosely around your dish.',
  cutLost: "Couldn't find a clean edge, so this is an oval. Try moving the outline.",
  earlier: 'Or use an earlier picture',
  noPhoto: 'No picture? It gets a little painting instead.',
  repaint: 'Paint it fresh',
  problem: 'Well, that tasted like soap.',
}

export function summary(rank: number | null, timesCooked: number, isSeedling: boolean): string {
  if (isSeedling) return 'seedling, want to try'
  if (!timesCooked) return 'not cooked yet'
  const cooked = `cooked ${timesCooked}x`
  if (!rank) return cooked
  return rank === 1 ? `top of the bunch, ${cooked}` : `no. ${rank} in the bunch, ${cooked}`
}
