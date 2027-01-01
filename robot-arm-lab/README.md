# <img src="../assets/bnta-tree.png" width="40" alt="BNTA"> Robot Arm Lab · 机械臂实验室

Start with three coordinates. Move the simulated gripper along X, Y and Z, then switch to **6 joints** to see how the same FAIRINO FR5 arm reaches and rotates. Use the language menu to switch between English and 简体中文.

从 X、Y、Z 三个坐标开始，控制模拟夹爪的位置。切换到**六关节**，观察同一台 FAIRINO FR5 机械臂如何伸展和转动。可在顶部菜单切换中英文。

## Try a first move · 试一试

1. In **Explore**, change one coordinate. Compare the preview with the current position.<br>
   在**探索**中调整一个坐标，比较预览位置和当前位置。
2. Select **Move now** to follow a clear path. If the preview turns red, check the obstruction and try a different height.<br>
   路径畅通时，选择**立即移动**。如果预览变红，请检查障碍物并尝试调整高度。
3. Choose **Record** to start again with an empty program. Move the arm, close the gripper around a block and lift it. Choose **Finish**, then **Replay**.<br>
   选择**录制**，从初始场景和空白程序开始。移动机械臂，闭合夹爪夹住积木并抬起。选择**结束录制**，然后**回放**。

| Mode · 模式 | Activity · 活动 |
| --- | --- |
| Explore · 探索 | Pick up and rearrange blocks freely. 自由抓取和摆放积木。 |
| Easy · 简单 | Move a part between two platforms using XYZ. 使用 XYZ 坐标在两个平台间搬运零件。 |
| Medium · 中等 | Rotate a long part through a square opening. 调整长零件的角度，使其穿过方形开口。 |
| Hard · 困难 | Pass a part from one arm to the other. 让两台机械臂交接零件。 |

Challenges require a successful replay. Use **Program → Save file** before leaving or reloading. Use **Open file** to restore a saved JSON program. The simulator runs in the browser without a robot connection or an API key.

挑战需要通过完整回放才能完成。离开或刷新前，请在**程序 → 保存文件**中保存进度。选择**打开文件**即可载入 JSON 程序。模拟器在浏览器中运行，无需连接实体机械臂或使用 API 密钥。

Each activity keeps its own program of up to 100 steps while the tab is open. **Record**, **Clear steps** and **Open file** ask before replacing existing steps. To keep a copy, cancel and save the affected program first.

在当前页面中，每项活动可分别保留最多 100 个步骤。**录制**、**清空步骤**和**打开文件**会在覆盖已有步骤前请求确认。如需保留原程序，请取消操作，先保存相应活动的程序。

## Project files

Serve the collection from its root over HTTP and open `/robot-arm-lab/`. The shared BNTA logo lives in `../assets/`. The Six Axis Agent also imports this folder’s `fr5/rig.mjs`, `challenge-kinematics.mjs` and Three.js files. Keep these paths together.

[Robot Lab](https://github.com/zhinii/bnta-robotics) was developed by Christopher Hansen. This edition adapts the student challenge workspace from [revision 2b769bb](https://github.com/zhinii/bnta-robotics/tree/2b769bbb7feb566575e52f1a0097e927cfd04722/beginner-3axis). See the [original software license](LICENSE), [Three.js license](vendor/three/LICENSE), [meshoptimizer license](vendor/three/examples/jsm/libs/MESHOPT-LICENSE.md) and [FR5 mesh provenance](assets/challenge-fr5/PROVENANCE.json).
