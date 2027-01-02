/*
 * Leo the chameleon: one picture for each moment. To change a pose, replace its file or change its name here.
 * The pictures are transparent and bottom-aligned, so he never jumps when the pose changes.
 * LW.mascot(pose)      an <img> of that pose
 * LW.loadMascots()     fetches every pose early, so none appears late in a level
 */
(function (LW) {
  'use strict';

  var FOLDER = 'assets/mascot/';
  var POSES = {
    default: '1-default.png',         // welcome, level start, idle
    defaultLeft: '1-default-left.png', // the same, looking left. styles.css shows it on Home, where the headline is on his left
    thinking: '2-thinking.png',       // the timer is running
    thinkingLeft: '2-thinking-left.png', // the same, looking left. styles.css shows it where the question is on his left
    nervous: '3-nervous.png',         // the last seconds
    happy: '4-happy.png',             // right answer
    celebrating: '5-celebrating.png', // several right in a row
    blushing: '6-blushing.png',       // wrong answer
    supportive: '7-supportive.png',   // several wrong in a row
    asleep: '8-asleep.png',           // time ran out
    explaining: '9-explaining.png',   // explanation screen
    trophy: '10-trophy.png',          // level passed
    determined: '11-determined.png',  // level not passed yet
    head: '12-head.png'               // logo, tips, quick check
  };

  LW.mascotSrc = function (pose) { return FOLDER + POSES[pose]; };

  // Decorative: the words beside him always say the same thing, so screen readers skip him.
  LW.mascot = function (pose) {
    return '<img class="mascot" src="' + LW.mascotSrc(pose) + '" width="363" height="303" alt="" draggable="false">';
  };

  var loaded = null;
  LW.loadMascots = function () {
    loaded = loaded || Object.keys(POSES).map(function (pose) {
      var img = new Image();
      img.src = LW.mascotSrc(pose);
      return img;
    });
  };
})(window.LW);
