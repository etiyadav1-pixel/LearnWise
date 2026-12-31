/* The game rules, used by both the browser and the server so they can never disagree. */
(function (root) {
  'use strict';
  var isNode = typeof module !== 'undefined' && module.exports;
  var config = isNode ? require('./config.js') : root.LW.config;

  // comboBefore = correct answers in a row before this one.
  function questionPoints(comboBefore) {
    return config.basePoints + config.comboStep * comboBefore;
  }

  function attemptMultiplier(attemptNo) {
    var m = config.attemptMultipliers;
    return m[Math.min(attemptNo, m.length) - 1];
  }

  // answers: { questionId: the letters picked, in order }. 'A' is right or wrong at the first try, 'BA' is B and then A.
  // null means time ran out. A right answer at the second try counts, but starts the combo again.
  function gradeLevel(level, answers, attemptNo) {
    var combo = 0, bestCombo = 0, raw = 0, correct = 0;
    var topics = [], topicOk = {};
    level.questions.forEach(function (q) {
      var picks = String(answers[q.id] || '');
      var ok = picks.length <= config.tries && picks.slice(-1) === q.correct;
      if (!(q.topic in topicOk)) { topics.push(q.topic); topicOk[q.topic] = true; }
      if (picks.length > 1) combo = 0;
      if (ok) {
        raw += questionPoints(combo);
        combo += 1;
        correct += 1;
        bestCombo = Math.max(bestCombo, combo);
      } else {
        combo = 0;
        topicOk[q.topic] = false;
      }
    });
    var total = level.questions.length;
    var passed = (correct / total) * 100 >= config.unlockPercent;
    var percentage = Math.round((correct / total) * 100);
    // 69.6% must not be shown or stored as a passing 70%.
    if (!passed) percentage = Math.min(percentage, config.unlockPercent - 1);
    return {
      correct: correct,
      total: total,
      percentage: percentage,
      passed: passed,
      raw_points: raw,
      multiplier: attemptMultiplier(attemptNo),
      points: Math.round(raw * attemptMultiplier(attemptNo)),
      best_combo: bestCombo,
      mastered: topics.filter(function (t) { return topicOk[t]; }),
      to_work_on: topics.filter(function (t) { return !topicOk[t]; })
    };
  }

  // Bonus XP for a passed level. It depends only on the attempt key, so browser and server always agree.
  function chestBonus(grade, attemptKey) {
    return grade.passed && parseInt(attemptKey.slice(0, 8), 16) % config.chestOneIn === 0 ? config.chestXp : 0;
  }

  // 'healthy', 'watch' or 'fix', plus the three ranges in words.
  function health(metric, value) {
    var h = config.health[metric], u = h.unit;
    if ('healthyTo' in h) {
      return {
        state: value <= h.healthyTo ? 'healthy' : value <= h.fixAbove ? 'watch' : 'fix',
        ranges: { healthy: 'up to ' + h.healthyTo + u, watch: h.healthyTo + '–' + h.fixAbove + u, fix: 'over ' + h.fixAbove + u }
      };
    }
    return {
      state: value >= h.healthyFrom ? 'healthy' : value >= h.fixBelow ? 'watch' : 'fix',
      ranges: { fix: 'under ' + h.fixBelow + u, watch: h.fixBelow + '–' + h.healthyFrom + u, healthy: h.healthyFrom + u + ' or more' }
    };
  }

  // Whole days from date a to date b, both 'YYYY-MM-DD'.
  function daysBetween(a, b) {
    return Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 86400000);
  }

  // Streak after finishing a level on `today`.
  function nextStreak(streak, lastPlayed, today) {
    if (!lastPlayed) return { streak: 1, last: today };
    var gap = daysBetween(lastPlayed, today);
    if (gap <= 0) return { streak: Math.max(streak, 1), last: lastPlayed };
    return { streak: gap === 1 ? streak + 1 : 1, last: today };
  }

  // Streak to show on `today`: gone once a whole day has been missed.
  function visibleStreak(streak, lastPlayed, today) {
    return lastPlayed && daysBetween(lastPlayed, today) <= 1 ? streak : 0;
  }

  var rules = {
    questionPoints: questionPoints,
    attemptMultiplier: attemptMultiplier,
    gradeLevel: gradeLevel,
    chestBonus: chestBonus,
    health: health,
    daysBetween: daysBetween,
    nextStreak: nextStreak,
    visibleStreak: visibleStreak
  };
  if (isNode) module.exports = rules;
  else root.LW.rules = rules;
})(this);
