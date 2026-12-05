# Implementation notes

Sources for rules and numbers: the original program listing published for study, Sean Riddle's wave table notes, and observation of the game running in MAME (screen geometry, wave counts and parameters read from RAM for waves 1-11). No code, graphics or sound data was copied.

- Screen 292x240 visible, 60.096 Hz. Playfield X 7..143 (bytes, 2 px each), Y 24..234.
- Wave table: 40 rows of counts (grunts, electrodes, mom, dad, kid, hulks, brains, spheroids, quarks) and 12 speed parameters with the difficulty adjustment (factory level gives easier waves 1-4).
- Grunt speed-up: every 225 frames while fewer than 30 grunts remain, plus a 7/8 speed-up on each grunt kill.
- Lasers: first shot after the stick holds a direction for 2 frames, then every 8 frames, 4 on screen.
- Restart after a death: leftover enforcers turn into spheroids (1 per 4), easier timers on early waves when you are low on men.
- Test hook: window.__rt (state, events, sounds, jumpWave, setAutoplay, setInvincible, spawn, step). Autoplay is off unless ?autoplay=1 or the hook turns it on.
