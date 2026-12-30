// Rounded down: 79.6% is not the 80% that the interview needs.
export const percent = (share: number | null) =>
  share === null ? '–' : `${Math.floor(share * 100 + 1e-9)}%`;
