// The row a text was opened from. On the way back the list stands as it was: at the same
// text or, if it is not in the list any more (it is not unread now), at the same place.
export type Place = { id: string; index: number; top: number };

let left: { search: string; place: Place } | null = null;

export const leavePlace = (search: string, place: Place) => {
  left = { search, place };
};
export const placeLeft = (search: string): Place | null =>
  left?.search === search ? left.place : null;
export const forgetPlace = () => {
  left = null;
};
