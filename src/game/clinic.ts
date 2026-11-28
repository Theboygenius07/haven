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

export const NAMES = ['Ada', 'Tobi', 'Mira', 'Finn', 'Zara', 'Kai', 'Leo', 'Nia', 'Sam', 'Ivy', 'Omar', 'Rosa', 'Theo', 'Amir', 'Bea'];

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
}

export const newClinic = (): ClinicState => ({ patients: [], nextId: 1, nextIn: 2, firstTry: 0, found: 0, helped: 0 });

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
