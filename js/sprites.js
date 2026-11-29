/* =========================================================
 * STUDY QUEST ドット絵の 色と 入り口
 * モンスターの 絵は js/monsters_hd.js（48×48）、たからばこ・アイコンは js/pixelicons.js が 描く。
 * ここには 色（パレット）と、絵を 描く 入り口 drawSprite だけが ある。
 * パレット: 1=本体色 2=かげ色 3=アクセント
 * ========================================================= */

var PIXEL_PALETTES = {
  green:  { 1: "#4fc24f", 2: "#2a8a34", 3: "#a6e85e" },
  blue:   { 1: "#4f8fe0", 2: "#2b569e", 3: "#9fd2ff" },
  red:    { 1: "#e05252", 2: "#9e2b2b", 3: "#ffb03b" },
  purple: { 1: "#9a5fd6", 2: "#5f3390", 3: "#e0a6ff" },
  gray:   { 1: "#9aa0ad", 2: "#5c6270", 3: "#d7dbe3" },
  orange: { 1: "#f08c3a", 2: "#b05a1a", 3: "#ffd23b" },
  pink:   { 1: "#f078a8", 2: "#b04a78", 3: "#ffd2e8" },
  brown:  { 1: "#b0824a", 2: "#7a5528", 3: "#e0c08a" },
  gold:   { 1: "#e0b83a", 2: "#a07f18", 3: "#fff0a0" },
  dark:   { 1: "#5a4a7a", 2: "#332a4a", 3: "#c04af0" }
};

var SPRITE_WHITE = "#f8f8f8";
var SPRITE_BLACK = "#141423";

/* モンスターの 形の 名前（絵は js/monsters_hd.js の SHAPES）。足すときは 両方に 同じ 名前を 足す */
var MONSTER_SHAPES = { slime: 1, bat: 1, ghost: 1, snake: 1, crab: 1, spider: 1, golem: 1, wizard: 1, dragon: 1, demon: 1 };

/* ---- 描画 ----
 * shapeKey が モンスターなら 48×48 の 絵を scale×12 ピクセルの 正方形で、
 * "chestClosed"／"chestOpen" なら たからばこを 幅 scale×14 ピクセルで 描く。 */
function drawSprite(canvas, shapeKey, paletteKey, scale) {
  if (MONSTER_SHAPES[shapeKey]) { MonsterHD.draw(canvas, shapeKey, paletteKey, Math.round(scale * 12)); return; }
  if (shapeKey === "chestClosed" || shapeKey === "chestOpen") PixelIcon.chest(canvas, shapeKey === "chestOpen", Math.round(scale * 14));
}
