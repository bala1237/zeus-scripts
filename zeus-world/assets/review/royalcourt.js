// The court of the Royal Isle, as numbers only (ZW-089, ZW-091): where each statue stands and roughly how big it is, in the court's own
// directions (+z its front, +x to the right as you face it), and how those become places in the world. The camera (cinecam.js) and the
// builder (royalisle.js) both read this, so the shots and the statues cannot drift apart. No three.js here: the camera is checked without a picture.
// spots: [x, z, turn] for each statue, in the order of STATUES (royalstatue.js). tall: the top of the figure above the paving, wide: the base's width.
export const COURT = { turn: -Math.PI / 2,   /* the court is turned so that its front faces the city, in the west */
  /* the first five are the statues of STATUES; after them come the legends of LEGENDS (royalstatue.js), in its order, in a shallow arc along the front
     of the court: Andie in the middle and a little forward, then Bonnie and Sensational either side of her, then Peace Of Mind and Edith (ZW-095, ZW-096).
     10.5 m apart: each is about 5.5 m wide, and the camera's turn round one (11 m out, a third of a circle across her front) stays clear of her neighbours. */
  spots: [[0, -12, 0], [-16, -3, 0.3], [16, -3, -0.3], [-29, 9, 0.5], [29, 9, -0.5], [0, 25, 0], [-10.5, 23, 0.12], [10.5, 23, -0.12], [-21, 19.5, 0.26], [21, 19.5, -0.26], [-31.5, 15, 0.42]],
  tall: [9.6, 9.0, 8.0, 6.9, 6.9, 6.0, 6.0, 6.0, 6.0, 6.0, 6.0], wide: [6.4, 4.6, 3.4, 3.2, 3.6, 5.3, 5.2, 5.7, 5.4, 5.6, 5.6], plate: 1.9 /* the middle of a nameplate above the paving */,
  plateY: [1.9, 1.9, 1.9, 1.9, 1.9, 0.78, 0.7, 0.53, 0.7, 0.6, 0.85] /* a legend's plate is on its own low round base */,
  /* a statue that is a picture standing in the world (Wanda, at the far left of the arc): it has no back and thins out from the side, so the camera stays in front of it */
  flat: [10] };
// a statue in the world: where it is, and the angle (as the camera's orbit counts angles) of the direction it faces
export function statueInWorld(place, i) { const [lx, lz, r] = COURT.spots[i], c = Math.cos(COURT.turn), s = Math.sin(COURT.turn), x = place.x + lx * c + lz * s, z = place.z - lx * s + lz * c, a = COURT.turn + r, fx = Math.sin(a), fz = Math.cos(a);
  return { x, z, front: Math.atan2(fz, fx), tall: COURT.tall[i], wide: COURT.wide[i] }; }
