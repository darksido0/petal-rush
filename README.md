# petal-rush
trying out 

## Play Petal Rush

Select Adventure to race across floating islands, glide through the valley, ruins and snowfields, then swing between the mill decks in 3D. Time Trial lets you focus on the race.

### Run locally

Use a browser with WebGL 2 support. From the repository root, run

```sh
python3 -m http.server 8000
```

Open [localhost:8000](http://localhost:8000/). The game uses JavaScript modules and includes its assets and Three.js locally. No build step is required.

### Controls

| Act | Keyboard |
| --- | --- |
| Race | A/D to steer, S to brake, Shift or Space to boost |
| 2D platformer | A/D to move, Space to jump, hold Space to glide, S in midair to slam |
| 3D mill | WASD to move, Space to jump, F to hook or deflect, C to change camera |

Arrow keys also work for movement. On mobile, use the on-screen controls.

Three.js is distributed under the [MIT license](THREE-LICENSE.txt).
