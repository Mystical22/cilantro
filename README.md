# Cilantro

A recipe book for iPhone. Keep what you cook, save what you want to try, and rank them against each other.

Needs iOS 27. Open `Cilantro.xcodeproj` in Xcode 27 or later and press Run. Core tests: `swift test`.

## Design

Colors and fonts are all in `Cilantro/Theme.swift`, based on my portfolio site:

- warm black background, cream paper, cilantro green accent
- cut paper edges and slight tilts, no rounded cards
- serif titles, typewriter labels
- tap targets at least 44pt

## Voice

Text should nod to cilantro whenever it can. It all lives in `Cilantro/Words.swift`.

- lists are "My bunch" and "Seedlings", ranking is "the sniff test"
- any rating scale runs from "tastes like soap" to "beautifully fragrant"
- the meaning has to be clear without getting the joke
- Save, Cancel, Delete and form labels stay plain

## AI

`Cilantro/Core/Chef.swift` uses the model built into iOS, so it's free, private and needs no key. It only runs on iPhones with Apple Intelligence, and not in the simulator. Everything still works by hand without it.

- it tidies recipes, drafts restaurant dishes, plans the week, sorts groceries and names dishes in photos
- amounts and shopping maths are plain code, because the model gets them wrong
- restaurant drafts are rough guesses and should say so

## Instagram

Instagram doesn't let apps read saved reels. Share a reel to Cilantro instead and it lands in Seedlings.

## Next

- [ ] match the app to the screenshots
- [ ] try voice, camera and photo recognition on a real iPhone
- [ ] app icon
