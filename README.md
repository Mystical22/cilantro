# Cilantro

A recipe book for your phone. Keep what you cook, save what you want to try, and rank them against each other.

It's a website now, in `web/`. The iPhone app it started as is still in `Cilantro/`.

## Website

```
cd web
npm install
npm run dev
```

`npm test` runs the tests and `npm run build` makes the finished site in `web/dist`. To open it on a phone on the same wifi, use `npm run dev -- --host`.

- recipes and photos stay in the browser, with no account or server. Back up or move them from the Profile tab
- on iPhone, use Share, then Add to Home Screen. Safari can clear sites that sit unused for a week, but not ones on the Home Screen
- it works offline after a visit or two
- there's no AI on the website. Tidying, planning and shopping are plain code in `web/src/core`
- the week is planned by dragging dishes onto breakfast, lunch and dinner. The dragging is in `web/src/drag.ts` and works with a mouse, fingers, or by tapping the dish and then the meal
- a YouTube or Shorts link looks up its own title. With a free YouTube key it also reads the recipe out of the description, see `web/.env.example`. Pasting the video's transcript works too, which is rougher but needs no key. Instagram doesn't share captions with a link, so there you copy the caption and tap "Paste the caption"
- a recipe can be added to the grocery list from its card. What's already on the list stays, and shared ingredients add up
- my own recipes are in `web/my-recipes.json`, which git ignores. Visitors see samples

## iPhone app

Needs iOS 27. Open `Cilantro.xcodeproj` in Xcode 27 or later and press Run. Core tests: `swift test`.

## Design

Colors and fonts are all in `web/src/style.css` (app: `Cilantro/Theme.swift`), based on my portfolio site:

- cream paper, thin rules like a printed menu, cilantro green buttons
- food is always a cut-out: your own photo, or a painted drawing if there isn't one
- cut paper edges, no rounded cards
- serif titles, plain sans for everything else
- tap targets at least 44pt
- phones get tabs at the bottom, computers get them in the top bar and wider pages

The iPhone app still has the older dark look.

The drawings are code, in `web/art/draw.js`. After changing one, run `python3 web/art/render.py` (needs Chrome and Pillow). `web/src/core/pictures.ts` picks the drawing for an ingredient. `web/src/core/household.ts` does the same for paper towels, soap and other things that aren't food. Anything without a drawing gets a cilantro leaf.

## Paintings of new recipes

Every new recipe gets its own picture. `web/src/paint/dish.ts` works out what kind of dish it is from the name and ingredients, picks some crockery, and arranges pieces of the ingredients on it. It shares its brushes (`brush.js`) with the drawings above, so they match.

- it's plain code running in the browser, so it's free, private and works offline
- the same recipe always gets the same picture. "Paint it fresh" makes another one
- to teach it an ingredient, add to `pieces`. To teach it a dish, add to `kinds` and draw it in `paintDish`
- your own photo always wins over the painting

## Meal photos

Log a meal in the Diary with a new photo, an earlier one, or none. New photos get cut out in the browser (`web/src/core/cutout.ts`), so they never leave the device. Busy backgrounds can confuse it, so there's also an oval and the whole photo. Pictures that are already cut out, like a subject lifted in the iPhone Photos app, are kept as they are.

## Voice

Text should nod to cilantro whenever it can. It lives in `web/src/words.ts` (app: `Cilantro/Words.swift`).

- the tabs are plain: Recipes, Plan, Diary and Profile
- the main lists have plain names, "My recipes" and "Want to try", so new people get them. Ranking is "the sniff test"
- any rating scale runs from "tastes like soap" to "beautifully fragrant"
- the meaning has to be clear without getting the joke
- Save, Cancel, Delete and form labels stay plain

## Recipes from pictures

"Paste it or say it" also takes screenshots and photos of a recipe. [Tesseract.js](https://github.com/naptha/tesseract.js) reads them in the browser, so pictures never leave the device. It's about 7 MB and only loads when someone adds a picture. `web/src/scan.ts` cleans up the photo, `web/src/core/scan.ts` puts wrapped lines and columns back together. It's good with printed text and bad with handwriting, so the picture stays on screen while you check.

## Accounts

Signing in with Google is optional and keeps one recipe book on several devices. Everything works without it, and the device always has its own copy.

- [Firebase](https://firebase.google.com) holds the accounts and one document per person. The free plan is enough and needs no card
- `web/src/core/merge.ts` fits two copies of a book together, so changes made offline on two devices both survive
- `firestore.rules` lets people open only their own book. Publish it in the Firebase console after changing it
- the project goes in `web/src/firebase-config.ts`. While that's empty, the site has no sign-in
- meal photos stay on the device
- to try it without a real project, run `npx firebase-tools emulators:start --project demo-cilantro` and `VITE_EMULATOR=1 npm run dev`

## Nutrition

The diary shows how a week's or a month's food splits into groups, as a cilantro sprig with a leaf for each: veggies, fruit, grains, protein and dairy. The leaves add up to 100%, counting every food in a logged meal as one helping. Tap one and it opens into a pie of the foods behind it, counted by how many meals had them. It reads the ingredients (`web/src/core/nutrition.ts`), so it works without amounts, and it says what it left out. The sprig is painted with the same brushes as the dishes (`web/src/FoodSprig.tsx`).

## Servings and groceries

A recipe can say how many servings it makes. A dish planned for Friday and Saturday is one batch if one batch is enough, times the number of people you're cooking for. Without servings, every planned day counts as a new batch. In the grocery run, − and + set how many servings of each dish to shop for per person, on top of what's planned. A button under the week puts its dishes on the list, one serving a meal, and taking a dish off the plan takes it off the list too (`web/src/core/groceries.ts`).

Half and Double change the amounts everywhere, but the recipe keeps its own (`web/src/core/scale.ts`). Amounts inside the steps aren't touched.

## AI in the iPhone app

`Cilantro/Core/Chef.swift` uses the model built into iOS, so it's free, private and needs no key. It only runs on iPhones with Apple Intelligence, and not in the simulator. Everything still works by hand without it.

- it tidies recipes, drafts restaurant dishes, plans the week, sorts groceries and names dishes in photos
- amounts and shopping maths are plain code, because the model gets them wrong
- restaurant drafts are rough guesses and should say so

## Instagram

Instagram doesn't let apps read saved reels. On the website, paste the link and caption. In the app, share a reel to Cilantro. Both land in Want to try on the website, and Seedlings in the app.

## Next

- [x] put the website online: https://mystical22.github.io/cilantro/. Every push to `website` tests it and publishes it
- [ ] guess what's at home from a photo of the fridge or a grocery haul. Shown as "coming soon" in Plan. Most likely an online AI, which needs a small server to hide the key, a spending limit, and a note to people that the photo leaves their device
- [x] match it to the screenshots
- [ ] write up videos where the recipe is only spoken. Needs the same online AI as the fridge photos
- [ ] sync between phone and computer. It's built, and waiting for a Firebase project
