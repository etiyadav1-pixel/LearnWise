# Redesign: what was decided

Agreed December 2026. The live settings are in `public/config.js`.

- **Look:** a spiral notebook card on an aqua `#85CED1` background, with a border of background on every side, phones included. Gel-pen ink `#1B2A4A` for headings, questions and outlines; graphite `#2E3440` for body text. Four fonts only: Fraunces 500 for the logo, level names and the main heading of every page; Kalam for questions, their options and the small handwritten notes on Home and About; the font in `--leo-font` (`public/styles.css`) for Leo's bubbles; Inter 400 and 500 for everything else. `public/fit.js` loads whatever Google font `--leo-font` names, so changing it is one line.
- **Mascot:** Leo the chameleon only, as 14 pictures in `public/assets/mascot/`. `public/mascot.js` lists which pose goes with which moment.
- **Depth:** five thin page edges and a thicker back cover show to the right of and below the open page. On a turn every sheet moves up one place, so the new page rises from the stack.
- **Navigation:** Home, Levels, About and Leaderboard are divider tabs on the right edge, about three quarters down, each its own muted colour. The current one is brighter and sticks out further. They tuck in during a level and the story. Levels asks a logged-out visitor to log in.
- **Page turn:** forward peels from the bottom-right corner to the left. Going back, the previous page comes in from the bottom-left. Tapping the bottom-right corner goes on; tapping the bottom-left one goes back to the page before, except during a quiz, its explanations and tips, and practice. The way back steps over the log-in page, the story and a finished quiz. Neither corner takes a tap from a button. A hint points at both corners for about 3 seconds, once on each device. Both take 560 ms with the paper sound; reduced motion gets a fade.
- **Learn or Pro:** Start Learning opens a choice. Learn is the levels page. Pro challenge is 10 random questions from the levels that have some, with two tries and an explanation only after a missed question. Pro is not saved and gives no XP.
- **New here:** on a device nobody has logged in on, Start Learning opens "Create your account". Everyone else gets "Welcome back", and the Log in button at the top always does.
- **Levels page:** seven stepping stones on pencil-hatched water, drawn in SVG. Done is coloured with a tick, current has a thick outline with Leo on it, locked is grey pencil. Tapping any stone, even a locked one, opens that level's own page: a hook, three things to learn, Leo, the level's numbers and one button (Start, Retake, "Pass Level 1 first" or "Coming soon"). Only an open level can be played, whatever the route.
- **Levels:** 1 Lingo, 2 Numbers, 3 Signals, 4 Deep Dive, 5 Leaks, 6 Face-off, 7 Fix It. The old Level 3 (Parts A and B) was multi-step sums, so its 14 questions are now Level 4. Levels 3, 5, 6 and 7 are coming soon. Level 4 is saved in the database as `3a` (`storedAs`), because the scores table accepts only the old names; earlier 3a and 3b results count towards it. A new level needs that table's rule changed first.
- **No scrolling:** every screen fits the window (`public/fit.js`). A long screen is split into parts that turn like pages, and anything still too tall is drawn a little smaller. Checked with the browser's own bars counted, from 320×454 (first iPhone SE) and 360×560 up to laptops, and on phones held sideways. Only an unusually short window can still scroll, because text is never drawn below 60% size.
- **Vibration:** 30 ms for right, 40-60-40 for wrong, 60-40-120 for a finished level. The sound button turns it off too. iPhones do not support it.
- **Results screen:** every score gets confetti for about 3 seconds, to support the learner. The sound grows with the score: a short brass ta-da below 90%, a trumpet fanfare for 90–99%, trumpets with a cheering crowd for 100%. Reduced motion gets a still burst. Below 70% still does not open the next level.
- **Result sounds:** in `public/assets/sounds/`, all CC0 from Freesound, trimmed and mixed.
  - `good.m4a`: "Tada Fanfare A" by plasterbrain (https://freesound.org/people/plasterbrain/sounds/397355/)
  - `great.m4a`: "Success Fanfare Trumpets" by FunWithSound (https://freesound.org/people/FunWithSound/sounds/456966/)
  - `perfect.m4a`: the same trumpets with "Clapping Large Crowd at Choir Concert 18" by pluralz (https://freesound.org/people/pluralz/sounds/735578/)
- **Opening story:** a four-page comic about Leo, shown once after a learner's first login, with Skip on every page and a replay button on About. When it starts by itself, a "Hi, I'm Leo." screen comes first, and the first Learn / Pro choice after it has its own heading and line. A replay has neither. Learners who have already played do not get it. Words and image paths are in `public/story.js`; the pictures in `public/assets/story/` are placeholders for the final artwork.
- **Name:** AdHue (was LearnWise), with the tagline "Ad numbers made easy.", shown under the logo on Home only. The headline there is "Is this ad working? Learn to tell." Both are set in `public/config.js`; `index.html` and `site.webmanifest` repeat them and a test checks they match. The repo, its folders, the saved-data keys and the sign-in addresses keep the old name, because changing those would log people out or lock them out.
- **Voice:** playful in feedback, serious in content. Leo is witty and dry, never babyish, and always on the learner's side. Short copy, no emoji. His lines are in `lines` in `public/content.js`. Animations stay under 400 ms, except the page turn and the confetti.
- **Colour:** the notebook stays muted. Bright colour is for feedback.
- **Metric colours:** green is healthy, amber is watch, red is fix, always with the word and the range. CTR: under 0.5% fix, 1% or more healthy. CVR: under 2% fix, 5% or more healthy. Frequency: up to 3 healthy, over 4 fix. These are rules of thumb drawn from published averages (WordStream, LocaliQ, agency guides), not official Meta limits. CPM, CPC and CPA stay uncoloured, because what is good depends on the product's margin.
- **Score ring:** grey, filling with colour up to the score. A low score is never shown in red.
- **Timer per question:** Level 1 20s, Level 2 35s, Level 4 45s. When time runs out, a chosen option is submitted and marked as usual. With nothing chosen, the question ends and counts as wrong.
- **Two tries:** after a first wrong answer Leo speaks and the learner tries again. Right at the second try earns 10 XP. Wrong twice, or out of time, shows the right option in green and then the question's explanation, gives no XP and adds the metric to "To work on".
- **To work on:** each missed metric is a chip on the results screen. Tapping it runs the question's `steps` from `public/content.js`, one per screen, or shows its explanation card if it has none, then asks the question again with shuffled options. Right moves the chip to "Mastered". This gives no XP and is not saved. Five Level 2 sums have steps so far.
- **Main button:** 48px high, 75% of the page wide, at the bottom of every screen in the same place. Retake is outlined.
- **Leo's tip:** a screen of its own after the explanation, for questions marked `tipScreen` in `public/content.js`. Level 1 explanations show only Leo, the title, the meaning and the example.
- **Unlock:** 70% opens the next level.
- **XP (called points in the code):** 10, then 5 more for each right answer in a row. A wrong answer starts again at 10.
- **Retakes:** 100%, then 50%, then 25%. XP from every attempt adds up. The percentages are not mentioned in the app.
- **Chest:** every passed level shows a chest on the results screen. Tapping it counts up the XP with a short chime. About 1 in 5 also holds 20 bonus XP, which counts on the leaderboard.
- **Answer sounds:** a tiny click for right, nothing for wrong. The speaker button, on every screen, mutes every sound and is remembered.
- **Daily streak:** days in a row with a finished level, by the learner's own calendar.
- **Quitting:** leaving halfway earns nothing and does not use up an attempt.
- **Quick check:** no longer shown; the second try and the walkthrough replace it. The questions are still in `public/content.js`.
- **User journey (Level 1):** no XP.
- **Leaderboard:** Level 1, Level 2, Level 4, Overall. Starts from zero. Your own rank always shows.

Still open: the new Level 2 question list.
