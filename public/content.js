/*
 * Every level, question and explanation, and everything Leo says. Edit the words here.
 * A level with no questions shows "Coming soon".
 *
 * On a level:
 *   title     its display name. The key never changes: scores are saved under it.
 *   intro     the words on the page that opens from the map: a hook, three things to learn and a line from Leo
 *   brief     true: explanations show only Leo, the title, the meaning and the example. "tip" and "health" stay here unseen,
 *             unless the question has a tip screen. On one question: explain.brief.
 *   slots     the level is a bank of questions, and each try asks one from each slot
 *
 * On a question:
 *   explain.leo        what Leo says on the explanation. Without it he has no bubble.
 *   explain.tipScreen  true: a "Leo's tip" screen follows the explanation, with "health" (if any) above the tip
 *                      Without it the tip is not shown. A level that is not "brief" shows its formula and working on the explanation.
 *   correct   the letter of the right option
 *   added     true: added after the level went live. Results saved on a phone before that are marked without it.
 *   table     a small table under the question: { head: [...], rows: [[...]] }
 *   health    readings to colour green, amber or red. The ranges are in config.js.
 *   reason    the answer in one line. Not shown at the moment.
 *   steps     the guided walkthrough opened from "To work on", one small question per screen. Optional: without
 *             steps, the learner sees the explanation instead. Each step is
 *               { ask: "How much did you spend?", options: ["₹6,000", "120"], answer: "₹6,000" }
 *             The options are shuffled, and "answer" must be one of them, letter for letter.
 *   quick     a smaller practice question. Not shown at the moment.
 * *Stars* around a metric name in an explanation draw the yellow highlighter behind it.
 */
(function (root) {
'use strict';
// The two boxes on the "good or bad" explanations of Level 3.
var COST_AND_RATE = [
  ["Cost: lower is better", ["CPM", "cost per 1,000 impressions"], ["CPC", "cost per click"], ["CPA", "cost per action"]],
  ["Rate: higher is better", ["CTR", "click-through rate"], ["CVR", "conversion rate"]]
];

var levels = [
  {
    key: "1",
    level: 1,
    name: "Level 1",
    title: "Lingo",
    intro: {
      hook: "Know what every ad number means.",
      learn: ["What each metric counts", "Metrics that look alike", "When to use which one"],
      leo: "Big words, small meanings. You'll see."
    },
    brief: true,
    activityAfter: "Q8",
    questions: [
      {
        id: "Q1",
        topic: "Impressions",
        question: "What are Impressions?",
        options: { A: "The number of times your ad was delivered (shown) on screen.", B: "The number of unique people who saw your ad.", C: "The number of audience you targeted in your Meta campaign.", D: "The average number of times a unique user saw your ad." },
        correct: "A",
        explain: {
          title: "Impressions",
          leo: "Seen twice? Counts twice.",
          lead: "Every time your ad appears on a screen, that is one *impression*.",
          visual: {
            type: "rows",
            rows: [
              ["Priya", "saw it 3 times", 3],
              ["Aman", "saw it once", 1],
              ["Rohit", "saw it twice", 2]
            ],
            total: "3 + 1 + 2 = 6 impressions"
          },
          tip: "We count every delivery, even when the same person sees the ad again."
        },
        quick: {
          question: "Priya sees your ad 2 times and Aman sees it 4 times. How many impressions is that?",
          options: { A: "2", B: "4", C: "6", D: "8" },
          correct: "C",
          why: "2 + 4 = 6. Every view counts."
        }
      },
      {
        id: "Q2",
        topic: "Reach",
        question: "What is Reach?",
        options: { A: "The total number of times your ad was shown.", B: "The total number of unique people who saw your ad.", C: "The number of clicks your ad received.", D: "The number of people who engaged with your ad." },
        correct: "B",
        explain: {
          title: "Reach",
          leo: "Count heads, not views.",
          lead: "*Reach* counts people, not views.",
          visual: {
            type: "rows",
            rows: [
              ["Priya", "saw it 3 times", "counts as 1"],
              ["Aman", "saw it once", "counts as 1"],
              ["Rohit", "saw it twice", "counts as 1"]
            ],
            total: "3 people = a reach of 3"
          },
          tip: "Each person is counted once, however many times they see the ad."
        },
        quick: {
          question: "Meera sees your ad 5 times and Kabir sees it once. What is the reach?",
          options: { A: "2", B: "5", C: "6", D: "1" },
          correct: "A",
          why: "Two different people saw it, so the reach is 2."
        }
      },
      {
        id: "Q3",
        topic: "Frequency",
        question: "What is Frequency?",
        options: { A: "The total number of impressions generated.", B: "The average number of times each unique person saw your ad (Impressions ÷ Reach).", C: "The speed at which your budget is consumed daily.", D: "The number of days an ad set remains actively published." },
        correct: "B",
        explain: {
          title: "Frequency",
          leo: "This ad? Again?",
          health: { Frequency: 2 },
          lead: "*Frequency* is how many times each person saw your ad, on average.",
          visual: {
            type: "formula",
            left: "Frequency",
            top: "Impressions",
            bottom: "Reach",
            example: "6 impressions ÷ 3 people = 2"
          },
          tipScreen: true,
          tip: "A high frequency can mean people are tired of your ad. A low one may mean they have not noticed it yet."
        },
        quick: {
          question: "An ad gets 1,000 impressions and reaches 500 people. What is the frequency?",
          options: { A: "0.5", B: "2", C: "5", D: "500" },
          correct: "B",
          why: "1,000 ÷ 500 = 2"
        }
      },
      {
        id: "Q4",
        topic: "Clicks (all)",
        question: "What does Clicks (all) count?",
        options: { A: "Only clicks on the call-to-action button.", B: "Only link clicks that direct users off Meta to an external website.", C: "Every single click on the ad, including post likes, comments, shares, profile visits, and link clicks.", D: "Only clicks made by unique individuals." },
        correct: "C",
        explain: {
          title: "Clicks (all)",
          leo: "Even a like counts here.",
          lead: "Every click on the ad counts, wherever it lands.",
          visual: {
            type: "cards",
            cards: [
              ["Like", "+1 click"],
              ["Comment", "+1 click"],
              ["Open the photo", "+1 click"],
              ["Shop Now", "+1 click"]
            ],
            total: "4 taps = 4 *clicks (all)*"
          },
          tip: "Clicks (all) shows how much people engage, but not all of these clicks visit your website."
        },
        quick: {
          question: "Someone likes your post, shares it, and taps \"Shop Now\". How many Clicks (all) is that?",
          options: { A: "1", B: "2", C: "0", D: "3" },
          correct: "D",
          why: "Like + share + Shop Now = 3 clicks."
        }
      },
      {
        id: "Q5",
        topic: "Link Clicks",
        question: "What does Link Clicks count?",
        options: { A: "All reactions, comments, and shares on the ad.", B: "Only clicks that result in an immediate purchase.", C: "Clicks on links that direct users to select destinations (e.g. website, app store, messaging app).", D: "The total number of unique people who clicked." },
        correct: "C",
        explain: {
          title: "Link Clicks",
          leo: "Likes don't count here.",
          lead: "A *link click* takes the person to the place you chose, such as your website or app.",
          visual: {
            type: "steps",
            steps: [
              ["Tap \"Shop Now\"", "on the ad"],
              ["yourshop.com", "opens"]
            ],
            total: "1 link click"
          },
          tip: "Link clicks leave out likes, comments and profile visits."
        },
        quick: {
          question: "2 people tap \"Shop Now\" and 1 person taps \"Share\". How many link clicks is that?",
          options: { A: "3", B: "2", C: "1", D: "0" },
          correct: "B",
          why: "Only the 2 taps on \"Shop Now\" lead to your website."
        }
      },
      {
        id: "Q6",
        topic: "Unique Clicks (all)",
        question: "What is the difference between Clicks (all) and Unique Clicks (all)?",
        options: { A: "They are the same metric with different names in Ads Manager.", B: "Clicks (all) counts only link clicks; Unique Clicks counts all clicks.", C: "Clicks (all) counts every interaction; Unique Clicks (all) counts the number of unique individuals who clicked.", D: "Unique Clicks counts clicks that occurred during desktop sessions only." },
        correct: "C",
        explain: {
          title: "Unique Clicks (all)",
          leo: "Ten taps, still one person.",
          lead: "*Unique clicks* counts the people who clicked, not the clicks.",
          visual: {
            type: "rows",
            rows: [
              ["Priya", "liked it and tapped the link", "counts as 1"],
              ["Aman", "commented and opened the photo", "counts as 1"],
              ["Rohit", "tapped the link", "counts as 1"]
            ],
            total: "5 clicks (all), 3 unique clicks"
          },
          tip: "Unique clicks is to clicks what reach is to impressions."
        },
        quick: {
          question: "2 people make 7 clicks between them. How many Unique Clicks (all) is that?",
          options: { A: "7", B: "14", C: "2", D: "9" },
          correct: "C",
          why: "Two people clicked, so it is 2."
        }
      },
      {
        id: "Q7",
        topic: "Landing Page Views",
        question: "What does Landing Page Views count?",
        options: { A: "The number of times someone clicked any link in your ad.", B: "The number of people who saw your landing page in search results.", C: "The number of times a person clicked an ad link and the landing page successfully loaded (Meta Pixel fired).", D: "The total number of page refreshes made by your internal team." },
        correct: "C",
        explain: {
          title: "Landing Page Views",
          leo: "A click isn't a visit yet.",
          lead: "The person did not just click. The page actually opened.",
          visual: {
            type: "steps",
            steps: [
              ["3 link clicks", "tapped the ad"],
              ["Page loading", "1 person leaves"],
              ["2 page views", "page loaded"]
            ],
            total: "3 link clicks, 2 *landing page views*"
          },
          tipScreen: true,
          tip: "If link clicks are much higher than landing page views, your page may be too slow."
        },
        quick: {
          question: "10 people tap your ad link. 3 of them leave before the page loads. How many landing page views is that?",
          options: { A: "7", B: "10", C: "3", D: "13" },
          correct: "A",
          why: "10 − 3 = 7 pages actually loaded."
        }
      },
      {
        id: "Q8",
        topic: "Conversions",
        question: "What is a Conversion in Meta Ads?",
        options: { A: "Any generic click on your ad image.", B: "When someone watches an ad video for more than 3 seconds.", C: "The total number of impressions delivered on mobile feeds.", D: "A specific valuable action a person takes on your website or app that aligns with your campaign goal." },
        correct: "D",
        explain: {
          title: "Conversions",
          leo: "This is the one you wanted.",
          lead: "A *conversion* is the action that matters to your business.",
          visual: {
            type: "cards",
            cards: [
              ["Purchase", "an order is placed"],
              ["Lead form", "contact details sent"],
              ["App install", "app downloaded"],
              ["Payment info", "card details added"]
            ]
          },
          tip: "You decide what counts as a conversion, based on your goal."
        },
        quick: {
          question: "An online shop wants more sales. Which of these is its conversion?",
          options: { A: "A link click", B: "A page scroll", C: "An ad impression", D: "An order" },
          correct: "D",
          why: "The goal is sales, so an order is the conversion."
        }
      },
      {
        id: "Q9",
        topic: "Click-Through Rate (CTR)",
        question: "How is Click-Through Rate (CTR) calculated?",
        options: { A: "(Impressions ÷ Clicks) × 100", B: "(Clicks ÷ Impressions) × 100", C: "(Conversions ÷ Impressions) × 100", D: "Clicks × Impressions" },
        correct: "B",
        explain: {
          title: "Click-Through Rate (CTR)",
          leo: "They saw it. Did they tap?",
          health: { CTR: 1.2 },
          lead: "*CTR* is the share of impressions that turned into a click.",
          visual: {
            type: "formula",
            left: "CTR",
            top: "Clicks",
            bottom: "Impressions",
            times: true,
            example: "12 clicks ÷ 1,000 impressions × 100 = 1.2%"
          },
          tip: "CTR tells you whether your ad makes people stop and tap."
        },
        quick: {
          question: "Your ad gets 10 clicks from 500 impressions. What is the CTR?",
          options: { A: "0.02%", B: "5%", C: "2%", D: "20%" },
          correct: "C",
          why: "(10 ÷ 500) × 100 = 2%"
        }
      },
      {
        id: "Q10",
        topic: "Conversion Rate (CVR)",
        question: "How is Conversion Rate (CVR) calculated?",
        options: { A: "(Conversions ÷ Impressions) × 100", B: "(Conversions ÷ Total Clicks) × 100", C: "(Total Clicks ÷ Conversions) × 100", D: "Conversions × Total Spend" },
        correct: "B",
        explain: {
          title: "Conversion Rate (CVR)",
          leo: "They clicked. Did they act?",
          lead: "*CVR* is the share of clicks that turned into a conversion.",
          visual: {
            type: "formula",
            left: "CVR",
            top: "Conversions",
            bottom: "Clicks",
            times: true,
            example: "High CTR but low CVR? Look at the landing page or the offer."
          },
          tipScreen: true,
          tip: "CTR judges your ad. CVR judges your page and offer."
        },
        quick: {
          question: "20 people click through to your site and 1 of them buys. What is the CVR?",
          options: { A: "1%", B: "5%", C: "20%", D: "0.05%" },
          correct: "B",
          why: "(1 ÷ 20) × 100 = 5%"
        }
      },
      {
        // Added later, so its id is out of order. Ids tie saved answers to questions: never renumber them.
        id: "Q12",
        topic: "CPM",
        reason: "CPM is what you pay for every 1,000 times your ad is shown.",
        question: "What does CPM mean?",
        options: { A: "Cost paid for each click on the ad.", B: "Cost paid for every 1,000 impressions of the ad.", C: "Cost paid for each conversion (purchase) from the ad.", D: "Cost paid for each landing page view from the ad." },
        correct: "B",
        explain: {
          title: "CPM",
          leo: "Views come in packs of 1,000.",
          visual: {
            type: "jar",
            top: "1 impression = your ad shown once.",
            tag: "1,000 gems",
            price: "₹150",
            bottom: "*CPM* = what 1,000 impressions cost you.",
            formula: "Spend ÷ Impressions × 1,000"
          }
        },
        quick: {
          question: "1,000 impressions cost you ₹200. What is your CPM?",
          options: { A: "₹0.20", B: "₹200", C: "₹2,00,000", D: "₹20" },
          correct: "B",
          why: "CPM is the cost of 1,000 impressions, and that is exactly what you paid ₹200 for."
        }
      },
      {
        id: "Q11",
        topic: "CPC & CPA",
        question: "How do CPC and CPA evaluate campaign efficiency?",
        options: { A: "CPC and CPA both measure the exact same cost per impression.", B: "CPC measures cost per traffic click; CPA measures cost per acquired conversion goal.", C: "CPC measures frequency efficiency; CPA measures reach efficiency.", D: "They are only used in non-profit awareness campaigns." },
        correct: "B",
        explain: {
          title: "CPC & CPA",
          leo: "One's for a click. One's for a result.",
          lead: "*CPC* is the cost of one click. *CPA* is the cost of one conversion.",
          visual: {
            type: "cards",
            cards: [
              ["CPC = Spend ÷ Clicks", "₹500 ÷ 100 clicks = ₹5"],
              ["CPA = Spend ÷ Conversions", "₹1,000 ÷ 20 conversions = ₹50"]
            ]
          },
          tipScreen: true,
          tip: "Every step of the journey costs money. Keep your CPA low enough to make a profit."
        },
        quick: {
          question: "You spend ₹2,000 and get 10 sales. What is your CPA?",
          options: { A: "₹20", B: "₹20,000", C: "₹2,000", D: "₹200" },
          correct: "D",
          why: "2,000 ÷ 10 = ₹200 for each sale."
        }
      },
      {
        id: "Q13",
        added: true,
        topic: "ROAS",
        question: "What does ROAS tell you?",
        options: { A: "The profit left after all costs", B: "The amount you pay for each sale", C: "The share of clicks that turn into sales", D: "The sales earned for every ₹1 of ad spend" },
        correct: "D",
        explain: {
          title: "ROAS (Return on Ad Spend)",
          leo: "Money in, sales out.",
          visual: {
            type: "formula",
            left: "ROAS",
            top: "Sales from ads",
            bottom: "Ad spend",
            example: "₹300 in sales ÷ ₹100 of ads = a ROAS of 3"
          },
          tipScreen: true,
          tip: "ROAS counts sales, not profit. Take off your other costs before you celebrate."
        },
        quick: {
          question: "Your ads cost ₹100 and bring in ₹600 in sales. What is your ROAS?",
          options: { A: "6", B: "500", C: "60", D: "0.6" },
          correct: "A",
          why: "600 ÷ 100 = 6"
        }
      }
    ]
  },
  {
    key: "2",
    level: 2,
    name: "Level 2",
    title: "Numbers",
    intro: {
      hook: "Work out the numbers yourself.",
      learn: ["The main formulas", "Which number goes where", "Solving it step by step"],
      leo: "It's mostly division. We'll survive."
    },
    questions: [
      {
        id: "L2_Q1",
        topic: "CTR Calculation",
        question: "A Meta Ads campaign generated 500 clicks from 10,000 impressions. What is the CTR?",
        options: { A: "2%", B: "5%", C: "10%", D: "20%" },
        correct: "B",
        explain: {
          title: "CTR (Click-Through Rate) Calculation",
          leo: "Clicks on top, impressions below.",
          health: { CTR: 5 },
          formula: [
            "CTR = (Clicks ÷ Impressions) × 100"
          ],
          working: [
            "CTR = (500 ÷ 10,000) × 100 = 5%"
          ],
          visual: {
            type: "funnel",
            spend: null,
            impressions: "10,000",
            clicks: "500",
            conversions: null,
            result: "CTR 5%"
          },
          tipScreen: true,
          tip: "CTR evaluates creative appeal: out of 10,000 deliveries, 5% generated clicks."
        },
        steps: [
          { ask: "How many clicks did you get?", options: ["500", "10,000", "5%"], answer: "500" },
          { ask: "How many times was the ad shown?", options: ["500", "10,000", "1,000"], answer: "10,000" },
          { ask: "So what share of the views became clicks?", options: ["500 ÷ 10,000", "10,000 ÷ 500", "500 × 10,000"], answer: "500 ÷ 10,000" }
        ],
        quick: {
          question: "An ad got 300 clicks from 10,000 impressions. What is the CTR?",
          options: { A: "3%", B: "30%", C: "0.3%", D: "33%" },
          correct: "A",
          why: "(300 ÷ 10,000) × 100 = 3%"
        }
      },
      {
        id: "L2_Q2",
        topic: "CVR Calculation",
        question: "A campaign received 2,000 clicks and generated 100 conversions. What is the Conversion Rate?",
        options: { A: "2%", B: "5%", C: "10%", D: "20%" },
        correct: "B",
        explain: {
          title: "Conversion Rate (CVR) Calculation",
          leo: "Conversions on top, clicks below.",
          health: { CVR: 5 },
          formula: [
            "CVR = (Conversions ÷ Clicks) × 100"
          ],
          working: [
            "CVR = (100 ÷ 2,000) × 100 = 5%"
          ],
          visual: {
            type: "funnel",
            spend: null,
            impressions: null,
            clicks: "2,000",
            conversions: "100",
            result: "CVR 5%"
          },
          tipScreen: true,
          tip: "CVR measures website / landing page quality: 5% of traffic completed a purchase."
        },
        steps: [
          { ask: "How many people clicked?", options: ["2,000", "100", "1,900"], answer: "2,000" },
          { ask: "How many of them converted?", options: ["100", "2,000", "200"], answer: "100" },
          { ask: "So what share of the clicks converted?", options: ["100 ÷ 2,000", "2,000 ÷ 100", "2,000 − 100"], answer: "100 ÷ 2,000" }
        ],
        quick: {
          question: "A page got 1,000 clicks and 40 conversions. What is the Conversion Rate?",
          options: { A: "40%", B: "2.5%", C: "4%", D: "25%" },
          correct: "C",
          why: "(40 ÷ 1,000) × 100 = 4%"
        }
      },
      {
        id: "L2_Q3",
        topic: "CPM Calculation",
        question: "A campaign spent ₹2,000 and generated 50,000 impressions. What is the CPM?",
        options: { A: "₹20", B: "₹40", C: "₹50", D: "₹100" },
        correct: "B",
        explain: {
          title: "CPM (Cost per Mille) Calculation",
          leo: "Don't forget the 1,000.",
          formula: [
            "CPM = (Spend ÷ Impressions) × 1,000"
          ],
          working: [
            "CPM = (2,000 ÷ 50,000) × 1,000 = ₹40"
          ],
          visual: {
            type: "funnel",
            spend: "₹2,000",
            impressions: "50,000",
            clicks: null,
            conversions: null,
            result: "CPM ₹40"
          },
          tipScreen: true,
          tip: "Mille means thousand. ₹2,000 for 50k impressions equals ₹40 for every 1,000 deliveries."
        },
        steps: [
          { ask: "How much did you spend?", options: ["₹2,000", "₹50,000", "₹1,000"], answer: "₹2,000" },
          { ask: "How many packs of 1,000 are in 50,000 impressions?", options: ["50", "500", "5"], answer: "50" },
          { ask: "So what is the cost of one pack?", options: ["₹2,000 ÷ 50", "50 ÷ ₹2,000", "₹2,000 × 50"], answer: "₹2,000 ÷ 50" }
        ],
        quick: {
          question: "You spent ₹3,000 for 30,000 impressions. What is the CPM?",
          options: { A: "₹10", B: "₹100", C: "₹1,000", D: "₹90" },
          correct: "B",
          why: "(3,000 ÷ 30,000) × 1,000 = ₹100"
        }
      },
      {
        id: "L2_Q4",
        topic: "CPC Calculation",
        question: "A campaign spent ₹5,000 and generated 1,000 clicks. What is the CPC?",
        options: { A: "₹2", B: "₹5", C: "₹10", D: "₹50" },
        correct: "B",
        explain: {
          title: "CPC (Cost per Click) Calculation",
          leo: "Spend divided by clicks. That's it.",
          formula: [
            "CPC = Spend ÷ Clicks"
          ],
          working: [
            "CPC = 5,000 ÷ 1,000 = ₹5"
          ],
          visual: {
            type: "funnel",
            spend: "₹5,000",
            impressions: null,
            clicks: "1,000",
            conversions: null,
            result: "CPC ₹5"
          },
          tipScreen: true,
          tip: "CPC measures direct acquisition cost per click to your target website."
        },
        steps: [
          { ask: "How much did you spend?", options: ["₹5,000", "₹1,000", "₹6,000"], answer: "₹5,000" },
          { ask: "How many clicks did that buy?", options: ["1,000", "5,000", "5"], answer: "1,000" },
          { ask: "So what is the cost of one click?", options: ["₹5,000 ÷ 1,000", "1,000 ÷ ₹5,000", "₹5,000 × 1,000"], answer: "₹5,000 ÷ 1,000" }
        ],
        quick: {
          question: "You spent ₹1,200 and got 100 clicks. What is the CPC?",
          options: { A: "₹8", B: "₹120", C: "₹10", D: "₹12" },
          correct: "D",
          why: "1,200 ÷ 100 = ₹12"
        }
      },
      {
        id: "L2_Q5",
        topic: "CPA Calculation",
        question: "A campaign spent ₹6,000 and generated 120 conversions. What is the CPA?",
        options: { A: "₹20", B: "₹40", C: "₹50", D: "₹60" },
        correct: "C",
        explain: {
          title: "CPA (Cost per Acquisition) Calculation",
          leo: "Like CPC, but for results.",
          formula: [
            "CPA = Spend ÷ Conversions"
          ],
          working: [
            "CPA = 6,000 ÷ 120 = ₹50"
          ],
          visual: {
            type: "funnel",
            spend: "₹6,000",
            impressions: null,
            clicks: null,
            conversions: "120",
            result: "CPA ₹50"
          },
          tipScreen: true,
          tip: "Keeping CPA below your product margin is the key to profitable advertising."
        },
        steps: [
          { ask: "How much did you spend?", options: ["₹6,000", "₹120", "₹50"], answer: "₹6,000" },
          { ask: "How many sales did you get?", options: ["120", "6,000", "60"], answer: "120" },
          { ask: "So what is the cost per sale?", options: ["₹6,000 ÷ 120", "120 ÷ ₹6,000", "₹6,000 × 120"], answer: "₹6,000 ÷ 120" }
        ],
        quick: {
          question: "You spent ₹4,000 and got 50 conversions. What is the CPA?",
          options: { A: "₹80", B: "₹125", C: "₹50", D: "₹200" },
          correct: "A",
          why: "4,000 ÷ 50 = ₹80"
        }
      },
      {
        id: "L2_Q6",
        topic: "Frequency Calculation",
        question: "A Meta Ads campaign generated 30,000 impressions and reached 10,000 unique people. What is the average frequency?",
        options: { A: "2", B: "3", C: "4", D: "5" },
        correct: "B",
        explain: {
          title: "Average Frequency Calculation",
          leo: "Total views, shared between people.",
          health: { Frequency: 3 },
          formula: [
            "Frequency = Impressions ÷ Reach"
          ],
          working: [
            "Frequency = 30,000 ÷ 10,000 = 3"
          ],
          visual: {
            type: "reach",
            reach: "10,000",
            frequency: "3",
            impressions: "30,000",
            hot: "frequency"
          },
          tipScreen: true,
          tip: "On average, each unique viewer was shown the ad 3 times."
        },
        quick: {
          question: "12,000 impressions reached 6,000 people. What is the frequency?",
          options: { A: "0.5", B: "6", C: "2", D: "18" },
          correct: "C",
          why: "12,000 ÷ 6,000 = 2"
        }
      },
      {
        id: "L2_Q7",
        topic: "Reach Calculation",
        question: "A Meta Ads campaign generated 40,000 impressions at an average frequency of 4. How many unique people did the campaign reach?",
        options: { A: "8,000", B: "10,000", C: "12,000", D: "16,000" },
        correct: "B",
        explain: {
          title: "Reach Calculation",
          leo: "Same formula, flipped around.",
          health: { Frequency: 4 },
          formula: [
            "Reach = Impressions ÷ Frequency"
          ],
          working: [
            "Reach = 40,000 ÷ 4 = 10,000"
          ],
          visual: {
            type: "reach",
            reach: "10,000",
            frequency: "4",
            impressions: "40,000",
            hot: "reach"
          },
          tipScreen: true,
          tip: "Rearranging Frequency = Impressions ÷ Reach gives Reach = Impressions ÷ Frequency."
        },
        quick: {
          question: "An ad got 15,000 impressions at a frequency of 3. What was the reach?",
          options: { A: "45,000", B: "5,000", C: "12,000", D: "3,000" },
          correct: "B",
          why: "15,000 ÷ 3 = 5,000"
        }
      },
      {
        id: "L2_Q8",
        topic: "Impressions from Reach & Frequency",
        question: "A campaign reached 15,000 unique people with an average frequency of 3. What were the total impressions?",
        options: { A: "30,000", B: "35,000", C: "45,000", D: "50,000" },
        correct: "C",
        explain: {
          title: "Impressions Calculation",
          leo: "This time, we multiply.",
          health: { Frequency: 3 },
          formula: [
            "Impressions = Reach × Frequency"
          ],
          working: [
            "Impressions = 15,000 × 3 = 45,000"
          ],
          visual: {
            type: "reach",
            reach: "15,000",
            frequency: "3",
            impressions: "45,000",
            hot: "impressions"
          },
          tipScreen: true,
          tip: "Multiplying unique people reached by the average appearances per person yields total impressions."
        },
        quick: {
          question: "An ad reached 8,000 people, 2 times each on average. How many impressions?",
          options: { A: "4,000", B: "10,000", C: "8,002", D: "16,000" },
          correct: "D",
          why: "8,000 × 2 = 16,000"
        }
      },
      {
        id: "L2_Q9",
        topic: "Spend from CPM",
        question: "A campaign generated 80,000 impressions at a CPM of ₹50. What was the total ad spend?",
        options: { A: "₹2,000", B: "₹3,000", C: "₹4,000", D: "₹5,000" },
        correct: "C",
        explain: {
          title: "Ad Spend from CPM",
          leo: "Think in packs of 1,000.",
          formula: [
            "Spend = (CPM × Impressions) ÷ 1,000"
          ],
          working: [
            "Spend = (50 × 80,000) ÷ 1,000 = ₹4,000"
          ],
          visual: {
            type: "funnel",
            spend: "₹4,000",
            impressions: "80,000",
            clicks: null,
            conversions: null,
            result: "Spend ₹4,000"
          },
          tipScreen: true,
          tip: "80,000 impressions represents 80 batches of 1,000. At ₹50 per thousand, 80 × ₹50 = ₹4,000."
        },
        quick: {
          question: "You bought 20,000 impressions at a CPM of ₹100. What did you spend?",
          options: { A: "₹2,000", B: "₹200", C: "₹20,000", D: "₹5,000" },
          correct: "A",
          why: "(100 × 20,000) ÷ 1,000 = ₹2,000"
        }
      },
      {
        id: "L2_Q10",
        topic: "Conversions from CVR",
        question: "A campaign received 2,500 clicks and recorded a Conversion Rate (CVR) of 4%. How many conversions did the campaign generate?",
        options: { A: "50", B: "75", C: "100", D: "125" },
        correct: "C",
        explain: {
          title: "Conversions from CVR",
          leo: "Take that percentage of the clicks.",
          health: { CVR: 4 },
          formula: [
            "Conversions = Clicks × CVR"
          ],
          working: [
            "Conversions = 2,500 × 4% = 100"
          ],
          visual: {
            type: "funnel",
            spend: null,
            impressions: null,
            clicks: "2,500",
            conversions: "100",
            result: "100 conversions"
          },
          tipScreen: true,
          tip: "4% of 2,500 means 4 for every 100 clicks: 25 × 4 = 100 conversions."
        },
        quick: {
          question: "A page got 600 clicks and converts at 5%. How many conversions?",
          options: { A: "12", B: "120", C: "30", D: "60" },
          correct: "C",
          why: "600 × 5% = 30"
        }
      },
      {
        id: "L2_Q11",
        added: true,
        topic: "ROAS Calculation",
        question: "You spent ₹5,000 on ads and made ₹20,000 in sales. What is your ROAS?",
        options: { A: "4", B: "0.25", C: "3", D: "15" },
        correct: "A",
        explain: {
          brief: true,
          title: "ROAS Calculation",
          leo: "Sales on top, spend below.",
          visual: {
            type: "formula",
            left: "ROAS",
            top: "Sales from ads",
            bottom: "Ad spend",
            example: "₹20,000 ÷ ₹5,000 = 4, so ₹1 of ads brought in ₹4 of sales."
          },
          tipScreen: true,
          tip: "Quick check: multiply your ROAS by your ad spend. You should get your sales back."
        },
        quick: {
          question: "You spent ₹2,000 on ads and made ₹6,000 in sales. What is your ROAS?",
          options: { A: "4", B: "0.33", C: "3", D: "12" },
          correct: "C",
          why: "6,000 ÷ 2,000 = 3"
        }
      }
    ]
  },
  {
    key: "3",
    level: 3,
    name: "Level 3",
    title: "Signals",
    intro: {
      hook: "See what a number is trying to tell you.",
      learn: ["Good vs bad changes", "KPIs for each funnel stage", "Comparing two campaigns"],
      leo: "Numbers talk. Some of them complain."
    },
    brief: true,
    questions: [
      {
        id: "L3_Q1",
        topic: "Good vs bad changes",
        question: "Which is good news?",
        options: { A: "CPC went from ₹2 to ₹5", B: "CPM went from ₹200 to ₹500", C: "CTR went from 2% to 5%", D: "CPA went from ₹300 to ₹500" },
        correct: "C",
        explain: {
          title: "Which way is better?",
          leo: "Up is not always good.",
          visual: {
            type: "boxes",
            boxes: COST_AND_RATE,
            total: "ROAS = sales from ads ÷ ad spend. Higher is better."
          },
          tipScreen: true,
          tip: "Starts with \"Cost\"? Keep it low. Ends with \"Rate\"? Push it high."
        },
        quick: {
          question: "Which is good news?",
          options: { A: "CPA went from ₹400 to ₹250", B: "CPC went from ₹3 to ₹6", C: "CTR went from 4% to 2%", D: "CPM went from ₹100 to ₹300" },
          correct: "A",
          why: "CPA is a cost, so a fall is good news."
        }
      },
      {
        id: "L3_Q2",
        topic: "Comparing ROAS",
        question: "Both campaigns spent ₹10,000. A made ₹20,000 in sales and B made ₹50,000. Which has the better ROAS?",
        options: { A: "A, with a ROAS of 2", B: "B, with a ROAS of 5", C: "A, with a ROAS of 5", D: "B, with a ROAS of 2" },
        correct: "B",
        explain: {
          title: "Comparing ROAS",
          leo: "Same spend. Very different sales.",
          visual: {
            type: "table",
            head: ["", "A", "B"],
            rows: [
              ["Spend", "₹10,000", "₹10,000"],
              ["Sales", "₹20,000", "₹50,000"],
              ["ROAS", "2", "5"]
            ],
            hot: 2,
            total: "B earned ₹5 for every ₹1 spent. A earned ₹2."
          },
          tipScreen: true,
          tip: "When two campaigns spend the same, the one with more sales has the higher ROAS."
        },
        quick: {
          question: "Both campaigns spent ₹1,000. A made ₹4,000 in sales and B made ₹3,000. Which has the better ROAS?",
          options: { A: "A, with a ROAS of 3", B: "B, with a ROAS of 3", C: "B, with a ROAS of 4", D: "A, with a ROAS of 4" },
          correct: "D",
          why: "4,000 ÷ 1,000 = 4, and 3,000 ÷ 1,000 = 3"
        }
      },
      {
        id: "L3_Q3",
        topic: "KPI for awareness",
        question: "Your goal is awareness. Which KPI matters most?",
        options: { A: "CPA", B: "Conversion rate", C: "CPC", D: "Reach" },
        correct: "D",
        explain: {
          title: "A KPI for awareness",
          leo: "First, get seen.",
          visual: {
            type: "table",
            head: ["Goal", "KPI to watch"],
            rows: [
              ["Awareness", "Reach"],
              ["Consideration", "CTR"],
              ["Conversions", "Conversion rate"]
            ],
            hot: 0,
            total: "Awareness means being seen, so count the people you reached."
          },
          tipScreen: true,
          tip: "Running an awareness campaign? Check CPM too. It tells you what being seen costs."
        },
        quick: {
          question: "A new brand wants more people to know its name. Which KPI matters most?",
          options: { A: "Conversion rate", B: "Reach", C: "CPA", D: "CPC" },
          correct: "B",
          why: "Reach counts the people who saw the ad."
        }
      },
      {
        id: "L3_Q4",
        topic: "KPI for consideration",
        question: "Your goal is consideration. Which KPI matters most?",
        options: { A: "Reach", B: "CPA", C: "CTR", D: "Frequency" },
        correct: "C",
        explain: {
          title: "A KPI for consideration",
          leo: "They saw it. Do they care?",
          visual: {
            type: "table",
            head: ["Goal", "KPI to watch"],
            rows: [
              ["Awareness", "Reach"],
              ["Consideration", "CTR"],
              ["Conversions", "Conversion rate"]
            ],
            hot: 1,
            total: "Consideration means interest, and a click is a sign of interest."
          },
          tipScreen: true,
          tip: "CTR dropping? Test a new picture or headline, one at a time, so you know what worked."
        },
        quick: {
          question: "You want people to show interest in your product. Which KPI matters most?",
          options: { A: "CTR", B: "Reach", C: "Frequency", D: "CPA" },
          correct: "A",
          why: "CTR shows how often a view turns into a click."
        }
      },
      {
        id: "L3_Q5",
        topic: "Comparing campaigns for reach",
        question: "Goal: reach new people. Same spend.\nCampaign A: reach 40,000, CTR 1%.\nCampaign B: reach 15,000, CTR 3%.",
        options: { A: "A, it reached more people", B: "B, it got a higher CTR", C: "A, it got a lower CTR", D: "B, it reached fewer people" },
        correct: "A",
        explain: {
          title: "Comparing campaigns for reach",
          leo: "The goal picks the winner.",
          visual: {
            type: "table",
            head: ["", "A", "B"],
            rows: [
              ["Reach", "40,000", "15,000"],
              ["CTR", "1%", "3%"]
            ],
            hot: 0,
            total: "The goal is new people, and A reached 25,000 more."
          },
          tipScreen: true,
          tip: "Read the goal before the numbers. It tells you which row to look at."
        },
        quick: {
          question: "Goal: reach new people. Same spend. A reached 9,000 people and B reached 12,000. Which did better?",
          options: { A: "A", B: "They are equal", C: "B", D: "You need the CPA to know" },
          correct: "C",
          why: "B reached 3,000 more people."
        }
      },
      {
        id: "L3_Q6",
        topic: "Comparing campaigns for sales",
        question: "Goal: sales. Same spend.\nCampaign A: CTR 5%, CPA ₹600.\nCampaign B: CTR 2%, CPA ₹300.",
        options: { A: "A, its CTR is higher", B: "B, its CPA is lower", C: "A, its CPA is higher", D: "B, its CTR is lower" },
        correct: "B",
        explain: {
          title: "Comparing campaigns for sales",
          leo: "Clicks are nice. Sales are nicer.",
          visual: {
            type: "table",
            head: ["", "A", "B"],
            rows: [
              ["CTR", "5%", "2%"],
              ["CPA", "₹600", "₹300"]
            ],
            hot: 1,
            total: "B pays half as much for each sale."
          },
          tipScreen: true,
          tip: "Lots of clicks but few sales? Look at what happens after the click."
        },
        quick: {
          question: "Goal: sales. Same spend. A has a CPA of ₹200 and B has a CPA of ₹350. Which did better?",
          options: { A: "B", B: "They are equal", C: "You need the reach to know", D: "A" },
          correct: "D",
          why: "A pays less for each sale."
        }
      },
      {
        id: "L3_Q7",
        topic: "Reading CTR and CPC together",
        question: "Which ad has the best numbers?",
        options: { A: "CTR 5%, CPC ₹5", B: "CTR 2%, CPC ₹2", C: "CTR 2%, CPC ₹5", D: "CTR 5%, CPC ₹2" },
        correct: "D",
        explain: {
          title: "Reading two numbers at once",
          leo: "High rate, low cost. Lovely.",
          visual: {
            type: "boxes",
            boxes: COST_AND_RATE,
            total: "ROAS = sales from ads ÷ ad spend. Higher is better."
          },
          tipScreen: true,
          tip: "Comparing ads? Check one rate and one cost together. Either one alone can fool you."
        },
        quick: {
          question: "Which ad has the best numbers?",
          options: { A: "CTR 1%, CPC ₹4", B: "CTR 3%, CPC ₹4", C: "CTR 3%, CPC ₹1", D: "CTR 1%, CPC ₹1" },
          correct: "C",
          why: "It has the highest rate and the lowest cost."
        }
      },
      {
        id: "L3_Q8",
        topic: "KPI for conversions",
        question: "Your goal is conversions. Which KPI matters most?",
        options: { A: "Impressions", B: "Reach", C: "Conversion rate", D: "CPM" },
        correct: "C",
        explain: {
          title: "A KPI for conversions",
          leo: "Did they do the thing?",
          visual: {
            type: "table",
            head: ["Goal", "KPI to watch"],
            rows: [
              ["Awareness", "Reach"],
              ["Consideration", "CTR"],
              ["Conversions", "Conversion rate"]
            ],
            hot: 2,
            total: "Conversion rate shows how many clicks became the action you wanted."
          },
          tipScreen: true,
          tip: "Choose your main KPI before the campaign starts, so you are not tempted to pick a flattering one later."
        },
        quick: {
          question: "You want more orders from the people who click. Which KPI matters most?",
          options: { A: "Reach", B: "Conversion rate", C: "CPM", D: "Impressions" },
          correct: "B",
          why: "It is the share of clicks that turn into orders."
        }
      },
      {
        id: "L3_Q9",
        topic: "KPIs in funnel order",
        question: "Which order is right for awareness → consideration → conversion?",
        options: { A: "Reach → CTR → CPA", B: "CPA → CTR → Reach", C: "CTR → Reach → CPA", D: "Reach → CPA → CTR" },
        correct: "A",
        explain: {
          title: "KPIs in funnel order",
          leo: "See it, tap it, buy it.",
          visual: {
            type: "steps",
            steps: [
              ["Reach", "awareness: they see it"],
              ["CTR", "consideration: they click"],
              ["CPA", "conversion: they act"]
            ],
            total: "Each stage has its own KPI."
          },
          tipScreen: true,
          tip: "Not sure which KPI to use? Ask where the person is: new, interested or ready to buy."
        },
        quick: {
          question: "Which KPI fits the last stage, conversion?",
          options: { A: "CPA", B: "Reach", C: "CTR", D: "Frequency" },
          correct: "A",
          why: "CPA is the cost of each conversion."
        }
      },
      {
        id: "L3_Q10",
        topic: "Comparing campaigns for visits",
        question: "Goal: website visits. Same spend.\nCampaign A: 2,00,000 impressions, 500 link clicks.\nCampaign B: 50,000 impressions, 1,000 link clicks.",
        options: { A: "A, it had more impressions", B: "B, it got more link clicks", C: "A, it had fewer link clicks", D: "B, it had fewer impressions" },
        correct: "B",
        explain: {
          title: "Comparing campaigns for visits",
          leo: "Big numbers can be a distraction.",
          visual: {
            type: "table",
            head: ["", "A", "B"],
            rows: [
              ["Impressions", "2,00,000", "50,000"],
              ["Link clicks", "500", "1,000"]
            ],
            hot: 1,
            total: "The goal is visits, and B got twice the link clicks."
          },
          tipScreen: true,
          tip: "Want website visits? Compare link clicks, not clicks (all), which also counts likes and comments."
        },
        quick: {
          question: "Goal: website visits. Same spend. A got 300 link clicks and B got 200. Which did better?",
          options: { A: "B", B: "They are equal", C: "You need the reach to know", D: "A" },
          correct: "D",
          why: "A got 100 more link clicks."
        }
      }
    ]
  },
  {
    // These questions used to be Level 3, Parts A and B. The scores table still files them under those names.
    key: "4",
    storedAs: "3a",
    level: 4,
    name: "Level 4",
    title: "Deep Dive",
    intro: {
      hook: "Take on problems with more than one step.",
      learn: ["Using two formulas together", "Finding the missing number", "Checking if your answer makes sense"],
      leo: "Deep breath. One step at a time."
    },
    // Each try asks one question from each slot, in this order. The first try takes the first of each slot, the second
    // try the second, and so on, starting again at the end. So a retake never repeats the try before it.
    slots: [
      ["L3_A_Q1", "L3_A_Q2"],
      ["L3_A_Q3", "L3_A_Q4", "L4_M2", "L4_M3"],
      ["L3_A_Q5", "L3_A_Q6"],
      ["L3_B_Q2", "L3_B_Q1"],
      ["L3_B_Q3", "L3_B_Q4", "L3_B_Q5", "L4_M1"],
      ["L3_A_Q7", "L3_B_Q6", "L3_B_Q7"]
    ],
    questions: [
      {
        id: "L3_A_Q1",
        topic: "Impressions from Spend & CPM",
        question: "You spent ₹15,000. Your CPM is ₹300. How many impressions did you get?",
        options: { A: "50", B: "5,000", C: "50,000", D: "4,500,000" },
        correct: "C",
        explain: {
          title: "Impressions from Spend & CPM",
          leo: "Simpler than it looks. Promise.",
          formula: [
            "Impressions = (Spend ÷ CPM) × 1,000"
          ],
          working: [
            "Impressions = (15,000 ÷ 300) × 1,000 = 50,000"
          ],
          visual: {
            type: "funnel",
            spend: "₹15,000",
            impressions: "50,000",
            clicks: null,
            conversions: null,
            result: "50,000 impressions"
          },
          tipScreen: true,
          tip: "CPM is cost per 1,000 impressions. Dividing spend by CPM gives thousands of impressions; multiply by 1,000 for total impressions."
        },
        quick: {
          question: "You spent ₹8,000 at a CPM of ₹200. How many impressions did you get?",
          options: { A: "4,000", B: "40,000", C: "40", D: "1,600" },
          correct: "B",
          why: "(8,000 ÷ 200) × 1,000 = 40,000"
        }
      },
      {
        id: "L3_A_Q2",
        topic: "CPA from CPC & Conversion Rate",
        question: "CPC is ₹50, conversion rate is 8%. What is your CPA?",
        options: { A: "₹625", B: "₹4", C: "₹400", D: "₹6.25" },
        correct: "A",
        explain: {
          title: "CPA from CPC & Conversion Rate",
          leo: "Simpler than it looks. Promise.",
          health: { CVR: 8 },
          formula: [
            "CPA = CPC ÷ Conversion Rate"
          ],
          working: [
            "CPA = 50 ÷ 0.08 = ₹625"
          ],
          visual: {
            type: "funnel",
            spend: "₹5,000",
            impressions: null,
            clicks: "100",
            conversions: "8",
            result: "CPA ₹625",
            note: "Say you buy 100 clicks"
          },
          tipScreen: true,
          tip: "If it takes ₹50 for 1 click and 8% of clicks convert, you need 1 ÷ 0.08 = 12.5 clicks per conversion, so 12.5 × ₹50 = ₹625."
        },
        quick: {
          question: "CPC is ₹30 and conversion rate is 10%. What is the CPA?",
          options: { A: "₹3", B: "₹33", C: "₹30", D: "₹300" },
          correct: "D",
          why: "30 ÷ 0.10 = ₹300"
        }
      },
      {
        id: "L3_A_Q3",
        topic: "CPA with Distractor Metric (CTR)",
        question: "If CPC is ₹60, CTR is 0.5%, and conversion rate is 20%, what is your CPA?",
        options: { A: "₹12", B: "₹600", C: "₹60,000", D: "₹300" },
        correct: "D",
        explain: {
          title: "Filtering Essential vs Distractor Metrics",
          leo: "Simpler than it looks. Promise.",
          health: { CTR: 0.5, CVR: 20 },
          formula: [
            "CPA = CPC ÷ Conversion Rate"
          ],
          working: ["CPA = 60 ÷ 0.20 = ₹300", "CTR is not needed because CPC is already given"],
          visual: {
            type: "funnel",
            spend: "₹6,000",
            impressions: null,
            clicks: "100",
            conversions: "20",
            result: "CPA ₹300",
            note: "Say you buy 100 clicks"
          },
          tipScreen: true,
          tip: "Watch out for distractors in ad reports! Since cost per click is already known, CTR (creative stop rate) doesn't affect CPA calculation."
        },
        quick: {
          question: "CPC is ₹40, CTR is 1%, and conversion rate is 5%. What is the CPA?",
          options: { A: "₹800", B: "₹4,000", C: "₹200", D: "₹2" },
          correct: "A",
          why: "40 ÷ 0.05 = ₹800. The CTR is not needed."
        }
      },
      {
        id: "L3_A_Q4",
        topic: "CPA with Distractor Metric (CTR)",
        question: "Your CTR is 1.5%, CPC is ₹80, and conversion rate is 10%. What is your CPA?",
        options: { A: "₹8", B: "₹800", C: "₹120", D: "₹53,333" },
        correct: "B",
        explain: {
          title: "CPA Calculation Direct Path",
          leo: "Simpler than it looks. Promise.",
          health: { CTR: 1.5, CVR: 10 },
          formula: [
            "CPA = CPC ÷ Conversion Rate"
          ],
          working: ["CPA = 80 ÷ 0.10 = ₹800", "CTR is not needed because CPC is already given"],
          visual: {
            type: "funnel",
            spend: "₹8,000",
            impressions: null,
            clicks: "100",
            conversions: "10",
            result: "CPA ₹800",
            note: "Say you buy 100 clicks"
          },
          tipScreen: true,
          tip: "With a 10% conversion rate, 1 in 10 clicks converts. 10 clicks × ₹80/click = ₹800 per conversion."
        },
        quick: {
          question: "CTR is 2%, CPC is ₹90, and conversion rate is 10%. What is the CPA?",
          options: { A: "₹9", B: "₹4,500", C: "₹900", D: "₹180" },
          correct: "C",
          why: "90 ÷ 0.10 = ₹900. The CTR is not needed."
        }
      },
      {
        id: "L3_A_Q5",
        topic: "Conversions from Spend, CPC & CVR",
        question: "You spend ₹20,000. Your CPC is ₹100, and conversion rate is 10%. How many conversions did you get?",
        options: { A: "200", B: "2", C: "20", D: "2,000" },
        correct: "C",
        explain: {
          title: "Two-Step Conversions Calculation",
          leo: "Simpler than it looks. Promise.",
          health: { CVR: 10 },
          formula: ["Clicks = Spend ÷ CPC", "Conversions = Clicks × Conversion Rate"],
          working: ["Clicks = 20,000 ÷ 100 = 200", "Conversions = 200 × 10% = 20"],
          visual: {
            type: "funnel",
            spend: "₹20,000",
            impressions: null,
            clicks: "200",
            conversions: "20",
            result: "20 conversions"
          },
          tipScreen: true,
          tip: "Always find traffic volume (Clicks) first, then apply your funnel conversion rate to find outcome volume."
        },
        quick: {
          question: "You spend ₹10,000 at a CPC of ₹50, and 5% of clicks convert. How many conversions?",
          options: { A: "200", B: "10", C: "100", D: "5" },
          correct: "B",
          why: "10,000 ÷ 50 = 200 clicks, and 200 × 5% = 10"
        }
      },
      {
        id: "L3_A_Q6",
        topic: "Conversions from Spend, CPC & CVR",
        question: "You spent ₹12,000. CPC is ₹60. Conversion rate is 5%. How many conversions did you get?",
        options: { A: "10", B: "200", C: "100", D: "40" },
        correct: "A",
        explain: {
          title: "Conversions from Budget & Rates",
          leo: "Simpler than it looks. Promise.",
          health: { CVR: 5 },
          formula: ["Clicks = Spend ÷ CPC", "Conversions = Clicks × Conversion Rate"],
          working: ["Clicks = 12,000 ÷ 60 = 200", "Conversions = 200 × 5% = 10"],
          visual: {
            type: "funnel",
            spend: "₹12,000",
            impressions: null,
            clicks: "200",
            conversions: "10",
            result: "10 conversions"
          },
          tipScreen: true,
          tip: "5% of 200 clicks = 200 × 0.05 = 10 conversions."
        },
        quick: {
          question: "You spend ₹9,000 at a CPC of ₹30, and 10% of clicks convert. How many conversions?",
          options: { A: "300", B: "90", C: "3", D: "30" },
          correct: "D",
          why: "9,000 ÷ 30 = 300 clicks, and 300 × 10% = 30"
        }
      },
      {
        id: "L3_A_Q7",
        topic: "Max Bid CPC from Target CPA & CVR",
        question: "The max money your company wants to spend on each conversion is ₹3,000. The past Click to conversion rate has been around 9%. What is the maximum money that you can spend on a click?",
        options: { A: "₹27", B: "₹33,333", C: "₹2,730", D: "₹270" },
        correct: "D",
        explain: {
          title: "Maximum Allowable CPC (Bid Cap Planning)",
          leo: "Simpler than it looks. Promise.",
          health: { CVR: 9 },
          formula: [
            "Max CPC = Max Target CPA × Conversion Rate"
          ],
          working: [
            "Max CPC = 3,000 × 9% = ₹270"
          ],
          visual: {
            type: "funnel",
            spend: "₹27,000",
            impressions: null,
            clicks: "100",
            conversions: "9",
            result: "Max CPC ₹270",
            note: "Say you buy 100 clicks"
          },
          tipScreen: true,
          tip: "If your target CPA is ₹3,000 and 9% of clicks convert, you can afford to pay up to ₹270 per click to stay profitable."
        },
        quick: {
          question: "You can pay up to ₹2,000 per conversion, and 5% of clicks convert. What is the most you can pay per click?",
          options: { A: "₹100", B: "₹400", C: "₹40,000", D: "₹10" },
          correct: "A",
          why: "2,000 × 5% = ₹100"
        }
      },
      {
        id: "L3_B_Q1",
        topic: "Clicks from Conversions & CVR",
        question: "You got 100 conversions at a CPA of ₹400. Your conversion rate was 10%. How many clicks did you get?",
        options: { A: "10", B: "1,000", C: "4,000", D: "40,000" },
        correct: "B",
        explain: {
          title: "Clicks from Conversions & CVR",
          leo: "Simpler than it looks. Promise.",
          health: { CVR: 10 },
          formula: [
            "Clicks = Conversions ÷ Conversion Rate"
          ],
          working: ["Clicks = 100 ÷ 0.10 = 1,000", "CPA is not needed to find clicks"],
          visual: {
            type: "funnel",
            spend: "₹40,000",
            impressions: null,
            clicks: "1,000",
            conversions: "100",
            result: "1,000 clicks"
          },
          tipScreen: true,
          tip: "If 10% of clicks convert, you need 10 clicks for every 1 conversion: 100 × 10 = 1,000 clicks. CPA is extra info!"
        },
        quick: {
          question: "You got 30 conversions at a 5% conversion rate. How many clicks did you get?",
          options: { A: "150", B: "60", C: "600", D: "6,000" },
          correct: "C",
          why: "30 ÷ 0.05 = 600"
        }
      },
      {
        id: "L3_B_Q2",
        topic: "Clicks from Spend, CPM & CTR",
        question: "You spent ₹10,000. CPM is ₹250 and CTR is 2%. How many clicks did you get?",
        options: { A: "40", B: "40,000", C: "800", D: "8,000" },
        correct: "C",
        explain: {
          title: "Clicks from Spend, CPM & CTR",
          leo: "Simpler than it looks. Promise.",
          health: { CTR: 2 },
          formula: ["Impressions = (Spend ÷ CPM) × 1,000", "Clicks = Impressions × CTR"],
          working: ["Impressions = (10,000 ÷ 250) × 1,000 = 40,000", "Clicks = 40,000 × 2% = 800"],
          visual: {
            type: "funnel",
            spend: "₹10,000",
            impressions: "40,000",
            clicks: "800",
            conversions: null,
            result: "800 clicks"
          },
          tipScreen: true,
          tip: "Spend ₹10,000 at ₹250 CPM gives 40 CPM units = 40,000 impressions. 2% of 40,000 = 800 clicks."
        },
        quick: {
          question: "You spent ₹6,000. CPM is ₹200 and CTR is 1%. How many clicks did you get?",
          options: { A: "30", B: "300", C: "3,000", D: "30,000" },
          correct: "B",
          why: "(6,000 ÷ 200) × 1,000 = 30,000 impressions, and 1% of that is 300"
        }
      },
      {
        id: "L3_B_Q3",
        topic: "CPA from CPM, CTR & CVR",
        question: "If CPM is ₹200, CTR is 2%, and conversion rate is 5%, what is your CPA?",
        options: { A: "₹200", B: "₹10", C: "₹0.20", D: "₹2,000" },
        correct: "A",
        explain: {
          title: "Bridging CPM to CPA",
          leo: "Simpler than it looks. Promise.",
          health: { CTR: 2, CVR: 5 },
          formula: ["CPC = CPM ÷ (1,000 × CTR)", "CPA = CPC ÷ Conversion Rate"],
          working: ["CPC = 200 ÷ (1,000 × 0.02) = ₹10", "CPA = 10 ÷ 0.05 = ₹200"],
          visual: {
            type: "funnel",
            spend: "₹200",
            impressions: "1,000",
            clicks: "20",
            conversions: "1",
            result: "CPA ₹200",
            note: "Say you buy 1,000 impressions"
          },
          tipScreen: true,
          tip: "1,000 impressions with 2% CTR yields 20 clicks for ₹200 (₹10/click). At 5% CVR, 20 clicks produce 1 conversion = ₹200 CPA!"
        },
        quick: {
          question: "CPM is ₹300, CTR is 3%, and conversion rate is 10%. What is the CPA?",
          options: { A: "₹10", B: "₹1,000", C: "₹30", D: "₹100" },
          correct: "D",
          why: "CPC = 300 ÷ 30 = ₹10, and 10 ÷ 0.10 = ₹100"
        }
      },
      {
        id: "L3_B_Q4",
        topic: "CPA from CPM, CTR & CVR",
        question: "CPM is ₹600, CTR is 1.5%, and conversion rate is 5%. What is the CPA?",
        options: { A: "₹40", B: "₹2", C: "₹8,000", D: "₹800" },
        correct: "D",
        explain: {
          title: "CPM to CPA Calculation",
          leo: "Simpler than it looks. Promise.",
          health: { CTR: 1.5, CVR: 5 },
          formula: ["CPC = CPM ÷ (1,000 × CTR)", "CPA = CPC ÷ Conversion Rate"],
          working: ["CPC = 600 ÷ (1,000 × 0.015) = ₹40", "CPA = 40 ÷ 0.05 = ₹800"],
          visual: {
            type: "funnel",
            spend: "₹12,000",
            impressions: "20,000",
            clicks: "300",
            conversions: "15",
            result: "CPA ₹800",
            note: "Say you buy 20,000 impressions"
          },
          tipScreen: true,
          tip: "1,000 impressions produce 15 clicks for ₹600 (₹40 per click). At 5% CVR, you need 20 clicks for 1 conversion: 20 × ₹40 = ₹800."
        },
        quick: {
          question: "CPM is ₹400, CTR is 2%, and conversion rate is 5%. What is the CPA?",
          options: { A: "₹400", B: "₹20", C: "₹4,000", D: "₹800" },
          correct: "A",
          why: "CPC = 400 ÷ 20 = ₹20, and 20 ÷ 0.05 = ₹400"
        }
      },
      {
        id: "L3_B_Q5",
        topic: "CPA from CPM, CTR & CVR",
        question: "CPM is ₹500, CTR is 4%, and conversion rate is 2%. What is the CPA?",
        options: { A: "₹12.50", B: "₹625", C: "₹0.25", D: "₹6,250" },
        correct: "B",
        explain: {
          title: "CPM to CPA Calculation",
          leo: "Simpler than it looks. Promise.",
          health: { CTR: 4, CVR: 2 },
          formula: ["CPC = CPM ÷ (1,000 × CTR)", "CPA = CPC ÷ Conversion Rate"],
          working: ["CPC = 500 ÷ (1,000 × 0.04) = ₹12.50", "CPA = 12.50 ÷ 0.02 = ₹625"],
          visual: {
            type: "funnel",
            spend: "₹5,000",
            impressions: "10,000",
            clicks: "400",
            conversions: "8",
            result: "CPA ₹625",
            note: "Say you buy 10,000 impressions"
          },
          tipScreen: true,
          tip: "1,000 impressions with 4% CTR gives 40 clicks for ₹500 (₹12.50/click). At 2% CVR, 1 conversion takes 50 clicks = 50 × ₹12.50 = ₹625."
        },
        quick: {
          question: "CPM is ₹600, CTR is 4%, and conversion rate is 5%. What is the CPA?",
          options: { A: "₹15", B: "₹750", C: "₹300", D: "₹3,000" },
          correct: "C",
          why: "CPC = 600 ÷ 40 = ₹15, and 15 ÷ 0.05 = ₹300"
        }
      },
      {
        id: "L3_B_Q6",
        topic: "Reverse CPM from CPA, CVR & CTR",
        question: "CPA is ₹500, conversion rate is 4%, and CTR is 2%. What is the CPM?",
        options: { A: "₹20", B: "₹1,000", C: "₹400", D: "₹0.40" },
        correct: "C",
        explain: {
          title: "Reverse Diagnostic: Calculating CPM",
          leo: "Simpler than it looks. Promise.",
          health: { CTR: 2, CVR: 4 },
          formula: ["CPC = CPA × Conversion Rate", "CPM = CPC × CTR × 1,000"],
          working: ["CPC = 500 × 4% = ₹20", "CPM = 20 × 0.02 × 1,000 = ₹400"],
          visual: {
            type: "funnel",
            spend: "₹2,000",
            impressions: "5,000",
            clicks: "100",
            conversions: "4",
            result: "CPM ₹400",
            note: "Say you buy 5,000 impressions"
          },
          tipScreen: true,
          tip: "Work backwards up the funnel: ₹500 CPA at 4% CVR means CPC is ₹20. At 2% CTR, 1,000 impressions yield 20 clicks × ₹20 = ₹400 CPM."
        },
        quick: {
          question: "CPA is ₹200, conversion rate is 5%, and CTR is 3%. What is the CPM?",
          options: { A: "₹10", B: "₹300", C: "₹600", D: "₹30" },
          correct: "B",
          why: "CPC = 200 × 5% = ₹10, and 10 × 0.03 × 1,000 = ₹300"
        }
      },
      {
        id: "L3_B_Q7",
        topic: "Reverse CPM from CPA, CVR & CTR",
        question: "Your CPA is ₹500, and conversion rate is 5%. CTR is 2%. What is your CPM?",
        options: { A: "₹25", B: "₹1,250", C: "₹0.50", D: "₹500" },
        correct: "D",
        explain: {
          title: "Reverse Diagnostic: Calculating CPM",
          leo: "Simpler than it looks. Promise.",
          health: { CTR: 2, CVR: 5 },
          formula: ["CPC = CPA × Conversion Rate", "CPM = CPC × CTR × 1,000"],
          working: ["CPC = 500 × 5% = ₹25", "CPM = 25 × 0.02 × 1,000 = ₹500"],
          visual: {
            type: "funnel",
            spend: "₹2,500",
            impressions: "5,000",
            clicks: "100",
            conversions: "5",
            result: "CPM ₹500",
            note: "Say you buy 5,000 impressions"
          },
          tipScreen: true,
          tip: "₹500 CPA × 5% CVR = ₹25 CPC. 2% CTR on 1,000 impressions = 20 clicks. 20 clicks × ₹25 = ₹500 CPM."
        },
        quick: {
          question: "CPA is ₹400, conversion rate is 10%, and CTR is 1%. What is the CPM?",
          options: { A: "₹40", B: "₹4,000", C: "₹100", D: "₹400" },
          correct: "D",
          why: "CPC = 400 × 10% = ₹40, and 40 × 0.01 × 1,000 = ₹400"
        }
      },
      {
        id: "L4_M1",
        added: true,
        topic: "CPA from CPM, CTR & CVR",
        question: "CPM is ₹400, CTR is 3%, conversion rate is 4%. What is your CPA?",
        options: { A: "₹13", B: "₹33", C: "About ₹333", D: "₹3,333" },
        correct: "C",
        explain: {
          brief: true,
          title: "From CPM to CPA",
          leo: "Simpler than it looks. Promise.",
          visual: {
            type: "table",
            head: ["For 1,000 impressions", ""],
            rows: [
              ["Cost", "₹400"],
              ["Clicks (3%)", "30"],
              ["Sales (4%)", "1.2"]
            ],
            hot: 2,
            total: "₹400 ÷ 1.2 sales = about ₹333"
          },
          tipScreen: true,
          tip: "Stuck? Picture 1,000 impressions and follow them down to sales."
        },
        quick: {
          question: "CPM is ₹300, CTR is 2%, and conversion rate is 5%. What is the CPA?",
          options: { A: "₹15", B: "₹300", C: "₹30", D: "₹3,000" },
          correct: "B",
          why: "1,000 impressions give 20 clicks and 1 sale, for ₹300."
        }
      },
      {
        id: "L4_M2",
        added: true,
        topic: "CPA with Distractor Metric (CTR)",
        question: "CTR is 1%, CPC is ₹40, conversion rate is 12%. What is your CPA?",
        options: { A: "₹4.80", B: "₹480", C: "₹4,000", D: "About ₹333" },
        correct: "D",
        explain: {
          brief: true,
          title: "Spot the number you don't need",
          leo: "Simpler than it looks. Promise.",
          visual: {
            type: "formula",
            left: "CPA",
            top: "CPC",
            bottom: "Conversion rate",
            example: "₹40 ÷ 12% = about ₹333. You don't need the CTR."
          },
          tipScreen: true,
          tip: "Before you start, cross out any number the formula doesn't use."
        },
        quick: {
          question: "CTR is 2%, CPC is ₹20, and conversion rate is 10%. What is the CPA?",
          options: { A: "₹200", B: "₹2", C: "₹400", D: "₹1,000" },
          correct: "A",
          why: "20 ÷ 0.10 = ₹200. The CTR is not needed."
        }
      },
      {
        id: "L4_M3",
        added: true,
        topic: "CPA with Distractor Metric (CTR)",
        question: "CPC is ₹100, CTR is 3%, conversion rate is 15%. What is the CPA?",
        options: { A: "₹15", B: "About ₹667", C: "₹1,500", D: "₹3,333" },
        correct: "B",
        explain: {
          brief: true,
          title: "CPA from CPC",
          leo: "Simpler than it looks. Promise.",
          visual: {
            type: "formula",
            left: "CPA",
            top: "CPC",
            bottom: "Conversion rate",
            example: "₹100 ÷ 15% = about ₹667. You don't need the CTR."
          },
          tipScreen: true,
          tip: "No calculator? 15% is about 1 sale in 7 clicks, so a sale costs roughly 7 times the CPC."
        },
        quick: {
          question: "CPC is ₹50, CTR is 4%, and conversion rate is 20%. What is the CPA?",
          options: { A: "₹10", B: "₹1,000", C: "₹250", D: "₹1,250" },
          correct: "C",
          why: "50 ÷ 0.20 = ₹250. The CTR is not needed."
        }
      }
    ]
  },
  {
    key: "5",
    level: 5,
    name: "Level 5",
    title: "Leaks",
    intro: {
      hook: "Find where people drop off.",
      learn: ["The steps from ad to sale", "Spotting the weak step", "Why people leave there"],
      leo: "They clicked. Then they vanished. Let's investigate."
    },
    questions: []
  },
  {
    key: "6",
    level: 6,
    name: "Level 6",
    title: "Face-off",
    intro: {
      hook: "Two campaigns. Pick the better one.",
      learn: ["Comparing campaigns fairly", "Which metric matters most", "Backing up your choice"],
      leo: "Two campaigns walk in. One gets the budget."
    },
    questions: []
  },
  {
    key: "7",
    level: 7,
    name: "Level 7",
    title: "Fix It",
    intro: {
      hook: "Find the problem, then fix it.",
      learn: ["Naming the real problem", "Making a smart guess about why", "Choosing the right fix"],
      leo: "You've got the clues. Go fix it."
    },
    questions: []
  }
];

// The Pro challenge: always these, in this order. Nothing here is saved. There are no tip screens, so "tip" stays here unseen.
//   level   the level to practise after a miss
//   pair    true: each option is "hypothesis → solution", asked as two boxes, checked together. Remove it to ask a normal question.
var pro = {
  key: "pro",
  name: "Pro challenge",
  title: "Pro challenge",
  brief: true,
  questions: [
    {
      id: "PRO_1",
      level: 1,
      topic: "Reach, impressions & unique clicks",
      question: "One person saw your ad 4 times and clicked it twice. What are your reach, impressions and unique clicks?",
      options: { A: "4, 4, 2", B: "1, 4, 2", C: "4, 1, 1", D: "1, 4, 1" },
      correct: "D",
      explain: {
        title: "People or views?",
        leo: "One person. Busy thumb.",
        visual: {
          type: "table",
          head: ["Metric", "Counts", "Here"],
          rows: [
            ["Reach", "people", "1"],
            ["Impressions", "views", "4"],
            ["Unique clicks", "people", "1"]
          ],
          total: "The 2 clicks came from 1 person, so unique clicks is 1."
        },
        tip: "Reach and unique clicks count people. Impressions count views."
      },
      quick: {
        question: "2 people each saw your ad 3 times. What is the reach?",
        options: { A: "6", B: "2", C: "3", D: "5" },
        correct: "B",
        why: "Reach counts people, and there are 2."
      }
    },
    {
      id: "PRO_2",
      level: 2,
      topic: "Impressions from clicks & CTR",
      question: "You got 300 clicks at a 2% CTR. How many impressions?",
      options: { A: "600", B: "6,000", C: "15,000", D: "1,50,000" },
      correct: "C",
      explain: {
        title: "Impressions from CTR",
        leo: "CTR, flipped around.",
        visual: {
          type: "formula",
          left: "Impressions",
          top: "Clicks",
          bottom: "CTR",
          example: "300 ÷ 2% = 15,000 impressions"
        },
        tip: "Know any two of clicks, CTR and impressions, and you can find the third."
      },
      quick: {
        question: "You got 50 clicks at a 1% CTR. How many impressions?",
        options: { A: "5,000", B: "50", C: "500", D: "50,000" },
        correct: "A",
        why: "50 ÷ 1% = 5,000"
      }
    },
    {
      id: "PRO_3",
      level: 3,
      topic: "CTR from CPM & CPC",
      question: "CPM fell from ₹200 to ₹150, but CPC rose from ₹10 to ₹15. What happened to CTR?",
      options: { A: "It halved", B: "It doubled", C: "It stayed the same", D: "It didn't change much" },
      correct: "A",
      explain: {
        title: "What happened to CTR?",
        leo: "Cheaper views, pricier clicks. Hmm.",
        visual: {
          type: "table",
          head: ["", "Before", "After"],
          rows: [
            ["CPM", "₹200", "₹150"],
            ["CPC", "₹10", "₹15"],
            ["Clicks per 1,000 views", "20", "10"]
          ],
          hot: 2,
          total: "CPM ÷ CPC = clicks per 1,000 views. 20 became 10."
        },
        tip: "CPM down but CPC up? Check your CTR first."
      },
      quick: {
        question: "CPM is ₹100 and CPC is ₹5. How many clicks do 1,000 impressions bring?",
        options: { A: "5", B: "500", C: "50", D: "20" },
        correct: "D",
        why: "100 ÷ 5 = 20"
      }
    },
    {
      id: "PRO_4",
      level: 4,
      topic: "CPA from spend & rates",
      question: "Spend ₹20,000, CPM ₹200, CTR 1%, conversion rate 5%. CPA?",
      options: { A: "₹40", B: "₹4,000", C: "₹200", D: "₹400" },
      correct: "D",
      explain: {
        title: "CPA, one step at a time",
        leo: "Walk down the funnel.",
        visual: {
          type: "table",
          head: ["Step", "You get"],
          rows: [
            ["Impressions", "1,00,000"],
            ["Clicks (1%)", "1,000"],
            ["Sales (5%)", "50"]
          ],
          hot: 2,
          total: "₹20,000 ÷ 50 sales = ₹400"
        },
        tip: "Go one step at a time: impressions, clicks, sales, then cost."
      },
      quick: {
        question: "Spend is ₹1,000, CPC is ₹10, and conversion rate is 10%. What is the CPA?",
        options: { A: "₹10", B: "₹100", C: "₹1", D: "₹1,000" },
        correct: "B",
        why: "1,000 ÷ 10 = 100 clicks, 10 sales, and 1,000 ÷ 10 = ₹100"
      }
    },
    {
      id: "PRO_5",
      level: 4,
      topic: "How CTR affects costs",
      question: "Which statement is true?\nI. A higher CTR always means a lower CPA.\nII. If CPM and CTR both double, CPC stays the same.",
      options: { A: "Only I", B: "Only II", C: "Both", D: "Neither" },
      correct: "B",
      explain: {
        title: "When CPM and CTR both double",
        leo: "\"Always\" is a big word.",
        visual: {
          type: "table",
          head: ["", "Before", "After"],
          rows: [
            ["CPM", "₹200", "₹400"],
            ["CTR", "2%", "4%"],
            ["CPC", "₹10", "₹10"]
          ],
          hot: 2,
          total: "II is true. I is not: clicks that don't buy can't lower CPA."
        },
        tip: "See the word \"always\"? Look for one case that breaks it."
      },
      quick: {
        question: "CPM stays the same and CTR doubles. What happens to CPC?",
        options: { A: "It doubles", B: "It stays the same", C: "It halves", D: "It falls to zero" },
        correct: "C",
        why: "The same cost now buys twice the clicks."
      }
    },
    {
      id: "PRO_6",
      level: 5,
      topic: "Finding the leak",
      question: "Sales went up in December. But where is the leak?",
      table: {
        head: ["", "November", "December"],
        rows: [
          ["Impressions", "1,00,000", "3,00,000"],
          ["Clicks", "2,000", "6,000"],
          ["Page views", "1,600", "4,800"],
          ["Add to carts", "160", "300"],
          ["Purchases", "48", "90"]
        ]
      },
      options: { A: "The ad", B: "Page loading", C: "Product page", D: "Checkout" },
      correct: "C",
      explain: {
        title: "Finding the leak",
        leo: "More sales. Still leaking.",
        visual: {
          type: "table",
          head: ["December", "Should be", "Is"],
          rows: [
            ["Clicks", "6,000", "6,000"],
            ["Page views", "4,800", "4,800"],
            ["Add to carts", "480", "300"]
          ],
          hot: 2,
          total: "Impressions tripled, so every step should triple. Add to carts should be 480 but is 300."
        },
        tip: "Sales up? Still check every step. Growth can hide a leak."
      },
      quick: {
        question: "Clicks doubled, but page views stayed the same. Where is the leak?",
        options: { A: "Page loading", B: "The ad", C: "Checkout", D: "The price" },
        correct: "A",
        why: "People click, but the page does not open."
      }
    },
    {
      id: "PRO_7",
      level: 5,
      topic: "Choosing what to fix",
      question: "What do you fix for January?",
      table: {
        head: ["", "November", "December"],
        rows: [
          ["CTR", "1.5%", "4%"],
          ["Clicks that load the page", "85%", "30%"]
        ]
      },
      options: { A: "Page speed", B: "The ad", C: "The audience", D: "The price" },
      correct: "A",
      explain: {
        title: "Choosing what to fix",
        leo: "They knocked. Nobody opened.",
        visual: {
          type: "table",
          head: ["", "Nov", "Dec"],
          rows: [
            ["CTR", "1.5%", "4%"],
            ["Clicks that load the page", "85%", "30%"]
          ],
          hot: 1,
          total: "More people clicked, but 7 in 10 clicks never saw the page."
        },
        tip: "A great CTR can't save a page that won't load."
      },
      quick: {
        question: "CTR is steady, but fewer clicks load the page than last month. What do you check first?",
        options: { A: "The audience", B: "The budget", C: "The headline", D: "Page speed" },
        correct: "D",
        why: "The clicks arrive, but the page does not open."
      }
    },
    {
      id: "PRO_8",
      level: 6,
      topic: "Which earns more per rupee",
      question: "Both spent ₹10,000.\nA: 20 sales of ₹1,000.\nB: 15 sales of ₹3,000.\nWhich earns more per rupee?",
      options: { A: "A, it has more sales", B: "B, its ROAS is 4.5", C: "A, its CPA is lower", D: "They're equal" },
      correct: "B",
      explain: {
        title: "Earning more per rupee",
        leo: "Fewer sales. Bigger sales.",
        visual: {
          type: "table",
          head: ["", "A", "B"],
          rows: [
            ["Earned", "₹20,000", "₹45,000"],
            ["CPA", "₹500", "₹667"],
            ["ROAS", "2", "4.5"]
          ],
          hot: 2,
          total: "B paid more for each sale, but each sale was worth 3 times as much."
        },
        tip: "Before picking a winner, ask what each sale is worth."
      },
      quick: {
        question: "Both spent ₹1,000. A made 10 sales of ₹200. B made 5 sales of ₹600. Which has the higher ROAS?",
        options: { A: "A", B: "They are equal", C: "B", D: "You need the CTR to know" },
        correct: "C",
        why: "A earned ₹2,000 and B earned ₹3,000."
      }
    },
    {
      id: "PRO_9",
      level: 7,
      pair: true,
      topic: "A tired ad",
      question: "Problem: CTR fell from 2% in November to 0.8% in December. Frequency rose from 2 to 6.",
      options: { A: "The page is slow → Speed up the page", B: "The price is too high → Offer a discount", C: "People are tired of the ad → Show a new ad", D: "The budget is too small → Raise the budget" },
      correct: "C",
      explain: {
        title: "From problem to fix",
        leo: "Six times? I'd look away too.",
        visual: {
          type: "steps",
          steps: [
            ["Problem", "CTR fell, frequency rose"],
            ["Hypothesis", "People are tired of the ad"],
            ["Solution", "Show a new ad"]
          ],
          total: "The same people kept seeing the ad, so fewer of them clicked."
        },
        tip: "Frequency up, CTR down? Your audience may be tired. Show them something new."
      },
      quick: {
        question: "Frequency rose from 2 to 7 and CTR fell. What is the likely reason?",
        options: { A: "The page is slow", B: "People are tired of the ad", C: "The price is too high", D: "Delivery costs too much" },
        correct: "B",
        why: "The same people have seen the same ad many times."
      }
    },
    {
      id: "PRO_10",
      level: 7,
      pair: true,
      topic: "Matching the ad and page",
      question: "Problem: After a new \"70% off\" ad, CTR rose from 1% to 3%, but conversion rate fell from 5% to 1%.",
      options: { A: "The page loads slowly → Compress images", B: "People are tired of the ad → Show the ad more often", C: "The budget is too small → Raise the budget", D: "The page doesn't match the ad → Show the same offer in both" },
      correct: "D",
      explain: {
        title: "Keeping the ad's promise",
        leo: "70% off? I can't find it either.",
        visual: {
          type: "steps",
          steps: [
            ["Problem", "More clicks, but fewer of them buy"],
            ["Hypothesis", "The page doesn't match the ad"],
            ["Solution", "Show the same offer in both"]
          ],
          total: "The new ad won the click, but the page didn't win the sale."
        },
        tip: "Promise in the ad only what your page delivers."
      },
      quick: {
        question: "A new \"50% off\" ad gets more clicks, but fewer of them buy. What is the likely reason?",
        options: { A: "People are tired of the ad", B: "The budget is too small", C: "The page doesn't show the offer", D: "The ad gets too few clicks" },
        correct: "C",
        why: "People clicked for an offer they couldn't find on the page."
      }
    }
  ]
};

// The user-journey activity in Level 1: metrics in the right order, with a clue for each.
var journey = [
  ["Impressions", "Your ad appears on a screen. What counts each time it is shown?"],
  ["Reach", "Those views came from 5 different people. What counts the people?"],
  ["Frequency", "What tells you how many times each person saw it, on average?"],
  ["Clicks (all)", "People like, share, comment and tap. What counts every one of these?"],
  ["Unique Clicks (all)", "5 clicks came from 3 people. What counts the 3 people?"],
  ["Link Clicks", "People tap \"Visit Website\". What counts these taps?"],
  ["Landing Page Views", "The page opens and loads. What counts these visits?"],
  ["Conversions", "People do the thing you wanted, such as buying. What is that called?"]
];

// What Leo says, by moment. One line is picked at random, never the same one twice running.
// {seconds} is the time for this question. A line with "only" is skipped unless it is true at that moment.
var lines = {
  firstVisit: ["Welcome! I'm Leo. Numbers get me excited.", "Welcome! I'm Leo. Cold-blooded, but numbers warm me up.", "Welcome! I'm Leo. Let me help your ad numbers make sense."],
  returning: ["You're back. The numbers missed you.", "Ready to speak marketer?", "Let's pick up where you left off."],
  proStart: ["No hints in here. Just you and the numbers.", "Ten questions. Show me what you've got."],
  thinking: [{ text: "Take your time. Well, {seconds} seconds of it.", only: "timed" }, "Read it twice. Answer once.", "I'd help, but I'm a lizard."],
  step: ["Same idea, smaller question."],
  lastSeconds: ["Tick tock. Budgets burn slower.", "Five seconds. Commit!", "Panic is not a strategy."],
  right: ["Nailed it.", "Correct. Stay humble.", "Someone's been paying attention."],
  combo: [{ text: "Three in a row? Who are you, the algorithm?", only: "three" }, "Going gold. Don't stop now.", "You came back. Retention: excellent."],
  wrongOnce: ["Close. Let's see why.", "Happens to the best of us.", "Wrong one, right effort.", "Second chance. Don't waste it."],
  wrongTwice: ["Jokes aside, this one's tricky.", "Let's go step by step.", "Every expert got this wrong once.", "You've got this."],
  timeUp: ["Time's up. Budget's spent.", "I went grey waiting.", "Too slow. Even for a chameleon."],
  cleared: ["Level cleared! Return on effort: excellent.", { text: "Unlocked. You earned it.", only: "unlocked" }, "Your nodding-along days are numbered."],
  below: ["Great campaigns need a second run.", "Every A/B test needs a B.", "Iterate. That's literally the job."],
  mastered: ["Logged. That one's yours now.", "See? Not so scary up close."]
};

function levelOf(q) { return levels.concat(pro).filter(function (l) { return l.questions.indexOf(q) >= 0; })[0]; }

function byKey(key) {
  for (var i = 0; i < levels.length; i++) if (levels[i].key === key) return levels[i];
  return null;
}

// Results from before Level 3 became one level can still arrive from a phone that was offline.
function oldPart(key) {
  var start = { '3a': 'L3_A_', '3b': 'L3_B_' }[key];
  return start ? { key: key, questions: byKey('4').questions.filter(function (q) { return q.id.indexOf(start) === 0; }) } : null;
}

// The answer in one line.
function reason(q) {
  var sums = (q.explain.working || []).filter(function (w) { return w.indexOf('=') > 0; });
  return (q.reason || sums[sums.length - 1] || q.explain.lead || q.explain.visual.total || q.explain.visual.example).replace(/\*/g, '');
}

var content = {
  levels: levels, pro: pro, journey: journey, lines: lines, byKey: byKey, levelOf: levelOf, oldPart: oldPart, reason: reason,
  playable: levels.filter(function (l) { return l.questions.length; })
};
if (typeof module !== 'undefined' && module.exports) module.exports = content;
else root.LW.content = content;
})(this);
