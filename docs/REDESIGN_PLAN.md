# Redesign: what was decided

Agreed December 2026. The live settings are in `public/config.js`.

- **Look:** a spiral notebook card on an aqua `#85CED1` background, with a border of background on every side, phones included. Navy text. Kalam for headings, Nunito for reading.
- **Mascot:** Chemi the chameleon only, as 12 pictures in `public/assets/mascot/`. `public/mascot.js` lists which pose goes with which moment.
- **Depth:** five thin page edges and a thicker back cover show to the right of and below the open page. On a turn every sheet moves up one place, so the new page rises from the stack.
- **Navigation:** Home, Levels, About and Leaderboard are divider tabs on the right edge, about three quarters down, each its own muted colour. The current one is brighter and sticks out further. They tuck in during a level and the story. Levels asks a logged-out visitor to log in.
- **Page turn:** forward peels from the bottom-right corner to the left. Going back, the previous page comes in from the bottom-left. Both take 560 ms with the paper sound; reduced motion gets a fade.
- **Levels page:** a pen-drawn path. Done is green with a tick, current is yellow with the mascot standing on it, locked is a dashed outline. Tapping a circle opens a card with Start or Retake.
- **No scrolling:** every screen fits the window (`public/fit.js`). A long screen is split into parts that turn like pages, and anything still too tall is drawn a little smaller. Checked with the browser's own bars counted, from 320×454 (first iPhone SE) and 360×560 up to laptops, and on phones held sideways. Only an unusually short window can still scroll, because text is never drawn below 60% size.
- **Vibration:** 30 ms for right, 40-60-40 for wrong, 60-40-120 for a finished level. The sound button turns it off too. iPhones do not support it.
- **Results screen:** every score gets confetti for about 3 seconds, to support the learner. The sound grows with the score: a short brass ta-da below 90%, a trumpet fanfare for 90–99%, trumpets with a cheering crowd for 100%. Reduced motion gets a still burst. Below 70% still does not open the next level.
- **Result sounds:** in `public/assets/sounds/`, all CC0 from Freesound, trimmed and mixed.
  - `good.m4a`: "Tada Fanfare A" by plasterbrain (https://freesound.org/people/plasterbrain/sounds/397355/)
  - `great.m4a`: "Success Fanfare Trumpets" by FunWithSound (https://freesound.org/people/FunWithSound/sounds/456966/)
  - `perfect.m4a`: the same trumpets with "Clapping Large Crowd at Choir Concert 18" by pluralz (https://freesound.org/people/pluralz/sounds/735578/)
- **Opening story:** a four-page comic about Chemi, shown once after a learner's first login, with Skip on every page and a replay link on About. Learners who have already played do not get it. Words and image paths are in `public/story.js`; the pictures in `public/assets/story/` are placeholders for the final artwork.
- **Name:** AdHue (was LearnWise), with the tagline "Learn to read your ad numbers.", which is also the headline on Home. Both are set in `public/config.js`; `index.html` and `site.webmanifest` repeat them and a test checks they match. The repo, its folders, the saved-data keys and the sign-in addresses keep the old name, because changing those would log people out or lock them out.
- **Voice:** playful in feedback, serious in content. Chemi is witty and dry, never babyish, and always on the learner's side. Short copy, no emoji. His lines are in `lines` in `public/content.js`. Animations stay under 400 ms, except the page turn and the confetti.
- **Colour:** the notebook stays muted. Bright colour is for feedback.
- **Metric colours:** green is healthy, amber is watch, red is fix, always with the word and the range. CTR: under 0.5% fix, 1% or more healthy. CVR: under 2% fix, 5% or more healthy. Frequency: up to 3 healthy, over 4 fix. These are rules of thumb drawn from published averages (WordStream, LocaliQ, agency guides), not official Meta limits. CPM, CPC and CPA stay uncoloured, because what is good depends on the product's margin.
- **Score ring:** grey, filling with colour up to the score. A low score is never shown in red.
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

Still open: the new Level 2 question list.
