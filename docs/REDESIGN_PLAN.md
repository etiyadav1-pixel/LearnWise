# Redesign: what was decided

Agreed December 2026. The live settings are in `public/config.js`.

- **Look:** a spiral notebook card on an aqua `#85CED1` background, with a border of background on every side, phones included. Navy text. Kalam for headings, Nunito for reading.
- **Mascot:** the chameleon only, with four faces (cool, happy, oops, thinking) and a trophy pose. He turns gold at 3 in a row.
- **Page turn:** forward peels from the bottom-right corner to the left. Going back, the previous page comes in from the bottom-left. Both take 560 ms with the paper sound; reduced motion gets a fade.
- **Levels page:** a pen-drawn path. Done is green with a tick, current is yellow with the mascot standing on it, locked is a dashed outline. Tapping a circle opens a card with Start or Retake.
- **Small phones:** checked at 375×667 and 390×844. Every question fits without scrolling, before and after answering. Long explanations scroll, with the Next button always in view.
- **Vibration:** 30 ms for right, 40-60-40 for wrong, 60-40-120 for a finished level. The sound button turns it off too. iPhones do not support it.
- **Results screen:** every score gets confetti for about 3 seconds, to support the learner. The sound grows with the score: a short brass ta-da below 90%, a trumpet fanfare for 90–99%, trumpets with a cheering crowd for 100%. Reduced motion gets a still burst. Below 70% still does not open the next level.
- **Result sounds:** in `public/assets/sounds/`, all CC0 from Freesound, trimmed and mixed.
  - `good.m4a`: "Tada Fanfare A" by plasterbrain (https://freesound.org/people/plasterbrain/sounds/397355/)
  - `great.m4a`: "Success Fanfare Trumpets" by FunWithSound (https://freesound.org/people/FunWithSound/sounds/456966/)
  - `perfect.m4a`: the same trumpets with "Clapping Large Crowd at Choir Concert 18" by pluralz (https://freesound.org/people/pluralz/sounds/735578/)
- **Name:** LearnWise for now, set once in `public/config.js`.
- **Timer per question:** Level 1 20s, Level 2 35s, Level 3 45s. Time out counts as wrong.
- **Unlock:** 70% opens the next level.
- **XP (called points in the code):** 10, then 5 more for each right answer in a row. A wrong answer starts again at 10.
- **Retakes:** 100%, then 50%, then 25%. XP from every attempt adds up.
- **Surprise chest:** about 1 in 5 passed levels gives 20 bonus XP, which counts on the leaderboard.
- **Daily streak:** days in a row with a finished level, by the learner's own calendar.
- **Quitting:** leaving halfway earns nothing and does not use up an attempt.
- **Quick check:** only after a wrong answer. No XP.
- **User journey (Level 1):** no XP.
- **Leaderboard:** Level 1, Level 2, Level 3, Overall. Starts from zero. Your own rank always shows.
- **Level 3** stays playable (Parts A and B). **Level 4** is coming soon.

Still open: the new Level 2 question list, the mascot's name, the final app name.
