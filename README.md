# Petal Rush
trying out 

A three-act WebGL 2 adventure. Race four rivals, hunt six stars across the valley, ruins and snowfields, then battle the Sky Guardian at the end of the mill course.

## Development

Use Node 22.12+ and npm.

```sh
npm install
npm run dev
```

Run `npm test` for the simulation and camera checks. The tests exercise game logic with a mock renderer. They do not benchmark GPU performance.

```sh
npm run build
npm run preview
```

Deploy the contents of the generated `dist/` directory to a static HTTP host. Relative URLs support subdirectories. GitHub Pages can also serve main from the repository root. The import map resolves Three.js 0.180.0 and its local addons in three-addons/. Keep these files aligned with the npm version when upgrading.

## Controls

| Act | Keyboard |
| --- | --- |
| Race | A/D steer, S brakes, Shift or Space boosts. Tap boost during a jump to roll. |
| Valley | A/D move, Space jumps and glides, S slams. |
| Mill | WASD moves, Space jumps, C cycles cameras, F swings or deflects. |

Arrow keys also work. Escape pauses. On mobile use the touch buttons. Break the Guardian's shield by landing on all three seals, then return four shots when the target turns gold.

Settings and best times are stored locally. High and Ultra use floating-point render targets when supported. Low disables dynamic shadows. Reduced motion limits camera shake, field-of-view changes and speed streaks.

## Project

The race and platformers live in game.js and quest.js. Physics.js supplies the fixed simulation clock. CameraController.js, PostProcessing.js and Environment.js handle the WebGL presentation. AssetManager.js preloads local assets. UIManager.js handles preferences. Run `node bird.mjs` to regenerate the original animated swift GLB.

Three.js and its addons are distributed under the [MIT license](THREE-LICENSE.txt).
