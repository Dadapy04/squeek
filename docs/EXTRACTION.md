# The cost of going deeper

In a guest run on seed 1 the shard (49) and relic (40) were banked without attacking or losing HP in under 9 seconds. Changing rooms broke aggro. The start-room extraction circle was invisible. A boss win could also put the player on automatic stairs.

## Priorities for playtesting

1. **Make the return dangerous.** One hunter follows between rooms. Kill it once for safety on this floor. A hit interrupts the three-second exit. It never drops loot or holds a combat door shut.
2. **Make greed a visible choice.** Preview the next alert before pickup. The first 49 coins allow 10 seconds on D1, taking the next 40 cuts that to 4. Insurance protects one item. Below 18 the countdown cools until the hunter arrives. Once present it stays.
3. **Ask before descent.** Show the next boss, sword, power target, HP after healing and exposed value. The alternative requires physically getting back to the green circle. Ground loot stays behind.
4. **Let skill beat the clock.** An alert and final countdown ticks precede the committed sweep. Blocking or evading a would-be hit during the final second or below 25% HP stuns the hunter for 2.6 seconds. No free revive.

|Depth|18+ seconds|36+|60+|Speed|Windup (ms)|Damage|Decision|
|--|--:|--:|--:|--:|--:|--:|--|
|1|18|10|4|90|730|15|Bank the shard or take both|
|2|17|9|3.65|94|690|18|Turn and fight before it catches up|
|3|16|8|3.3|98|650|21|Leave room to dodge around spores|
|4|15|7|2.95|102|610|24|Clear the route before looting the hive|
|5|14|6|2.6|106|570|27|Use the mine barrels against the pursuit|
|6|13|5|2.25|110|530|30|Keep the path out of webs|
|7|12|4|2|114|490|33|Save shield charges for the final exit|

Times count active simulation. The hunter tracks only newly looted unprotected value. Equipment from home is still lost on death. Tuning check on a phone: compare a one-item escape against both pickups, with and without a timed guard. A cautious D1 return should be viable without combat. Greed should require a reaction. No changes to the server economy or reward tables.

## HD expedition

On the seven floors the optional return targets are 36, 45, 60, 75, 90, 120 and 150 coins of fresh loot. They are displayed when no urgent warning is active. A check on the result screen acknowledges the target without changing settlement. The arrow follows the camera to an open door or the exit circle. An item can stay on the ground until the party leaves the floor.

### Field controls

| Action | Touch | Keyboard / mouse | Standard pad |
| --- | --- | --- | --- |
| Walk, look | Left stick, right drag | WASD, right drag or V to lock | Left and right sticks |
| Run | Tap sprint while moving | Shift | RB |
| Attack | Sword | Left click or J | X or RT |
| Guard, evade | Hold shield, tap evade | F, K | LB or LT, B |
| Loot, interact | Context actions | G, E | A |
| Soul Melter | Take at start, then tap Soul | G, then Q | A, then Y |
| Bag, pause | Bag, pause | I or Tab, Esc | Select, Start |
| Stairs | Confirm or cancel | Select in dialog | A to descend, B to cancel |

A second accepted slash within 0.95 s changes direction. Both strikes use the same damage window from 80 to 210 ms into a 340 ms action. The visual wake samples up to 97 ms of that path. Soul Melter detonates after 550 ms in a radius of 150 simulation units. It leaves 10 stamina at the start of the cast. Surviving targets are stunned for 1.2 s. Nearby live barrels start a 1.2 s fuse and may already have a shorter fuse burning. Move outside the red ring before impact. The normal barrel has a 1 s fuse and a 52-unit blast radius.

### Pages release and rollback

Build with Node 22 and run `npm test` and `npm run build`. Serve the compiled directory and check a guest run, transfer from the previous build, rendered floors, controls, audio and banked loot. Release the entry and its changed content-hashed assets through a PR targeting `gh-pages`. Retain all old assets and other game entry points.

For this release the recovery point is `a1d6520d936719df2cb51c7194b3e9da7b0de772`. From a clean worktree, branch off the latest `origin/gh-pages`, run `git restore --source=a1d6520d936719df2cb51c7194b3e9da7b0de772 -- index.html` and submit the restored entry in a rollback PR to `gh-pages`. Verify Pages build status, the served HTML, its asset hashes and an isolated guest session. No DNS or player data changes are involved.
