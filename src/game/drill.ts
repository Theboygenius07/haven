// The saying-no drill at the Barracks. Pupils rehearse refusing an offer in
// real situations; great answers train a Spear guard for free. Refusal
// practice like this is part of school programmes that reduced vaping
// (for example OurFutures Vaping). One best answer per card.

export interface DrillCard {
  id: string;
  /** Who's offering, and what they say. */
  who: string;
  says: string;
  options: { text: string; score: 0 | 1 | 2; why: string }[];
}

export const DRILL_CARDS: DrillCard[] = [
  {
    id: 'party',
    who: 'A friend at a party',
    says: 'Go on, just one puff. It is Mango Ice!',
    options: [
      { text: 'Maybe later.', score: 1, why: '"Maybe" leaves the door open, so they will ask again.' },
      { text: "No thanks, I'm good.", score: 2, why: 'Short, clear and friendly. You do not have to explain yourself.' },
      { text: 'Fine, just one.', score: 0, why: '"Just one" is how most people start.' },
    ],
  },
  {
    id: 'everyone',
    who: 'Someone in your year',
    says: "Everyone's doing it. Don't be boring.",
    options: [
      { text: "Not everyone. Most people don't, and I'm one of them.", score: 2, why: 'True: most young people have never vaped. Knowing that makes no easier.' },
      { text: "I'm just not in the mood.", score: 1, why: 'It works for now, but they may try again another day.' },
      { text: "I don't want to be boring...", score: 0, why: 'Saying no is not boring. Doing what you want is the opposite.' },
    ],
  },
  {
    id: 'flavoured',
    who: 'An older student',
    says: "Relax, it's only flavoured air.",
    options: [
      { text: "Most of them have nicotine in. I'm not interested.", score: 2, why: 'Knowing the facts helps you say no with confidence.' },
      { text: 'Okay, if it is only air...', score: 0, why: 'Most vapes contain nicotine, which is addictive.' },
      { text: 'Walk away without saying anything.', score: 1, why: 'Walking away is a good option too. Having words ready helps as well.' },
    ],
  },
  {
    id: 'mates',
    who: 'Your mates',
    says: "If you don't, you can't hang with us.",
    options: [
      { text: 'Okay, I will try it.', score: 0, why: 'Real friends do not make you do things to stay friends.' },
      { text: "Let me think about it.", score: 1, why: 'Taking time is okay, but you do not owe them a yes.' },
      { text: "Real mates don't make you. I'll see you later.", score: 2, why: 'Calm, clear and you keep your self-respect.' },
    ],
  },
  {
    id: 'free',
    who: 'A stranger near the shops',
    says: "It's free! Take one for later.",
    options: [
      { text: "No thanks. Free now, paying later.", score: 2, why: 'Free samples are a sales trick. The money comes once you are hooked.' },
      { text: 'Okay, I will just keep it.', score: 0, why: 'Having it around makes trying it more likely.' },
      { text: 'Not today.', score: 1, why: 'Good, though "not today" can sound like "ask me tomorrow".' },
    ],
  },
  {
    id: 'stress',
    who: 'A friend after a hard test',
    says: 'You look stressed. This will calm you down.',
    options: [
      { text: "I'm alright. Want to go for a walk instead?", score: 2, why: 'Saying no and suggesting something else to do works really well.' },
      { text: 'Does it actually help?', score: 1, why: 'Good question. Nicotine can make stress worse once you are hooked.' },
      { text: 'Yeah, I do need something.', score: 0, why: 'Stress passes. Nicotine can leave you needing more.' },
    ],
  },
];

export const nextDrill = (done: number): DrillCard => DRILL_CARDS[done % DRILL_CARDS.length];
