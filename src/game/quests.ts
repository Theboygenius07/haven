// The quest list: always one clear next step, like the chapter tasks in
// kingdom-building games. Each quest names the plot it wants you to tap.

import type { State } from './game';

export interface Quest {
  id: string;
  text: string;
  /** Plot to highlight, if any. */
  plot?: string;
  done: (s: State) => boolean;
  /** Coins paid out when the quest completes. */
  reward: number;
}

const built = (s: State, plot: string) => !!s.buildings[plot];

export const BUILD_QUESTS: Quest[] = [
  { id: 'farm', text: 'Build a farm', plot: 'farm1', done: (s) => built(s, 'farm1'), reward: 0 },
  { id: 'collect', text: 'Tap the coins to collect them', plot: 'farm1', done: (s) => s.collected > 0, reward: 10 },
  { id: 'house', text: 'Build a house for more people', plot: 'house1', done: (s) => built(s, 'house1'), reward: 15 },
  { id: 'market', text: 'Build a market', plot: 'market', done: (s) => built(s, 'market'), reward: 20 },
  { id: 'tower', text: 'Build a watchtower by the road', plot: 'tower1', done: (s) => built(s, 'tower1'), reward: 20 },
  { id: 'castle', text: 'Level up your castle', plot: 'castle', done: (s) => s.buildings.castle.level >= 2, reward: 20 },
];

/** After VYBE arrives the goals change with what you decide. */
export function playGoals(s: State): Quest[] {
  const source = s.dep.source === 'stall' ? 'stall' : 'square';
  if (s.dep.closedAtH === null) {
    return [
      { id: 'healer', text: "Why is everyone slowing down? Build a Healer's House", plot: 'healer', done: (st) => built(st, 'healer'), reward: 10 },
      { id: 'patient', text: 'Examine a patient and give them a bed', plot: 'healer', done: (st) => st.clinic.ward.length > 0 || st.clinic.cured > 0, reward: 15 },
      { id: 'barracks', text: 'Build a barracks and train an army', plot: 'barracks', done: (st) => built(st, 'barracks'), reward: 10 },
      { id: 'drill', text: 'Practise saying no at the Barracks', plot: 'barracks', done: (st) => st.drills.best > 0, reward: 10 },
      { id: 'close', text: "Shut VYBE's well for good", plot: source, done: (st) => st.dep.closedAtH !== null, reward: 0 },
    ];
  }
  return [
    { id: 'guard', text: 'Defend the gate when the Legion comes', plot: built(s, 'barracks') ? undefined : 'barracks', done: (st) => st.battles > 0 && !st.battle, reward: 0 },
    { id: 'checkups', text: 'Do check-ups at the Healer\'s House', plot: 'healer', done: (st) => st.clinic.checks >= 3, reward: 0 },
    { id: 'cure', text: 'Get everyone off the clouds', done: (st) => st.citizens.every((c) => !c.hooked), reward: 0 },
  ];
}
