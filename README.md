# Cilantro

A recipe book for iPhone. Keep what you cook, save what you want to try, and rank them against each other.

Open `Cilantro.xcodeproj` in Xcode 16 or later and press Run. Core tests: `swift test`.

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

## Next

- [ ] match the app to the screenshots
- [ ] "what can I make?" from ingredients at home
- [ ] add recipes by voice, tidied up by AI
- [ ] recipe cards to send in Messages
- [ ] grocery list and meal prep
- [ ] restaurant dishes
- [ ] save reels from the Instagram share button
