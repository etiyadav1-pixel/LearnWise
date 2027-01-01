/* Settings for the whole app. Change the product name or a game rule here, nowhere else. */
(function (root) {
  'use strict';
  var config = {
    // Also in index.html and site.webmanifest, which cannot read this file. A test checks that they match.
    brand: 'AdHue',
    tagline: 'Learn to read your ad numbers.',
    mascot: 'Leo',

    // Seconds allowed per question.
    timers: { '1': 20, '2': 35, '3': 30, '4': 45 },

    // Seconds allowed per question in a Pro challenge. "table" is for questions with a table to read.
    proTimers: { normal: 60, table: 90 },

    // Tries at each question.
    tries: 2,

    // Questions in a Pro challenge.
    proQuestions: 10,

    // Score (in %) needed to open the next level.
    unlockPercent: 70,

    // First correct answer, and how much each further correct answer in a row adds.
    basePoints: 10,
    comboStep: 5,

    // Share of the points kept on the 1st, 2nd, and 3rd-or-later attempt.
    attemptMultipliers: [1, 0.5, 0.25],

    // Right answers in a row that make the mascot celebrate.
    rowForCelebrating: 3,

    // He looks relaxed for the first seconds of a level, and nervous for the last seconds of every question.
    settleSeconds: 3,
    lastSeconds: 5,

    // When a metric is healthy, needs watching or needs fixing. Rules of thumb for Meta ads: see docs/REDESIGN_PLAN.md.
    // CPM, CPC and CPA are left out on purpose. What is good there depends on the product's margin.
    health: {
      CTR: { unit: '%', fixBelow: 0.5, healthyFrom: 1 },
      CVR: { unit: '%', fixBelow: 2, healthyFrom: 5 },
      Frequency: { unit: '', healthyTo: 3, fixAbove: 4 }
    },

    // Every passed level gets a treasure chest. About one in this many also holds bonus XP.
    chestOneIn: 5,
    chestXp: 20
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = config;
  else root.LW = { config: config };
})(this);
