import type { Participant } from './protocol';

type RaceParticipant = Pick<Participant, 'id' | 'joinedOrder' | 'answeredCount' | 'correctCount'>;

// Competition ranks and scale follow the Ionic and Alkane Lite host races.
export function raceRows<T extends RaceParticipant>(participants: readonly T[], deferred: boolean, previousIds: readonly string[]) {
  const order = new Map(previousIds.map((id, index) => [id, index]));
  const rows = participants.map(participant => ({
    participant,
    value: deferred ? participant.answeredCount : participant.correctCount,
    rank: 0,
  })).sort((a, b) => b.value - a.value
    || (order.get(a.participant.id) ?? previousIds.length) - (order.get(b.participant.id) ?? previousIds.length)
    || a.participant.joinedOrder - b.participant.joinedOrder);
  rows.forEach((row, index) => {
    const previous = rows[index - 1];
    row.rank = previous && row.value === previous.value ? previous.rank : index + 1;
  });
  return rows;
}

export function raceScale(rank: number): number {
  return Math.max(0.72, 1 - Math.max(0, rank - 3) * 0.04);
}
