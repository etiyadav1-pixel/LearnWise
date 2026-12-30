/* Settings for the whole app. Change the product name or a game rule here, nowhere else. */
(function (root) {
  'use strict';
  var config = {
    brand: 'LearnWise',

    // Seconds allowed per question.
    timers: { '1': 20, '2': 35, '3a': 45, '3b': 45 },

    // Score (in %) needed to open the next level.
    unlockPercent: 70,

    // First correct answer, and how much each further correct answer in a row adds.
    basePoints: 10,
    comboStep: 5,

    // Share of the points kept on the 1st, 2nd, and 3rd-or-later attempt.
    attemptMultipliers: [1, 0.5, 0.25],

    // Right answers in a row that turn the mascot gold.
    goldCombo: 3,

    // Surprise chest: about one in this many passed levels gets the bonus XP.
    chestOneIn: 5,
    chestXp: 20
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = config;
  else root.LW = { config: config };
})(this);
