/* Robotron remake art. Every sprite and glyph here was drawn by hand for this remake (no ROM data).
   Letters map to palette keys; "." is transparent. */
(function () {
"use strict";
const S = {};
/* ---- player: 7x11, frames per facing ---- */
S.pD = [[
"..OOO..",
".RROORR",
".R.O.R.",
"..RWR..",
"...W...",
".WWMWW.",
"MWWMWWM",
"M.WMW.M",
"..W.W..",
"..W.W..",
".WW.WW."],[
"..OOO..",
".RROORR",
".R.O.R.",
"..RWR..",
"...W...",
".WWMWW.",
"MWWMWWM",
"M.WMW.M",
"..W.W..",
"..W..W.",
".WW...."],[
"..OOO..",
".RROORR",
".R.O.R.",
"..RWR..",
"...W...",
".WWMWW.",
"MWWMWWM",
"M.WMW.M",
"..W.W..",
".W..W..",
"....WW."]];
S.pU = [[
"..OOO..",
".ROOOR.",
".RRRRR.",
"..RRR..",
"...W...",
".WWWWW.",
"MWWWWWM",
"M.WWW.M",
"..W.W..",
"..W.W..",
".WW.WW."],[
"..OOO..",
".ROOOR.",
".RRRRR.",
"..RRR..",
"...W...",
".WWWWW.",
"MWWWWWM",
"M.WWW.M",
"..W.W..",
"..W..W.",
".WW...."],[
"..OOO..",
".ROOOR.",
".RRRRR.",
"..RRR..",
"...W...",
".WWWWW.",
"MWWWWWM",
"M.WWW.M",
"..W.W..",
".W..W..",
"....WW."]];
S.pL = [[
"..OOO..",
".OOORR.",
"..WORR.",
"..RRR..",
"...W...",
"..WWW..",
"..MWW..",
"..MWW..",
"...WW..",
"...W...",
"..WW..."],[
"..OOO..",
".OOORR.",
"..WORR.",
"..RRR..",
"...W...",
"..WWW..",
".MMWW..",
"...WW..",
"..W.W..",
".W...W.",
"WW...W."],[
"..OOO..",
".OOORR.",
"..WORR.",
"..RRR..",
"...W...",
"..WWW..",
"..WWMM.",
"..WW...",
"..W.W..",
".W...W.",
".W..WW."]];
/* ---- grunt 9x12, 3 frames ---- */
S.grunt = [[
"...RRR...",
"..GGGGG..",
".RGGGGGR.",
"YRRWRWRRY",
"YRWRWRWRY",
"Y.RRWRR.Y",
"..RRRRR..",
"..RR.RR..",
"..RR.RR..",
"..RR.RR..",
"..R...R..",
".YY...YY."],[
"...RRR...",
"..GGGGG..",
".RGGGGGR.",
"YRRWRWRRY",
"YRWRWRWRY",
"Y.RRWRR.Y",
"..RRRRR..",
"..RR.RR..",
"..RR..RR.",
".RR....R.",
".R.....YY",
"YY.......",],[
"...RRR...",
"..GGGGG..",
".RGGGGGR.",
"YRRWRWRRY",
"YRWRWRWRY",
"Y.RRWRR.Y",
"..RRRRR..",
"..RR.RR..",
".RR..RR..",
".R....RR.",
"YY.....R.",
".......YY"]];
/* ---- hulk 13x15: down/up (front) and side frames ---- */
S.hulkF = [[
".....GGG.....",
".....GRG.....",
"..GGGGGGGGG..",
".GGGGGGGGGGG.",
"GG.GGGGGGG.GG",
"GG.GGGGGGG.GG",
"GG.GGGGGGG.GG",
"GG.GGGGGGG.GG",
"YY.GGGGGGG.YY",
"....RR.RR....",
"....RR.RR....",
"....RR.RR....",
"....RR.RR....",
"....RR.RR....",
"...RRR.RRR..."],[
".....GGG.....",
".....GRG.....",
"..GGGGGGGGG..",
".GGGGGGGGGGG.",
"GG.GGGGGGG.GG",
"GG.GGGGGGG.GG",
"GG.GGGGGGG.GG",
"YY.GGGGGGG.GG",
"...GGGGGGG.YY",
"....RR.RR....",
"....RR.RR....",
"....RR.RR....",
"....RR..R....",
"...RRR..RR...",
".........RR.."],[
".....GGG.....",
".....GRG.....",
"..GGGGGGGGG..",
".GGGGGGGGGGG.",
"GG.GGGGGGG.GG",
"GG.GGGGGGG.GG",
"GG.GGGGGGG.GG",
"GG.GGGGGGG.YY",
"YY.GGGGGGG...",
"....RR.RR....",
"....RR.RR....",
"....RR.RR....",
"....R..RR....",
"...RR..RRR...",
"..RR........."]];
S.hulkL = [[
"......GG.....",
".....GRG.....",
"....GGGGG....",
"...WGGGGGG...",
"..WWGGGGGGG..",
"..WWGGGGGGG..",
".WWGGGGGGG...",
".YGGGGGGGG...",
"...GGGGGGG...",
"....RRRRR....",
"....RR.RR....",
"...RR...RR...",
"..RR.....RR..",
".RR.......R..",
"RRR......RR.."],[
"......GG.....",
".....GRG.....",
"....GGGGG....",
"...GGGGGGG...",
"..WGGGGGGGG..",
"..WGGGGGGGG..",
"..WGGGGGGG...",
"..YGGGGGGG...",
"...GGGGGGG...",
"....RRRRR....",
".....RRR.....",
".....RR......",
".....RR......",
".....RR......",
"....RRRR....."],[
"......GG.....",
".....GRG.....",
"....GGGGG....",
"...WGGGGGG...",
"..WWGGGGGGG..",
"..WWGGGGGGG..",
"..WGGGGGGG...",
"..YGGGGGGG...",
"...GGGGGGG...",
"....RRRRR....",
"....RRRR.....",
"...RR.RR.....",
"...RR..RR....",
"..RR....RR...",
".RRR....RRR.."]];
/* ---- family ---- */
S.momD = [[
"..YYY..",
".YYYYY.",
".YOYOY.",
".YYOYY.",
"Y.MMM.Y",
"..MMM..",
".MMMMM.",
".MMMMM.",
"MMMMMMM",
"..W.W..",
"..W.W..",
"..W.W..",
".WW.WW."],[
"..YYY..",
".YYYYY.",
".YOYOY.",
".YYOYY.",
"Y.MMM.Y",
"..MMM..",
".MMMMM.",
".MMMMM.",
"MMMMMMM",
"..W.W..",
"..W..W.",
".WW..W.",
".....WW"]];
S.momL = [[
"..YYY..",
".YYYYY.",
".OOYYY.",
"..OYYY.",
"...MYY.",
"..MMMY.",
"..MMMM.",
".MMMM..",
"MMMMMM.",
"...W...",
"...W...",
"...W...",
"..WW..."],[
"..YYY..",
".YYYYY.",
".OOYYY.",
"..OYYY.",
"...MYY.",
".GMMMY.",
"..MMMM.",
".MMMM..",
"MMMMMM.",
"..W.W..",
".W...W.",
".W...W.",
"WW..WW."]];
S.dadD = [[
"..YYY..",
"..OOO..",
"..OOO..",
"...O...",
".BBBBB.",
"BBBRBBB",
"B.BRB.B",
"B.BBB.B",
"K.BBB.K",
"K.B.B.K",
"..B.B..",
"..B.B..",
".BB.BB."],[
"..YYY..",
"..OOO..",
"..OOO..",
"...O...",
".BBBBB.",
"BBBRBBB",
"B.BRB.B",
"B.BBB.B",
"K.BBB.K",
"K.B.B.K",
"..B..B.",
".BB..B.",
".....BB"]];
S.dadL = [[
"..YYY..",
".OOOY..",
"..OOO..",
"...O...",
"..BBB..",
"..BBB..",
"..BBB..",
"..BBB..",
"..KKB..",
"..KKB..",
"..BB...",
"..BB...",
".BBB..."],[
"..YYY..",
".OOOY..",
"..OOO..",
"...O...",
"..BBB..",
"..BBB..",
"..BBBB.",
"..BBB.K",
"..BBB.K",
"..B.B..",
".B...B.",
".B...B.",
"BB..BB."]];
S.kidD = [[
".RRR.",
"RRRRR",
".OOO.",
"..O..",
".WWW.",
"WWWWW",
"W.W.W",
".R.R.",
".R.R.",
"RR.RR"],[
".RRR.",
"RRRRR",
".OOO.",
"..O..",
".WWW.",
"WWWWW",
"W.W.W",
".R.R.",
".R..R",
"RR..R"]];
S.kidL = [[
".RRR.",
"RRRR.",
"OOOR.",
".O...",
".WW..",
".WWW.",
".WW..",
".RR..",
".R...",
"RR..."],[
".RRR.",
"RRRR.",
"OOOR.",
".O...",
".WW..",
"WWWW.",
".WW..",
".R.R.",
"R...R",
"R...R"]];
/* ---- brain 13x12 ---- */
S.brain = [[
"..BBVBBVBB...",
".VBVBBVBVBB..",
"BBVBBVBBVBVB.",
"VBBVBBVBBVBB.",
"BVBBOBBOBBVB.",
".BBBBBBBBBB..",
"..RR.GG.RR...",
"....GGGG.....",
"....GGG......",
"....GG.......",
"....G.G......",
"...GG.GG....."],[
"..BBVBBVBB...",
".VBVBBVBVBB..",
"BBVBBVBBVBVB.",
"VBBVBBVBBVBB.",
"BVBBOBBOBBVB.",
".BBBBBBBBBB..",
"..RR.GG.RR...",
"....GGGG.....",
"....GGG......",
"....GG.......",
"....G..G.....",
"...GG...GG..."]];
/* ---- prog (reprogrammed human outline, drawn per human sprite with trail) ---- */
/* ---- cruise missile head 2x2 ---- */
/* ---- spheroid frames 9x9 (pulsing rings) ---- */
S.sph = [[
".........",
".........",
".........",
"...XXX...",
"...X.X...",
"...XXX...",
".........",
".........",
"........."],[
".........",
".........",
"..XXXXX..",
"..X...X..",
"..X...X..",
"..X...X..",
"..XXXXX..",
".........",
"........."],[
".........",
"..XXXXX..",
".XX...XX.",
".X.....X.",
".X.....X.",
".X.....X.",
".XX...XX.",
"..XXXXX..",
"........."],[
"..XXXXX..",
".XX...XX.",
"XX.....XX",
"X.......X",
"X.......X",
"X.......X",
"XX.....XX",
".XX...XX.",
"..XXXXX.."],[
"...XXX...",
"..XXXXX..",
".XX...XX.",
".X.....X.",
".X..X..X.",
".X.....X.",
".XX...XX.",
"..XXXXX..",
"...XXX..."]];
/* ---- enforcer 9x11 (final) and grow frames by scaling ---- */
S.enf = [[
"...XXX...",
"..XXXXX..",
"..XWXWX..",
"...XXX...",
"X..XXX..X",
"XXXXXXXXX",
"...XXX...",
"..XX.XX..",
"..X...X..",
".XX...XX.",
"X.......X"]];
/* ---- spark 5x5, 2 frames ---- */
S.spark = [[
"X...X",
".X.X.",
"..W..",
".X.X.",
"X...X"],[
"..X..",
"..X..",
"XXWXX",
"..X..",
"..X.."]];
/* ---- quark 9x9, 4 frames ---- */
S.quark = [[
"XXXXXXXXX",
"X.......X",
"X.Y...Y.X",
"X..Y.Y..X",
"X...W...X",
"X..Y.Y..X",
"X.Y...Y.X",
"X.......X",
"XXXXXXXXX"],[
".........",
".XXXXXXX.",
".X.....X.",
".X.YYY.X.",
".X.YWY.X.",
".X.YYY.X.",
".X.....X.",
".XXXXXXX.",
"........."],[
"Y...X...Y",
".Y..X..Y.",
"..Y.X.Y..",
"...YXY...",
"XXXXWXXXX",
"...YXY...",
"..Y.X.Y..",
".Y..X..Y.",
"Y...X...Y"],[
"..XXXXX..",
".X.....X.",
"X..YYY..X",
"X.Y...Y.X",
"X.Y.W.Y.X",
"X.Y...Y.X",
"X..YYY..X",
".X.....X.",
"..XXXXX.."]];
/* ---- tank 13x15, 2 tread frames ---- */
S.tank = [[
"....RRRRR....",
"....RWRWR....",
"....RRRRR....",
"......R......",
".RRRRRRRRRRR.",
".R.........R.",
".R.GGG.GGG.R.",
".R.G.....G.R.",
".R.GGGGGGG.R.",
".R.........R.",
".RRRRRRRRRRR.",
"WBBWBBWBBWBBW",
"B...........B",
"WBBWBBWBBWBBW",
"............."],[
"....RRRRR....",
"....RWRWR....",
"....RRRRR....",
"......R......",
".RRRRRRRRRRR.",
".R.........R.",
".R.GGG.GGG.R.",
".R.G.....G.R.",
".R.GGGGGGG.R.",
".R.........R.",
".RRRRRRRRRRR.",
"BWBBWBBWBBWBB",
"W...........W",
"BWBBWBBWBBWBB",
"............."]];
/* ---- tank shell 7x7 ---- */
S.shell = [[
"...Y...",
"..YRY..",
".YRWRY.",
"YRWWWRY",
".YRWRY.",
"..YRY..",
"...Y..."]];
/* ---- electrodes: 9 shapes (X = post color), plus 2 kill frames drawn procedurally ---- */
S.posts = {
star: [
"....X....",
".X..X..X.",
"..X.X.X..",
"...XXX...",
"XXXXXXXXX",
"...XXX...",
"..X.X.X..",
".X..X..X.",
"....X...."],
snowflake: [
"....X....",
"...X.X...",
"..X.X.X..",
".X.X.X.X.",
"X.X.X.X.X",
".X.X.X.X.",
"..X.X.X..",
"...X.X...",
"....X...."],
square: [
"XXXXXXXXX",
"X.......X",
"X.XXXXX.X",
"X.X...X.X",
"X.X.X.X.X",
"X.X...X.X",
"X.XXXXX.X",
"X.......X",
"XXXXXXXXX"],
triangle: [
"........X",
".......XX",
"......XXX",
".....XXXX",
"....XXXXX",
"...XXXXXX",
"..XXXXXXX",
".XXXXXXXX",
"XXXXXXXXX"],
vbar: [
"XXXXX",
"XXXXX",
"XXXXX",
"XXXXX",
"XXXXX",
"XXXXX",
"XXXXX",
"XXXXX",
"XXXXX"],
diamond: [
"....X....",
"...XXX...",
"..XXXXX..",
".XXXXXXX.",
"XXXXXXXXX",
".XXXXXXX.",
"..XXXXX..",
"...XXX...",
"....X...."],
spike: [
"....X....",
"....X....",
"...XXX...",
"..XX.XX..",
"XXX...XXX",
"..XX.XX..",
"...XXX...",
"....X....",
"....X...."],
spiral: [
"XXXXXXXXX",
"X........",
"X.XXXXXXX",
"X.X.....X",
"X.X.XXX.X",
"X.X...X.X",
"X.XXXXX.X",
"X.......X",
"XXXXXXXXX"],
p2084: [
"XXXXXXXXXXXXXXXXX",
"X...............X",
"X.XX.XXX.X.X.XX.X",
"X..X.X.X.X.X.X..X",
"X.XX.X.X.XXX.XX.X",
"X.X..X.X...X.X.XX",
"X.XX.XXX...X.XX.X",
"X...............X",
"XXXXXXXXXXXXXXXXX"]
};
/* ---- skull 7x8 ---- */
S.skull = [[
".WWWWW.",
"WWWWWWW",
"W..W..W",
"W..W..W",
"WWW.WWW",
".WWWWW.",
".W.W.W.",
".WWWWW."]];
/* ---- small life icon 5x8 ---- */
S.life = [[
".OOO.",
"RRORR",
".RWR.",
".WWW.",
"MWMWM",
".W.W.",
".W.W.",
"WW.WW"]];
window.RTSPR = S;

/* ---- 5x7 font, hand drawn, one string per row ---- */
const F = {};
function g(ch, rows) { F[ch] = rows; }
g("A", [".XXX.","X...X","X...X","XXXXX","X...X","X...X","X...X"]);
g("B", ["XXXX.","X...X","X...X","XXXX.","X...X","X...X","XXXX."]);
g("C", [".XXXX","X....","X....","X....","X....","X....",".XXXX"]);
g("D", ["XXXX.","X...X","X...X","X...X","X...X","X...X","XXXX."]);
g("E", ["XXXXX","X....","X....","XXXX.","X....","X....","XXXXX"]);
g("F", ["XXXXX","X....","X....","XXXX.","X....","X....","X...."]);
g("G", [".XXXX","X....","X....","X..XX","X...X","X...X",".XXXX"]);
g("H", ["X...X","X...X","X...X","XXXXX","X...X","X...X","X...X"]);
g("I", ["XXX",".X.",".X.",".X.",".X.",".X.","XXX"]);
g("J", ["....X","....X","....X","....X","X...X","X...X",".XXX."]);
g("K", ["X...X","X..X.","X.X..","XX...","X.X..","X..X.","X...X"]);
g("L", ["X....","X....","X....","X....","X....","X....","XXXXX"]);
g("M", ["X...X","XX.XX","X.X.X","X.X.X","X...X","X...X","X...X"]);
g("N", ["X...X","XX..X","X.X.X","X..XX","X...X","X...X","X...X"]);
g("O", [".XXX.","X...X","X...X","X...X","X...X","X...X",".XXX."]);
g("P", ["XXXX.","X...X","X...X","XXXX.","X....","X....","X...."]);
g("Q", [".XXX.","X...X","X...X","X...X","X.X.X","X..X.",".XX.X"]);
g("R", ["XXXX.","X...X","X...X","XXXX.","X.X..","X..X.","X...X"]);
g("S", [".XXXX","X....","X....",".XXX.","....X","....X","XXXX."]);
g("T", ["XXXXX","..X..","..X..","..X..","..X..","..X..","..X.."]);
g("U", ["X...X","X...X","X...X","X...X","X...X","X...X",".XXX."]);
g("V", ["X...X","X...X","X...X","X...X",".X.X.",".X.X.","..X.."]);
g("W", ["X...X","X...X","X...X","X.X.X","X.X.X","XX.XX","X...X"]);
g("X", ["X...X","X...X",".X.X.","..X..",".X.X.","X...X","X...X"]);
g("Y", ["X...X","X...X",".X.X.","..X..","..X..","..X..","..X.."]);
g("Z", ["XXXXX","....X","...X.","..X..",".X...","X....","XXXXX"]);
g("0", [".XXX.","X...X","X..XX","X.X.X","XX..X","X...X",".XXX."]);
g("1", ["..X..",".XX..","..X..","..X..","..X..","..X..",".XXX."]);
g("2", [".XXX.","X...X","....X","...X.","..X..",".X...","XXXXX"]);
g("3", ["XXXX.","....X","....X",".XXX.","....X","....X","XXXX."]);
g("4", ["...X.","..XX.",".X.X.","X..X.","XXXXX","...X.","...X."]);
g("5", ["XXXXX","X....","XXXX.","....X","....X","X...X",".XXX."]);
g("6", [".XXX.","X....","X....","XXXX.","X...X","X...X",".XXX."]);
g("7", ["XXXXX","....X","...X.","..X..","..X..","..X..","..X.."]);
g("8", [".XXX.","X...X","X...X",".XXX.","X...X","X...X",".XXX."]);
g("9", [".XXX.","X...X","X...X",".XXXX","....X","....X",".XXX."]);
g(".", [".",".",".",".",".",".","X"]);
g(",", ["..","..","..","..","..",".X","X."]);
g(":", [".",".","X",".",".","X","."]);
g("!", ["X","X","X","X","X",".","X"]);
g("?", [".XXX.","X...X","....X","...X.","..X..",".....","..X.."]);
g("-", ["...","...","...","XXX","...","...","..."]);
g("(", [".X","X.","X.","X.","X.","X.",".X"]);
g(")", ["X.",".X",".X",".X",".X",".X","X."]);
g("'", ["X","X",".",".",".",".","."]);
g("/", ["....X","....X","...X.","..X..",".X...","X....","X...."]);
g("=", ["...","...","XXX","...","XXX","...","..."]);
g(" ", ["...","...","...","...","...","...","..."]);
/* square HUD digits 5x7 (blocky, like the cabinet score) */
const D = {};
D["0"] = ["XXXXX","X...X","X...X","X...X","X...X","X...X","XXXXX"];
D["1"] = ["..X..","..X..","..X..","..X..","..X..","..X..","..X.."];
D["2"] = ["XXXXX","....X","....X","XXXXX","X....","X....","XXXXX"];
D["3"] = ["XXXXX","....X","....X",".XXXX","....X","....X","XXXXX"];
D["4"] = ["X...X","X...X","X...X","XXXXX","....X","....X","....X"];
D["5"] = ["XXXXX","X....","X....","XXXXX","....X","....X","XXXXX"];
D["6"] = ["XXXXX","X....","X....","XXXXX","X...X","X...X","XXXXX"];
D["7"] = ["XXXXX","....X","...X.","..X..","..X..","..X..","..X.."];
D["8"] = ["XXXXX","X...X","X...X","XXXXX","X...X","X...X","XXXXX"];
D["9"] = ["XXXXX","X...X","X...X","XXXXX","....X","....X","XXXXX"];
window.RTFONT = F; window.RTDIGITS = D;
})();
