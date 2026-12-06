// The court of the Royal Isle, as numbers only (ZW-089, ZW-101): where each legend stands and roughly how big she is, in the court's own
// directions (+z its front, +x to the right as you face it), and how those become places in the world. The camera (cinecam.js) and the
// builder (royalisle.js) both read this, so the shots and the statues cannot drift apart. No three.js here: the camera is checked without a picture.
// Only the legends stand here now (the owner, 1 Dec 2026: "remove the other statue and we should only have these people"): the five statues
// in their colours are gone from the isle. spots: [x, z, turn] in the order of LEGENDS (royalstatue.js): an arc open to the front, each turned to
// face the middle of the court's front, so that the wide shot and the way in see every one from her front. A picture has no back.
export const COURT = { turn: -Math.PI / 2,   /* the court is turned so that its front faces the city, in the west */
  spots: [[-7, -14, 0.118], [7, -14, -0.118], [-20, -8, 0.361], [20, -8, -0.361], [-30, 4, 0.632], [30, 4, -0.632]],
  tall: [6, 6, 6, 6, 6, 6], wide: [4.5, 4.5, 4.5, 4.7, 4.5, 5.2],
  plateY: [1.25, 1.25, 1.25, 1.25, 1.25, 1.25] /* the middle of each nameplate above the paving */,
  faceY: [5.1, 5.15, 5.1, 5.1, 5.1, 5.15] /* the middle of each face above the paving */,
  /* any that are pictures standing in the world (legendcard.js) and so have no back: none now, all six are the owner's 3D models */
  flat: [] };
// a statue in the world: where it is, and the angle (as the camera's orbit counts angles) of the direction it faces
export function statueInWorld(place, i) { const [lx, lz, r] = COURT.spots[i], c = Math.cos(COURT.turn), s = Math.sin(COURT.turn), x = place.x + lx * c + lz * s, z = place.z - lx * s + lz * c, a = COURT.turn + r, fx = Math.sin(a), fz = Math.cos(a);
  return { x, z, front: Math.atan2(fz, fx), tall: COURT.tall[i], wide: COURT.wide[i] }; }
