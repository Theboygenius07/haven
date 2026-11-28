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
  { id: 'collect', text: 'Tap the coins to collect them', plot: 'farm1', done: (s) => s.collected > 0, reward: 5 },
  { id: 'house', text: 'Build a house for more people', plot: 'house1', done: (s) => built(s, 'house1'), reward: 5 },
  { id: 'market', text: 'Build a market', plot: 'market', done: (s) => built(s, 'market'), reward: 10 },
  { id: 'tower', text: 'Build a watchtower by the road', plot: 'tower1', done: (s) => built(s, 'tower1'), reward: 10 },
  { id: 'castle', text: 'Level up your castle', plot: 'castle', done: (s) => s.buildings.castle.level >= 2, reward: 20 },
];

/** After VYBE arrives the goals change with what you decide. */
export function playGoals(s: State): Quest[] {
  if (s.dep.closedAtH === null) {
    return [
      { id: 'healer', text: "Why is everyone slowing down? Build a Healer's House", plot: 'healer', done: (st) => built(st, 'healer'), reward: 10 },
      { id: 'patient', text: 'Examine a patient there', plot: 'healer', done: (st) => st.clinic.helped > 0, reward: 15 },
      { id: 'grow', text: 'Build more houses', plot: nextFree(s, ['house2', 'house3', 'house4']), done: (st) => countKind(st, 'house') >= 3, reward: 15 },
      { id: 'barracks', text: 'Build a barracks to guard the gate', plot: 'barracks', done: (st) => built(st, 'barracks'), reward: 10 },
      { id: 'expand', text: 'Move your walls out for more room', plot: 'castle', done: (st) => st.wall >= 2, reward: 20 },
    ];
  }
  return [
    { id: 'guard', text: 'Hold the gate at night', plot: built(s, 'barracks') ? undefined : 'barracks', done: (st) => st.nights > 0 && !st.raid, reward: 0 },
    { id: 'healer', text: "Build a Healer's House", plot: 'healer', done: (st) => built(st, 'healer'), reward: 0 },
    { id: 'patients', text: 'Help 3 patients', plot: 'healer', done: (st) => st.clinic.helped >= 3, reward: 0 },
    { id: 'field', text: 'Build a Games Field', plot: 'field', done: (st) => built(st, 'field'), reward: 0 },
    { id: 'recover', text: 'Help everyone get back to normal', done: () => false, reward: 0 },
  ];
}

function countKind(s: State, kind: string): number {
  return Object.values(s.buildings).filter((b) => b.kind === kind).length;
}

function nextFree(s: State, plots: string[]): string | undefined {
  return plots.find((p) => !s.buildings[p]);
}
