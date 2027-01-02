# <img src="../assets/bnta-tree.png" width="40" alt="BNTA"> Home Helper Lab · 家庭机器人助手

[Explore the house and garden](https://bnta-iec.github.io/robotics-lab/home-helper-lab/). Choose a location on the map, adjust the robot, choose an attachment and program a complete trip. Each job starts in its parking position. Both **Task** and **Parked** must be checked at the end.

## Eight missions

| Location | Starter mechanism | Design challenge |
| --- | --- | --- |
| [Entryway](https://bnta-iec.github.io/robotics-lab/home-helper-lab/#parcel) | Mobile manipulator | Reach the parcel over the mat, avoid the boots and place it on the bench. |
| [Greenhouse](https://bnta-iec.github.io/robotics-lab/home-helper-lab/#pots) | SCARA | Lift the seedling above the divider and swing around the plant marker. |
| [Kitchen](https://bnta-iec.github.io/robotics-lab/home-helper-lab/#water) | Articulated arm | Carry a pitcher upright under the tap and control its tilt at the basil. |
| [Vegetable garden](https://bnta-iec.github.io/robotics-lab/home-helper-lab/#weed) | Cartesian gantry | Remove a dandelion and keep the hanging root clear of the lettuce and hose. |
| [Packing shed](https://bnta-iec.github.io/robotics-lab/home-helper-lab/#berry) | Delta | Use one tool on three linked arms to move a strawberry into a free pocket. |
| [Window](https://bnta-iec.github.io/robotics-lab/home-helper-lab/#glass) | Suction climber | Cover the marked pane without gaps and finish attached at the pickup mark. |
| [Lawn](https://bnta-iec.github.io/robotics-lab/home-helper-lab/#mow) | Mowing rover | Fit eight strips around the tree, stop cutting and reverse into the dock. |
| [Pantry](https://bnta-iec.github.io/robotics-lab/home-helper-lab/#pantry) | Shelf lift | Raise a cereal carton over a shelf lip and deliver it to the lower ledge. |

## Build your own robot

In any mission, open **Design → Build your own**. Each setting offers two or three base types. Choose a mounting position on the base. Try moving a shoulder from a fixed bracket onto a sliding rail, or compare a rover's centre and edge mounts.

Build from the base toward the tool. Add, remove or reorder up to six links. Choose a joint for each one and enter the length in centimetres. **Suggested links** resets just the chain for the current mounting point. Switching back to **Starter robot** keeps the custom chain for later.

| Joint | Motion |
| --- | --- |
| Ball | The link points in any direction. |
| Swivel | The link stays horizontal as it turns. |
| Front or side hinge | The link swings in one vertical plane. |
| Slide | The link can extend up to its set length in either direction along one axis. Choose left/right, up/down or depth. |

**Arm** centres the camera on the chain. Drag **Example poses** to check the distance from the mount to the wrist against the total length. A short arm leaves a dotted red gap. A long arm can also fail if it cannot fold tightly enough, a joint cannot move in the right direction, or a link hits an obstacle. Example poses let you inspect reach and do not count towards completion.

**Try a comparison in the greenhouse.** Select the sliding rail, use its suggested lengths and change both joints to side hinges. The rail handles sideways travel. Now change only the base to the fixed gantry. Which joint would you change to get that movement back?

## Design and program

1. Open **Mission brief**. Sketch what the robot should avoid and where the empty tool should finish. Choose a tool and adjust its robot's dimensions in **Design**. Drag to orbit the scene, or use the top and front views.
2. In **Program**, tap commands in order. **Key** explains each move. Leave preview on to try the moves immediately, or turn it off to predict a whole route first. A program holds up to 80 commands.
3. Use **Step** to advance one command. **Run** replays from the starting pose. Select a row to inspect a specific movement. If blocked, use **+** on that row to insert a missing command, or move, copy or delete individual steps.
4. If an arm is blocked, open **Design** at that step to inspect the position it tried to reach. Change the mount, joint or length and rerun the same commands. **Example** opens a separate worked solution. **My design** restores the student's work. Examples do not earn progress.
5. **Save** downloads the designs, commands and completion records for all eight missions. **Open** validates the file before replacing the current project. The browser also keeps a local copy when storage is available. Save before sharing a device.

The custom arm uses simplified, room-aligned joint axes and an automatically aligned wrist. Commands move the tool between mission stops. The simulator checks the starting pose and samples ten positions per move for reach and selected obstacles, alongside the job's tool and load rules. It does not model every collision, force or motor, or control real equipment. For direct joint control, visit [Robot Arm Lab](../robot-arm-lab/).

The current project format (v2) reads earlier eight-mission files (v1). Open custom designs in the current lab to retain all mounting and joint settings.

Older files remain usable in their original tools. [Classic Mobile Lab](classic.html) and [Fixed Tool Lab](fixed-tools.html) keep separate project formats.

## Fixed Tool Lab

Choose the [tapered vase](https://bnta-iec.github.io/robotics-lab/home-helper-lab/fixed-tools.html#vase) or the [coffee mug](https://bnta-iec.github.io/robotics-lab/home-helper-lab/fixed-tools.html#mug). Inspect the object, then pick either a fixed fork or a fixed hook. Set the tool dimensions and predict where the first contact will happen. Choose **Test design** to check, or **Step** to inspect one stage at a time. Switch tools to compare your results.

The lab remembers both tools for each object in this tab. **View trials** restores an earlier test. **My designs → Save designs** keeps all four sets of dimensions, your selections and up to 30 trials in one file. The fixed tools run independently of the three mobile arm missions.

[Watch the demonstration](https://bnta-iec.github.io/robotics-lab/home-helper-lab/media/fixed-tools.mp4) · [Teacher notes, geometry and sources](FIXED-TOOLS.md)

## Classic Mobile Lab

[Open the original three mobile arm missions](https://bnta-iec.github.io/robotics-lab/home-helper-lab/classic.html) to build a robot link by link or reopen an earlier classroom project.

1. Choose **Add first link** or **Try 3 links**. Use **End effector → Change** to compare tools. Select a joint to change its movement, link length or angle.
2. Switch between **At the start** and **At the finish**. The dotted line connects the tool centre and object centre at an example stop, 130 cm from the object. The numbers measure their horizontal and vertical separation. A suction pad needs to meet a face of the object. A zero gap between centres is not a grasp test.
3. Move the base, joints and tool to record a program. Run the test to see whether the package reaches the shelf inside the house.
4. Adapt your arm to place a flowerpot on the window shelf, then stand up the bin. Use **Play all** to replay the three attempts in order.

## Choosing the tool

| End effector | Wrist to tip | Grip size | What to try |
| --- | --- | --- | --- |
| Parallel gripper | 52 cm | 44 cm opening | Leave room for both fingers around the object. |
| Long gripper | 64 cm | 30 cm opening | Grasp the package across its 24 cm side. Check the longer fingers for collisions. |
| Suction cup | 34 cm | 14 cm pad | Start on a flat, solid package or bin face and switch suction on. Use a gripper for the curved pot. |

The simulation checks pad coverage, distance and angle. It does not model vacuum pressure or material porosity. The demo shows one approach with the original gripper. Changing a recorded design moves the old program to **Previous attempts** for that task.

Choose **Save** before leaving. **Open** restores the designs and programs from your downloaded JSON file.

## Local use

From the repository root, run `python -m http.server 8000 --bind 127.0.0.1` and open [Home Helper Lab](http://127.0.0.1:8000/home-helper-lab/). The BNTA tree links back to [Robotics Lab](../).

## Credits

BNTA IEC edition of the design and programming app from `zhinii/bnta-home-helper-lab`, revision `d7258c5`. This edition adds BNTA branding and navigation. [Library credits and licenses](vendor/NOTICE.txt) cover Three.js, Manifold and Rapier.
