// The Healer's House: hooked citizens come in with symptoms. The player finds
// which part of the body each symptom comes from, watches what one cloud does,
// then picks a care plan. Skill practised: understanding how vaping affects
// the body and behaviour. Getting it right helps the kingdom recover faster,
// so the game needs the skill, not just the reading.

export type Organ = 'mouth' | 'lungs' | 'heart' | 'brain' | 'liver';
export type SymptomId = 'cough' | 'throat' | 'racing' | 'snappy' | 'focus' | 'sleep';

export interface Symptom {
  icon: string;
  label: string;
  organ: Organ;
  /** Shown when the player finds it. */
  why: string;
  /** Shown after a wrong guess, to help them try again. */
  hint: string;
}

export const SYMPTOMS: Record<SymptomId, Symptom> = {
  cough: {
    icon: '😮‍💨',
    label: 'Coughing',
    organ: 'lungs',
    why: 'Vapour can irritate the mouth, throat and airways, which can cause a cough.',
    hint: 'Think about where the vapour goes when you breathe it in.',
  },
  throat: {
    icon: '🗣️',
    label: 'Sore throat',
    organ: 'mouth',
    why: 'Vapour passes the mouth and throat first. It can make them dry and sore.',
    hint: 'Where does the cloud touch first?',
  },
  racing: {
    icon: '💓',
    label: 'Racing heart',
    organ: 'heart',
    why: 'Nicotine makes the heart beat faster and raises blood pressure for a short time.',
    hint: 'Which part pumps the blood?',
  },
  snappy: {
    icon: '😠',
    label: 'Snappy when it runs out',
    organ: 'brain',
    why: 'The brain has got used to nicotine. Without it, people feel restless and easily annoyed.',
    hint: 'Moods and cravings come from somewhere in your head.',
  },
  focus: {
    icon: '😵‍💫',
    label: "Can't concentrate",
    organ: 'brain',
    why: 'Without nicotine, it can be hard to focus for a while. That is withdrawal, and it starts in the brain.',
    hint: 'Focus is controlled by the part that thinks.',
  },
  sleep: {
    icon: '😴',
    label: "Can't sleep",
    organ: 'brain',
    why: 'Withdrawal can make it hard to sleep. It is strongest in the first few days, then fades.',
    hint: 'Sleep is controlled by the part that thinks.',
  },
};

export const ORGANS: Record<Organ, { label: string; icon: string; system: string; info: string }> = {
  mouth: {
    label: 'Mouth and throat',
    icon: '👄',
    system: 'The way in',
    info: 'The first stop. Vapour passes here on the way in, and can leave the mouth and throat dry and sore.',
  },
  lungs: {
    label: 'Lungs',
    icon: '🫁',
    system: 'Respiratory system',
    info: 'Air goes down your windpipe into tiny air sacs, where it passes into your blood. Nicotine gets in the same way. Vapour can irritate the airways, which can cause a cough.',
  },
  heart: {
    label: 'Heart',
    icon: '🫀',
    system: 'Circulatory system',
    info: 'Your heart pumps blood around your body. Nicotine makes it beat faster and raises blood pressure for a short time.',
  },
  brain: {
    label: 'Brain',
    icon: '🧠',
    system: 'Nervous system',
    info: 'Nicotine reaches the brain within seconds and makes it release dopamine: the buzz. With regular use the brain builds extra nicotine receptors, gets used to it, and starts to crave it.',
  },
  liver: {
    label: 'Liver',
    icon: '🟤',
    system: 'Digestive system',
    info: 'Your liver breaks nicotine down. That is why the effect wears off quickly, and the brain soon wants more.',
  },
};

export interface CarePlan {
  id: string;
  icon: string;
  label: string;
  best: boolean;
  why: string;
}

/** One is best. The others are common mistakes, explained kindly. */
export const CARE: CarePlan[] = [
  {
    id: 'cloud',
    icon: '☁️',
    label: 'Give them a cloud to calm down',
    best: false,
    why: 'It stops the craving for a moment, but it keeps the cycle going. The next craving comes back stronger.',
  },
  {
    id: 'support',
    icon: '💚',
    label: 'Support, a plan, and things to do when cravings hit',
    best: true,
    why: 'Support from friends, family or a stop smoking service, a plan, and things to do when cravings hit. Cravings don\'t last long.',
  },
  {
    id: 'scold',
    icon: '👉',
    label: 'Tell them off',
    best: false,
    why: 'Shame makes people hide it, not stop. The best way to help is to stay calm, listen and not judge.',
  },
];

export const NAMES = ['Ada', 'Josh', 'Mira', 'Finn', 'Zara', 'Kai', 'Leo', 'Nia', 'Sam', 'Ivy', 'Omar', 'Rosa', 'Theo', 'Amir', 'Bea'];

export interface Patient {
  id: number;
  citizenId: number;
  name: string;
  symptoms: SymptomId[];
  found: SymptomId[];
  wrong: number;
  /** null until treated; then whether the best plan was chosen first time. */
  treated: boolean;
  careTries: number;
  /** Left the ward: cured or walked out. */
  done?: boolean;
}

export interface ClinicState {
  patients: Patient[];
  nextId: number;
  /** Game hours until the next patient arrives. */
  nextIn: number;
  /** Symptoms found on the first tap / total found. */
  firstTry: number;
  found: number;
  /** Patients treated with the best plan. */
  helped: number;
  /** People in beds, recovering. */
  ward: InCare[];
  /** People who went all the way and went back to work. */
  cured: number;
  /** People who walked out because no one checked on them. */
  walkedOut: number;
  /** Check-ups done, and how many got the most supportive answer. */
  checks: number;
  bestAnswers: number;
}

export const newClinic = (): ClinicState => ({ patients: [], nextId: 1, nextIn: 2, firstTry: 0, found: 0, helped: 0, ward: [], cured: 0, walkedOut: 0, checks: 0, bestAnswers: 0 });

/** Which symptoms a hooked citizen has right now, from the dependence state. */
export function symptomsFor(tol: number, craving: number, _buzz: number, supplyOn: boolean, seed: number): SymptomId[] {
  const body: SymptomId[] = ['cough', 'throat', 'racing'];
  const mind: SymptomId[] = ['snappy', 'focus', 'sleep'];
  const b = body[seed % 3];
  // Once the body is used to nicotine (or it has stopped), withdrawal shows in the brain too.
  if (tol > 0.08 || craving > 10 || !supplyOn) return [b, mind[Math.floor(seed / 3) % 3]];
  return [b, body[(seed + 1) % 3]];
}

/** Tap an organ for a symptom. Returns whether it was right. */
export function diagnose(c: ClinicState, p: Patient, symptom: SymptomId, organ: Organ): boolean {
  if (p.found.includes(symptom)) return true;
  const right = SYMPTOMS[symptom].organ === organ;
  if (right) {
    if (p.wrong === 0) c.firstTry++;
    c.found++;
    p.found.push(symptom);
    p.wrong = 0;
  } else p.wrong++;
  return right;
}

/** Choose a care plan. Returns the plan so the UI can explain it. */
export function treat(c: ClinicState, p: Patient, planId: string): CarePlan {
  const plan = CARE.find((x) => x.id === planId) ?? CARE[0];
  p.careTries++;
  if (plan.best && !p.treated) {
    p.treated = true;
    c.helped++;
  }
  return plan;
}

export function makePatient(c: ClinicState, citizenId: number, symptoms: SymptomId[]): Patient {
  const p: Patient = { id: c.nextId++, citizenId, name: NAMES[citizenId % NAMES.length], symptoms, found: [], wrong: 0, treated: false, careTries: 0 };
  c.patients.push(p);
  return p;
}

/** Extra recovery support from treating patients well (on top of buildings). */
export const clinicSupport = (c: ClinicState) => Math.min(0.2, c.helped * 0.05);

// ---------- the ward: helping people stop ----------

/** A check-up conversation: the patient says something, you choose how to reply. */
export interface CheckCard {
  id: string;
  says: string;
  options: { text: string; score: 0 | 1 | 2; why: string }[];
}

/** Based on NHS and NCSCT advice for helping a young person stop vaping. */
export const CHECK_CARDS: CheckCard[] = [
  {
    id: 'crave-mates',
    says: 'I really want one. Everyone at the well is having one.',
    options: [
      { text: 'Cravings pass in a few minutes. Want to go for a walk with me?', score: 2, why: 'Doing something else until the craving passes really helps.' },
      { text: 'Just stay away from the well for a bit.', score: 1, why: 'Avoiding triggers helps, but they need something to do instead too.' },
      { text: "Just use willpower. It's not hard.", score: 0, why: 'It is hard. Saying it isn\'t makes people feel worse, not stronger.' },
    ],
  },
  {
    id: 'slip',
    says: "I slipped and had one last night. I've ruined everything.",
    options: [
      { text: "You've failed. You'll have to start again.", score: 0, why: 'Shame makes people give up. A slip is not the end.' },
      { text: "One slip doesn't undo your progress. What made it hard?", score: 2, why: 'It often takes a few tries. Working out what went wrong helps next time.' },
      { text: 'Try not to do it again.', score: 1, why: 'True, but they need support and a plan, not just a warning.' },
    ],
  },
  {
    id: 'moody',
    says: "I can't focus and I keep snapping at everyone.",
    options: [
      { text: 'Stop being so moody.', score: 0, why: "It isn't their fault. That's withdrawal talking." },
      { text: 'Get some sleep, maybe.', score: 1, why: 'Rest helps, but it helps more to know why they feel like this.' },
      { text: "That's withdrawal. It's strongest in the first days, then it fades.", score: 2, why: 'Knowing it will pass makes it easier to get through.' },
    ],
  },
  {
    id: 'mates',
    says: "My mates will think I'm boring if I stop.",
    options: [
      { text: 'Have one with them, just this once.', score: 0, why: '"Just once" is how the cycle starts again.' },
      { text: 'Real mates will get it. Practise saying: "No thanks, I\'m good."', score: 2, why: 'Having the words ready makes saying no much easier.' },
      { text: 'Find new mates.', score: 1, why: 'Sometimes needed, but most friends will respect a clear "no thanks".' },
    ],
  },
  {
    id: 'label',
    says: "Velvet says it's just flavoured air.",
    options: [
      { text: 'Velvet is probably right.', score: 0, why: 'Velvet makes money if they keep buying.' },
      { text: "Don't listen to her.", score: 1, why: 'Good instinct, but explaining why helps it stick.' },
      { text: "It has nicotine in it. That's why it's so hard to stop.", score: 2, why: 'Knowing the real reason helps people stop blaming themselves.' },
    ],
  },
  {
    id: 'how',
    says: 'What do I actually do when a craving hits?',
    options: [
      { text: 'Slow breaths, chew some gum, keep your hands busy. It passes.', score: 2, why: 'These are real NHS tips for handling cravings.' },
      { text: 'Just wait it out.', score: 1, why: 'It will pass, but having things to do makes waiting easier.' },
      { text: 'Have half a cloud to take the edge off.', score: 0, why: 'That keeps the brain hooked. The craving comes back stronger.' },
    ],
  },
  {
    id: 'tell',
    says: "I'm scared to tell my parents.",
    options: [
      { text: 'Keep it a secret.', score: 0, why: 'Secrets make it harder to get help.' },
      { text: 'Talking to an adult you trust really helps. Want me to come with you?', score: 2, why: 'Support from family or a trusted adult makes stopping much more likely.' },
      { text: 'Maybe tell a friend first.', score: 1, why: 'A good start. An adult can help even more.' },
    ],
  },
  {
    id: 'one-a-day',
    says: 'Is one cloud a day really that bad?',
    options: [
      { text: 'One a day is fine.', score: 0, why: 'Nicotine is addictive. One a day can easily become more.' },
      { text: "Nicotine is addictive. One a day can easily turn into more. That's how it started for you.", score: 2, why: 'Being honest about how dependence grows helps people decide.' },
      { text: "It's not great.", score: 1, why: 'True, but saying why helps it sink in.' },
    ],
  },
];

export interface InCare {
  /** The patient record this came from. */
  patientId: number;
  citizenId: number;
  name: string;
  /** 0 to 100. At 100 they go back to work. */
  recovery: number;
  /** Game hour when the next check-up is due. */
  dueAt: number;
  checks: number;
  /** Cards already used for this person. */
  seen: string[];
  admittedAt: number;
}

/** Hours between check-ups, and how late one can be before they walk out. */
export const CHECK_EVERY = 8;
export const CHECK_GRACE = 8;

export function nextCard(c: InCare): CheckCard {
  const left = CHECK_CARDS.filter((x) => !c.seen.includes(x.id));
  const pool = left.length ? left : CHECK_CARDS;
  return pool[(c.citizenId + c.checks * 3) % pool.length];
}

/** Recovery from a check-up answer. */
export const CHECK_GAIN = [5, 18, 34];
