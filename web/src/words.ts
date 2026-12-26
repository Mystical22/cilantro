/**
 * The cilantro voice, all in one place.
 * Jokes go on titles, lists and fun buttons. Save, Cancel, Delete and form labels stay plain.
 */
export const words = {
  welcome: 'Welcome to Cilantro',
  welcomeDetail: 'A recipe book for the things you cook, and the things you keep meaning to.',
  tour: [
    ['d_noodles', 'Keep your recipes', 'Paste a caption, a link or messy notes and it gets trimmed into a recipe, with its own little painting.'],
    ['d_cookies', 'Find your favorites', 'Compare two dishes at a time, and your best ones rise to the top.'],
    ['spinach', 'Cook what you have', "Say what's at home and see which recipes you can make tonight. Fridge photos are coming soon."],
    ['milk', 'Plan and shop', 'Drag dishes into your week, then get one tidy grocery list for all of them.'],
    ['d_salad', 'Remember your meals', 'Log what you ate, with a photo if you like, and watch your calendar fill up.'],
  ],
  credit: 'inspired by @jn3yni and pinterest',

  garden: 'Recipes',
  kitchen: 'Plan',
  harvest: 'Diary',

  mine: 'My recipes',
  wantToTry: 'Want to try',
  mineEmpty: 'No recipes yet. Plant something you cook a lot.',
  wantToTryEmpty: 'Nothing planted yet. Add a dish you want to try.',
  seedling: 'means you want to try it',
  noMatch: 'Nothing growing under that.',
  fromInstagram: 'Picked from Instagram',
  fromRestaurants: 'Transplanted from restaurants',
  fromElsewhere: 'Everything else',
  sample: 'Some of these are samples.',
  startFresh: 'Clear the bed',
  clearSamples: 'Compost the samples?',

  help: 'What can Cilantro do?',
  add: 'Plant a recipe',
  tidyTitle: 'Toss it all in',
  tidyHint: "Paste a recipe, a caption, or a link to a reel or a Short. To say it instead, tap the mic on your phone's keyboard.",
  tidyExample: 'Boil 200g spaghetti, then melt 3 tbsp butter with 2 cloves garlic...',
  addPicture: 'Add a picture of the recipe',
  pictureHint: 'A screenshot or a cookbook page. It gets read on your device. Handwriting is hit or miss.',
  reading: 'Reading between the leaves...',
  checkPicture: 'Pictures can be misread, amounts most of all. Check these against yours.',
  noIngredients: "Read the picture, but couldn't spot the ingredients. Tidy up the text above, then trim it.",
  tidy: 'Trim it into a recipe',
  reelHint: "Instagram doesn't share captions with a link. Open the reel, copy its caption, then come back and paste.",
  openReel: 'Open the reel',
  pasteCaption: 'Paste the caption',
  noPaste: "Your browser didn't allow that. Hold down in the box and choose Paste.",
  looking: 'Having a sniff around that video...',
  openVideo: 'Open the video',
  onlyTitle: "Got the name. For the recipe, open the video and copy its description. If it's only spoken, copy the transcript instead: on a computer, it's under the description, at “Show transcript”.",
  notWritten: "The recipe isn't written in the video's description. Copy the transcript instead: on a computer, it's under the description, at “Show transcript”.",
  noVideo: "Couldn't reach that video. Copy its description or transcript and paste it in here.",
  sizes: { 0.5: ['½', 'Half'], 1: ['1', 'As written'], 2: ['2x', 'Double'] },
  resized: 'Your grocery list follows this size. Steps, cooking times and anything without an amount stay as written.',
  writeUp: 'Write up the recipe',

  cooked: 'I cooked a fresh batch',
  cookedToday: 'Fresh batch cooked',
  rank: 'Do the sniff test',
  rankAgain: 'Redo the sniff test',
  compare: 'Which was more fragrant?',
  skip: 'Leaf it for now',
  deleteRecipe: 'Compost this recipe?',

  pantryTitle: 'What can I make?',
  pantryDetail: "Match your recipes to what's at home",
  pantryExample: 'spinach eggs rice soy sauce...',
  soon: 'Coming soon',
  fridgeTitle: 'Snap your fridge',
  fridgeDetail: "Take a photo of your fridge or grocery haul, and Cilantro will take a guess at what's in it.",
  ready: 'Ripe for tonight',
  nearly: 'Missing a sprig or two',
  notToday: 'Not in season',
  planTitle: 'Plan my week',
  planDetail: 'Drag dishes into breakfast, lunch and dinner',
  planHint: 'Drag a dish to a meal, or tap both.',
  fillTitle: 'Or let it grow by itself',
  plan: 'Plant a plan',
  replan: 'Shake it up',
  shopTitle: 'Grocery run',
  shopDetail: "One list for everything you're cooking",
  ownTitle: 'Anything else?',
  ownExample: '2 lemons, paper towels',
  ownHint: "Type it, or tap the mic on your phone's keyboard and say it.",
  addToList: 'Add to groceries',
  schedule: 'Schedule',
  pickDay: 'Pick a day',
  onList: 'On your grocery list',
  haveAll: 'You have it all',

  logMeal: 'Log a meal',
  noMeals: 'Nothing harvested this day.',
  deleteMeal: 'Compost this meal?',
  backupTitle: 'Save some seeds',
  signInTitle: 'Put down roots',
  signInDetail: "Sign in to keep one recipe book on all your devices. What's here now goes into your account. It's optional, and everything works without it.",
  accountTitle: 'Your roots',
  noAccounts: "Signing in isn't ready yet. Your recipes are saved on this device.",
  photosStay: 'Meal photos stay on the device you added them on.',
  sync: { saving: 'Saving...', saved: 'Everything is saved to your account.', waiting: "You're offline. Changes are safe here and will save when you're back.", failed: '' },
  nutrition: 'Nutrition summary',
  nutritionLeaf: 'Each leaf fills in as more of your meals have that food.',
  nutritionNote: (meals: number) => `From the ingredients in ${meals === 1 ? 'the 1 meal' : `the ${meals} meals`} you logged. Tofu, eggs, beans and nuts count as protein.`,
  nutritionEmpty: 'No leaves here yet. Log a meal that has a recipe with ingredients.',
  cutDish: 'Snip it out',
  cutHint: 'Fit the outline loosely around your dish.',
  cutLost: "Couldn't find a clean edge, so this is an oval. Try moving the outline.",
  earlier: 'Or use an earlier picture',
  noPhoto: 'No picture? It gets a little painting instead.',
  repaint: 'Paint it fresh',
  problem: 'Well, that tasted like soap.',
}

export const listed = (uses: { name: string; recipes: string[] }[]) =>
  uses.map((u) => `${u.name} (${u.recipes.join(', ')})`).join('; ')

export function summary(rank: number | null, timesCooked: number, isWanted: boolean): string {
  if (isWanted) return 'want to try'
  if (!timesCooked) return 'not cooked yet'
  const cooked = `cooked ${timesCooked}x`
  if (!rank) return cooked
  return rank === 1 ? `top of the bunch, ${cooked}` : `no. ${rank} of the bunch, ${cooked}`
}
