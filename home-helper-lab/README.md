# <img src="../assets/bnta-tree.png" width="40" alt="BNTA"> Home Helper Lab · 家庭机器人助手

Design a mobile robot arm and test it in a simulated home. This Grade 7 lab connects arm geometry, movement planning and physical contact.

## Fixed Tool Lab

Choose the [tapered vase](https://bnta-iec.github.io/robotics-lab/home-helper-lab/fixed-tools.html#vase) or the [coffee mug](https://bnta-iec.github.io/robotics-lab/home-helper-lab/fixed-tools.html#mug). Inspect the object, then pick either a fixed fork or a fixed hook. Set the tool dimensions and predict where the first contact will happen. Choose **Test design** to check, or **Step** to inspect one stage at a time. Switch tools to compare your results.

The lab remembers both tools for each object in this tab. **View trials** restores an earlier test. **My designs → Save designs** keeps all four sets of dimensions, your selections and up to 30 trials in one file. The fixed tools run independently of the three mobile arm missions.

[Watch the demonstration](https://bnta-iec.github.io/robotics-lab/home-helper-lab/media/fixed-tools.mp4) · [Teacher notes, geometry and sources](FIXED-TOOLS.md)

## Mobile arm missions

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
