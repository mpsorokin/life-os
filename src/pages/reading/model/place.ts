// The row a text was opened from. On the way back the list stands as it was: at the same
// text or, if it is not in the list any more (it is not unread now), at the same place.
export type Place = { id: string; index: number; top: number };

type Left = { search: string; place: Place | null } | null;
let left: Left = null;
let seen: Left = null; // the first row on the screen when the list went away

export const leavePlace = (search: string, place: Place) => {
  // Opening the first book can insert Continue reading above the catalog.
  // At the top keep the controls in view. Farther down keep the row in view.
  left = { search, place: window.scrollY > 0 ? place : null };
};
export const placeLeft = (search: string): Place | null =>
  left?.search === search ? left.place : null;
export const forgetPlace = () => {
  left = null;
  seen = null;
};

export const seePlace = (search: string, place: Place) => {
  seen = { search, place: window.scrollY > 0 ? place : null };
};
// A text was opened past the list: the way back leads to what was on the screen.
export const keepSeen = () => {
  left ??= seen;
  seen = null;
};
