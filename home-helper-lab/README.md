# <img src="../assets/bnta-tree.png" width="40" alt="BNTA"> Home Helper Lab · 家庭机器人助手

Design a mobile robot arm and test it in a simulated home. This Grade 7 lab connects arm geometry, movement planning and physical contact.

1. Start with the mobile base. Add joints and links until the gripper can reach the package.
2. Move the base, joints and gripper to record a program. Run the test to see whether the package reaches the shelf inside the house.
3. Adapt your arm to place a flowerpot on the window shelf, then stand up the bin. Use **Play all** to replay the three attempts in order.

Choose **Save** before leaving. **Open** restores the designs and programs from your downloaded JSON file.

## Local use

From the repository root, run `python -m http.server 8000 --bind 127.0.0.1` and open [Home Helper Lab](http://127.0.0.1:8000/home-helper-lab/). The BNTA tree links back to [Robotics Lab](../).

## Credits

BNTA IEC edition of the design and programming app from `zhinii/bnta-home-helper-lab`, revision `d7258c5`. This edition adds BNTA branding and navigation. [Library credits and licenses](vendor/NOTICE.txt) cover Three.js, Manifold and Rapier.
