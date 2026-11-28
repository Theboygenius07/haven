// All the words in the game, in one place, so teachers and Beat Modules can
// review or change them without touching the logic. Kept short on purpose:
// minimal reading, and every line can be read aloud.

export type SignId = 'buzz' | 'more' | 'grumpy' | 'paying' | 'auto';

export interface Source {
  id: string;
  icon: string;
  title: string;
  says: string;
  who: string;
  /** Can you trust it? The player judges first, then sees this. */
  trust: 'low' | 'high';
  /** Guess before you see it (used to challenge what feels "normal"). */
  guess?: { q: string; options: string[]; answer: number; after: string };
}

export type Speaker = 'velvet' | 'bram' | 'narrator';
export interface Line {
  who: Speaker;
  text: string;
}

export interface SeasonContent {
  /** The trick this season is built around, named in the Chronicle. */
  trick: string;
  /** VYBE's pitch, line by line. */
  intro: Line[];
  /** Questions the ruler can ask before deciding. Each can be asked once. */
  questions: { id: string; ask: string; reply: Line[]; scouts?: boolean }[];
  acceptLabel: string;
  declineLabel: string;
  thanks: Line[];
  refused: Line[];
  /** What the scouts can check before you decide. You only have 2 scouts. */
  sources: Source[];
}

/**
 * Each season VYBE comes back with a different trick, so pupils practise the
 * same skill in new situations. Season mode plays the first one; Kingdom mode
 * plays them in turn.
 */
export const SEASONS: SeasonContent[] = [
  {
    trick: 'A free gift',
    intro: [
      { who: 'velvet', text: 'Ruler of Haven! What a kingdom you are building.' },
      { who: 'velvet', text: 'Farms. A market. A castle that keeps getting taller. VYBE has been watching.' },
      { who: 'velvet', text: 'We would like to invest in you. Have you heard of Flavoured Air?' },
      { who: 'velvet', text: 'Bubblegum. Mango Ice. Blue Razz. It just helps people have fun.' },
      { who: 'velvet', text: 'We will build a Cloud Well in your square. Free. Every kingdom on the coast has one.' },
      { who: 'bram', text: "Free, ruler! And everyone's got one. What's the harm?" },
    ],
    questions: [
      { id: 'free', ask: 'Why is it free?', reply: [{ who: 'velvet', text: 'Think of it as an investment. In our friendship.' }, { who: 'narrator', text: "She didn't really answer that." }] },
      { id: 'inside', ask: "What's actually in it?", reply: [{ who: 'velvet', text: 'Flavour! And fun!' }, { who: 'narrator', text: 'Send your scouts to find out.' }], scouts: true },
    ],
    acceptLabel: 'Deal. My people deserve some fun.',
    declineLabel: 'No. Not in Haven.',
    thanks: [
      { who: 'velvet', text: 'Wonderful! Your people will thank you.' },
      { who: 'bram', text: 'Fun for everyone!' },
    ],
    refused: [
      { who: 'velvet', text: "Pity. We'll set up a stall by your market anyway. Your young folk will find us." },
      { who: 'bram', text: 'Was that wise, ruler? They seemed so friendly.' },
    ],
    sources: [
      { id: 'label', icon: '🏷️', title: "VYBE's label", says: '"Just flavoured air. Totally safe."', who: 'The seller. They make money if you say yes.', trust: 'low' },
      { id: 'alchemist', icon: '⚗️', title: 'The royal tester', says: 'I tested it. It has nicotine in it. Nicotine is addictive: the more you have, the more you need.', who: 'Someone with nothing to sell.', trust: 'high' },
      {
        id: 'coast', icon: '🧭', title: 'Scouts on the road', says: 'They said every kingdom has one. We looked. 8 in 10 kingdoms have never had one.', who: 'Your own people, who checked for themselves.', trust: 'high',
        guess: { q: 'Guess first: how many kingdoms have a Cloud Well?', options: ['Nearly all', 'About half', 'Only 2 in 10'], answer: 2, after: 'Most people guess higher than it really is. VYBE counts on that.' },
      },
      { id: 'prices', icon: '📜', title: 'The small print', says: 'First clouds free. After that you pay, and the price goes up.', who: "VYBE's own deal. True, but they hoped you wouldn't read it.", trust: 'high' },
    ],
  },
  {
    trick: '"Nicotine-free"',
    intro: [
      { who: 'velvet', text: 'Ruler! Lovely to see you again.' },
      { who: 'velvet', text: 'Some people worried about our clouds. So we listened.' },
      { who: 'velvet', text: 'Meet Zero Clouds. Zero nicotine. Zero worries. Just flavour.' },
      { who: 'bram', text: "Zero! You can't say no to zero, ruler." },
    ],
    questions: [
      { id: 'free', ask: 'Is it really zero?', reply: [{ who: 'velvet', text: 'It says so on the jar!' }, { who: 'narrator', text: 'A label is only as honest as whoever wrote it.' }] },
      { id: 'inside', ask: 'Can my scouts check?', reply: [{ who: 'velvet', text: 'If you must.' }], scouts: true },
    ],
    acceptLabel: 'Fine. Zero sounds safe.',
    declineLabel: 'No thanks. Not even zero.',
    thanks: [{ who: 'velvet', text: 'Lovely. The jars arrive tomorrow.' }],
    refused: [{ who: 'velvet', text: 'Your loss. Our stall will stock them anyway.' }],
    sources: [
      { id: 'label', icon: '🏷️', title: 'The jar', says: '"0% nicotine." In big pink letters.', who: 'The seller wrote it.', trust: 'low' },
      { id: 'alchemist', icon: '⚗️', title: 'The royal tester', says: 'I tested 8 jars. 1 had nicotine in it after all, and more than the law allows.', who: 'Someone with nothing to sell.', trust: 'high' },
      { id: 'coast', icon: '🧭', title: 'Scouts on the road', says: 'In the next kingdom, Zero Clouds came first. Then VYBE sold them the strong ones.', who: 'Your own people, who checked.', trust: 'high' },
      { id: 'prices', icon: '📜', title: 'The small print', says: '"Contents may vary."', who: "VYBE's own deal, in very small letters.", trust: 'high' },
    ],
  },
  {
    trick: 'Everyone is doing it',
    intro: [
      { who: 'velvet', text: 'Hear ye! Have you heard Lyra, the most famous bard in the land?' },
      { who: 'velvet', text: 'She sings about VYBE in every town square. Everyone who is anyone has a cloud.' },
      { who: 'velvet', text: "Even Sir Gale, the champion! Don't let Haven be the only kingdom left out." },
      { who: 'bram', text: 'If Sir Gale does it, ruler...' },
    ],
    questions: [
      { id: 'free', ask: 'Does everyone really?', reply: [{ who: 'velvet', text: 'Well. Everyone who matters.' }, { who: 'narrator', text: 'Feeling like everyone is not the same as everyone.' }] },
      { id: 'inside', ask: 'Let my scouts look into it.', reply: [{ who: 'velvet', text: 'Be quick. Lyra is very popular.' }], scouts: true },
    ],
    acceptLabel: "Alright. We won't be left out.",
    declineLabel: "No. We're fine as we are.",
    thanks: [{ who: 'velvet', text: 'Lyra will sing of your wisdom!' }],
    refused: [{ who: 'velvet', text: 'Then Lyra will sing to your young people instead.' }],
    sources: [
      { id: 'label', icon: '🎵', title: "Lyra's song", says: '"Every cool kid in every land, a pink cloud in every hand!"', who: 'VYBE pays Lyra to sing it.', trust: 'low' },
      { id: 'alchemist', icon: '✉️', title: 'A letter from Sir Gale', says: "VYBE paid me to hold one for a painting. I don't even use it.", who: 'The champion himself.', trust: 'high' },
      {
        id: 'coast', icon: '🧭', title: 'Scouts on the road', says: 'Most people in every kingdom we visited have never touched one.', who: 'Your own people, who counted.', trust: 'high',
        guess: { q: 'Guess first: how many young people use clouds?', options: ['Most of them', 'About half', 'Fewer than 1 in 10'], answer: 2, after: 'It feels like everyone when it is all over your feed. It is not.' },
      },
      { id: 'prices', icon: '📜', title: 'The small print', says: '"Paid promotion."', who: 'Written under the poster. Tiny.', trust: 'high' },
    ],
  },
];

export const seasonContent = (season: number): SeasonContent => SEASONS[(season - 1) % SEASONS.length];

export const EMISSARY_NAME = 'Velvet, envoy of VYBE';

/** Your steward comments as things change. They never notice the problem. */
export const STEWARD: Record<string, string> = {
  welcome: 'Welcome, ruler! Haven is small, but it is ours. Tap the glowing plot to build a farm.',
  'q-collect': 'Your farm is earning! Tap the coins to put them in the treasury.',
  'q-house': 'More people means more help. Build a house.',
  'q-market': 'A market will bring in more coins.',
  'q-tower': 'Every kingdom needs eyes on the road. Build a watchtower.',
  'josh-intro': 'See the lad in the green hoodie? That is Josh. He is 14 and plays football every day.',
  'q-castle': 'Haven is growing. Level up your castle!',
  ship: 'A ship with pink sails is coming in. Someone wants to meet you.',
  buzz: 'The people love the clouds! Everyone is smiling.',
  more: 'They are popping to the well a lot more now. Must be the new flavour.',
  grumpy: 'Bit snappy tonight, aren\'t they? They\'re just tired.',
  paying: 'VYBE wants paying now. Only a few coins. Where\'s the harm?',
  auto: 'I set up a standing order with VYBE. Now you don\'t have to decide each morning!',
  denial: 'We\'re not hooked, ruler. We could stop any time we wanted.',
  skipped: "VYBE won't like that, ruler. Their Cloud Legion will march tonight. Train your army!",
  broke: 'The treasury is too low to pay VYBE. There will be no clouds today.',
  closed: 'Done. VYBE is furious. Their peddlers will come up the road at night. And our people will feel it for a few days.',
  withdrawal: 'The first days are the hardest. It gets easier each day.',
  support: 'A Healer\'s House would help them. So would something else to do, like a Games Field.',
  raid: 'The Cloud Legion is marching up the road! To the gate!',
  through: 'Some of them got through. Their clouds hooked someone new.',
  held: 'The gate held! Not one of them got in.',
  easier: 'They are getting their old selves back. Look at the square.',
  clear: 'Clear skies over Haven.',
  slow: 'Coins are down a bit, ruler. Probably the weather.',
  walkout: 'Someone left the Healer\'s House. Nobody checked on them, so they went back to the clouds.',
  cured: 'Someone is back to work, feeling like themselves again!',
  checkup: 'A patient needs a check-up at the Healer\'s House.',
  patient: 'Someone has come to the Healer\'s House. Tap it to examine them.',
  peace: 'Peace, for now. Grow Haven. VYBE always comes back with something new.',
  caravan: 'A pink wagon is coming up the road. VYBE is back.',
  wall: 'The new palisade is up! More land for Haven.',
};

/** What citizens say when you tap them, by how they're doing. Mirrors Josh. */
export const CHATTER: Record<string, string[]> = {
  normal: ['Lovely day, ruler!', 'The market is busy today.', 'Have you seen the new houses?', 'Long live Haven!', 'Fresh bread at the farm!'],
  buzz: ['Mango Ice hits different!', "Everyone's at the well. Come on!", "Just one more. It's free!", 'This is so fun.'],
  more: ['Just popping to the well again.', "It doesn't feel like it used to.", 'I only have it with my mates. Mostly.', 'One more and I will get back to work.'],
  grumpy: ["Where's the cloud cart?!", "Leave me alone. I'm fine.", "I can't focus on anything.", "Don't talk to me till I've had a cloud."],
  denial: ["I'm not hooked. I could stop any time.", "It's just flavoured air.", "Everyone does it. It's normal."],
  withdrawal: ['The first days are rough.', 'Went for a walk instead. It helped.', 'The cravings come and go.', 'Talking to the healer helped.'],
  recovered: ['I feel like me again.', 'I sleep better now.', 'Glad that is over.', 'Fancy a game of football?'],
};

export const SIGN_ORDER: SignId[] = ['buzz', 'more', 'grumpy', 'paying', 'auto'];

/** The Chronicle: what happened in your kingdom, what happened to Josh, and what it's called. */
export const SIGNS: Record<SignId, { icon: string; kingdom: string; josh: string; real: string; name: string }> = {
  buzz: {
    icon: '😄',
    kingdom: 'Everyone loved the first clouds.',
    josh: 'Josh liked the flavours and the feeling.',
    name: 'The buzz',
    real: 'Nicotine gives a quick good feeling. That is what makes it easy to start.',
  },
  more: {
    icon: '🔁',
    kingdom: 'They went to the well more often, and each cloud did less.',
    josh: 'Josh started using it more often, even on his own.',
    name: 'Tolerance',
    real: 'The brain gets used to nicotine, so the buzz fades and it starts to feel like topping up just to feel normal.',
  },
  grumpy: {
    icon: '😠',
    kingdom: 'When the clouds ran out, people got snappy.',
    josh: 'Josh gets irritated when he runs out.',
    name: 'Cravings',
    real: 'Going without can make you irritable, restless or low, with strong cravings. That is withdrawal.',
  },
  paying: {
    icon: '💰',
    kingdom: 'The free clouds stopped. You started paying.',
    josh: 'Now Josh buys his own.',
    name: 'Free, then paid',
    real: 'Free or cheap at first is a sales trick. The money comes later.',
  },
  auto: {
    icon: '🔄',
    kingdom: 'Restocking started happening without you deciding.',
    josh: 'Josh reaches for it without really thinking.',
    name: 'Losing control',
    real: 'When the habit decides for you, that is dependence.',
  },
};

export const HELP = {
  title: 'If you want to stop, or you are worried about a friend',
  lines: [
    'Talk to an adult you trust, your school nurse, a GP or a pharmacist.',
    'Or contact FRANK in confidence: call 0300 123 6600 or text 82111.',
  ],
};

/** Real facts behind the game, checked against UK sources on 28 November 2026. */
export const FACTS: { text: string; source: string; url: string }[] = [
  {
    text: 'Most young people don\'t vape. In 2026, about 8 in 10 of 11 to 17 year olds in Great Britain had never tried it.',
    source: 'ASH, Youth vaping fact sheet 2026',
    url: 'https://ash.org.uk/uploads/youth-vaping-fact-sheet-2026-FINAL.pdf',
  },
  {
    text: 'When Trading Standards tested vapes sold as nicotine-free, about 1 in 8 actually contained nicotine.',
    source: 'National Trading Standards, March 2025',
    url: 'https://www.nationaltradingstandards.uk/news/warning-issued-about-nicotine-free-vapes/',
  },
  {
    text: 'Teenage brains are still developing and may be more sensitive to nicotine, which can make it easier to get hooked.',
    source: 'NHS, Young people and vaping',
    url: 'https://www.nhs.uk/better-health/quit-smoking/help-others-quit/young-people-and-vaping',
  },
  {
    text: 'Vape liquid usually contains nicotine, flavourings, and propylene glycol or vegetable glycerine to make the vapour.',
    source: 'NHS, Vaping to quit smoking',
    url: 'https://www.nhs.uk/better-health/quit-smoking/vaping-to-quit-smoking/',
  },
  {
    text: 'Vaping can increase heart rate and blood pressure for a short time.',
    source: 'British Heart Foundation',
    url: 'https://www.bhf.org.uk/informationsupport/risk-factors/smoking/vaping',
  },
  {
    text: 'Young people who vape are more likely to report coughing and wheezing. Vaping hasn\'t been around long enough to know its long-term effects.',
    source: 'RCPCH, August 2026',
    url: 'https://www.rcpch.ac.uk/news-events/news/2026-08/vaping-linked-respiratory-problems-smoking-children-major-review-finds',
  },
  {
    text: 'Regular nicotine use makes the brain build extra nicotine receptors.',
    source: 'Benowitz, New England Journal of Medicine (review)',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC2928221/',
  },
  {
    text: 'Withdrawal is usually worst in the first week, especially the first 3 days, then fades.',
    source: 'NHS, Managing nicotine withdrawal',
    url: 'https://www.nhs.uk/better-health/quit-smoking/staying-smoke-free/managing-nicotine-withdrawal-symptoms',
  },
  {
    text: 'When a craving hits: slow breaths, a quick walk, keep your hands busy, and remember it will pass.',
    source: 'NHS, How to quit vaping',
    url: 'https://www.nhs.uk/better-health/quit-smoking/ready-to-quit-smoking/vaping-to-quit-smoking/how-to-quit-vaping/',
  },
  {
    text: 'If you smoke, vaping is much safer. If you don\'t smoke, don\'t vape. Vaping is not risk-free.',
    source: 'Chief Medical Officer for England, 2023',
    url: 'https://www.gov.uk/government/speeches/chief-medical-officer-for-england-on-vaping',
  },
];

/** What a vape is, for pupils who've never seen one. Checked against NHS and gov.uk wording. */
export const VAPE = {
  realName: 'In our world, these clouds are called vapes, or e-cigarettes.',
  parts: [
    { id: 'mouth', label: 'Mouthpiece', text: 'Where you breathe the vapour in.' },
    { id: 'tank', label: 'Tank', text: 'Holds the e-liquid. It is usually nicotine, flavourings, and propylene glycol or vegetable glycerine, which make the vapour.' },
    { id: 'coil', label: 'Heater coil', text: 'Gets hot and turns the liquid into a vapour, a mist you breathe in.' },
    { id: 'battery', label: 'Battery', text: 'Powers the heater. Many vapes light up when you puff.' },
  ],
  facts: [
    { icon: '⚠️', text: 'Most vapes contain nicotine. Nicotine is addictive. It is the same drug that is in cigarettes.' },
    { icon: '🍬', text: 'Sweet flavours and bright colours can make vapes look harmless.' },
    { icon: '⚖️', text: 'For adults who smoke, vaping is less harmful than smoking. It is not harmless, and young people should not vape.' },
    { icon: '🚫', text: 'In the UK it is illegal to sell any vape to under-18s.' },
  ],
};

/** Short notes that connect the kingdom to real life. */
export const REAL = {
  well: 'In real life, clouds are vapes. VYBE is like a vape company, and the Cloud Well is like a vape shop.',
  healer: 'In real life, a school nurse, GP, pharmacist or FRANK (0300 123 6600) can help.',
  peddlers: 'In real life, selling vapes to under-18s is illegal.',
};

/** The Kingdom report: what vaping does, seen from different angles. */
export const ANGLES = {
  body: { icon: '🫁', title: 'Body', real: 'Vaping can cause coughing, a dry mouth and throat, and headaches.', source: 'NHS' },
  mind: { icon: '🧠', title: 'Mind', real: 'Without nicotine, people can feel restless, anxious or low, and find it hard to focus or sleep.', source: 'NHS' },
  money: { icon: '💰', title: 'Money', real: 'Buying vapes adds up fast, and the more you need, the more you spend.', source: '' },
  friends: { icon: '👫', title: 'Friends', real: 'Cravings can make people snappy with the people they care about.', source: 'NHS' },
  town: { icon: '🌍', title: 'Town', real: 'Single-use vapes were banned in the UK from June 2025, partly because so many were being thrown away.', source: 'gov.uk' },
};

/** Josh, 14, from the brief, lives in Haven. He is citizen 1. */
export const JOSH_ID = 1;

/** What Josh says as each sign of dependence shows up. Mirrors the brief. */
export const JOSH: Record<string, string> = {
  buzz: 'Tried a Mango Ice with my mates. It is actually really nice!',
  paying: 'Bought my own today. It is only a few coins.',
  more: 'I have been having more lately. Even when I am on my own.',
  grumpy: 'Ran out last night and snapped at everyone. Did not mean to.',
  auto: 'I am not addicted. I just like it. I did not even notice I had picked it up.',
  patient: 'I did not think it would get this bad.',
  cured: 'Feels good to just play football again. Thanks for not giving up on me.',
};

export type Voice = 'bram' | 'josh';
