/*
 * Leo's story: every word and picture in one place. It is shown once, after a learner's first login.
 *
 * New artwork: replace the files in assets/story/ and keep their names, or change the paths below.
 *   - Any image type works. 1080 × 830 pixels fills a phone panel best.
 *   - Use a white background. White turns clear, so the notebook grid shows through.
 *   - The whole picture always shows. Nothing is cropped on any screen.
 *
 * voice: 'speech' draws a bubble with a tail, 'caption' draws a plain box.
 * by:    who is talking, if it is not the mascot. Only he gets the handwriting.
 * tail:  how far across the panel the tail points, in %, so it reaches whoever is talking.
 * alt:   describes the picture to people who use a screen reader.
 */
(function (LW) {
  'use strict';
  var leo = LW.config.mascot;
  LW.story = {
    title: leo + '’s story',
    skip: 'Skip',
    next: 'Next',
    start: 'Start',
    replay: 'Replay story',

    // The screen before the story, when it is about to start by itself.
    hello: {
      title: 'Hi, I’m ' + leo + '.',
      text: 'Before we start, I\u00A0have a story for you.',
      go: 'Story time'
    },
    // The first Learn / Pro choice after it. "told" is for the whole story, "skipped" for anyone who left early.
    firstChoice: {
      title: 'Where do you want to start?',
      told: 'That’s my story. Now it’s your turn.',
      skipped: 'Now it’s your turn.'
    },

    pages: [
      {
        top: {
          image: 'assets/story/page-1-top.webp', voice: 'speech', tail: 25,
          text: 'This ad is about 2,000 years old.',
          alt: leo + ' the chameleon shows an old painted wall ad for fish sauce in ancient Pompeii.'
        },
        bottom: {
          image: 'assets/story/page-1-bottom.webp', voice: 'speech', tail: 56,
          text: 'I’m older. Much older. But ads always got more attention. Maybe I need a call-to-action.',
          alt: leo + ' points at himself and holds up a tiny sign that says: Look at me!'
        }
      },
      {
        top: {
          image: 'assets/story/page-2-top.webp', voice: 'speech', by: 'shop owner', tail: 81,
          text: 'Half my ad money is wasted. I just don’t know which half.',
          alt: 'A newspaper, a radio and a billboard, next to a worried shop owner losing coins.'
        },
        bottom: {
          image: 'assets/story/page-2-bottom.webp', voice: 'caption',
          text: 'Back then, nobody could tell what was working.',
          alt: 'A soap billboard. ' + leo + ' has blended into it and is barely visible.'
        }
      },
      {
        top: {
          image: 'assets/story/page-3-top.webp', voice: 'caption',
          text: 'Then came digital. Every view, click and sale could be counted.',
          alt: 'A glowing phone counts views, clicks and sales. ' + leo + ' turns bright green.'
        },
        bottom: {
          image: 'assets/story/page-3-bottom.webp', voice: 'caption',
          text: 'But all these numbers made many of us hide… and just nod along.',
          alt: 'A person nods in a meeting while CTR, CPM and ROAS fly around. ' + leo + ' has turned grey.'
        }
      },
      {
        top: {
          image: 'assets/story/page-4-top.webp', voice: 'speech', tail: 52,
          text: 'Not anymore. I’m done blending in.',
          alt: leo + ' in full bright colour with his arms up.'
        },
        bottom: {
          image: 'assets/story/page-4-bottom.webp', voice: 'speech', tail: 40,
          text: 'Let’s learn the language of marketing together, one small step at a time.',
          alt: leo + ' holds out his hand in front of a small staircase with a flag at the top.'
        }
      }
    ]
  };
})(window.LW);
