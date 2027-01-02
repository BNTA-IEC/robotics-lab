# <img src="assets/bnta-tree.png" alt="BNTA" width="44"> Robotics Lab · 机器人实验室

**BNTA Interdisciplinary Education Center · 北京市新英才学校交叉学科中心**

[Open Robotics Lab](https://bnta-iec.github.io/robotics-lab/) · [中文入口](https://bnta-iec.github.io/robotics-lab/?lang=zh)

Three browser simulations let students control an arm, give a robot instructions and design a machine for a household task. Choose any lab. No account, installation or physical robot is required.

在浏览器里操控机械臂、用指令整理书桌，或设计一台解决家庭实际问题的机器人。三个项目均可独立体验，无需登录、安装软件或连接实体机器人。

| Open a lab · 进入项目 | First activity · 入门任务 | Guide and source · 使用说明与源码 |
| --- | --- | --- |
| [Robot Arm Lab](https://bnta-iec.github.io/robotics-lab/robot-arm-lab/) · [机械臂实验室](https://bnta-iec.github.io/robotics-lab/robot-arm-lab/?lang=zh) | Move a gripper along X, Y and Z. Record a pickup and replay it.<br>调节三个坐标，录制并回放抓取动作。 | [Control and programming](robot-arm-lab/) |
| [Six Axis Agent](https://bnta-iec.github.io/robotics-lab/six-axis-agent/) · [六轴机械臂助手](https://bnta-iec.github.io/robotics-lab/six-axis-agent/?lang=zh) | Give one command, check its preview, then arrange objects to match the reference desk.<br>输入一条指令，检查动作预览，再对照参考图整理桌面。 | [Command examples](six-axis-agent/) |
| [Home Helper Lab](https://bnta-iec.github.io/robotics-lab/home-helper-lab/) · 家庭机器人助手 | Choose a base and mount, assemble joints and links, fit a tool and program eight round trips.<br>为八项家庭与花园任务选择底座和安装位置，组装关节与连杆，选配工具并编程完成往返。 | [Design and programming](home-helper-lab/) |

## Classroom use · 课堂使用

**Home Helper Lab · Fixed tools** — [Lift a tapered vase](https://bnta-iec.github.io/robotics-lab/home-helper-lab/fixed-tools.html#vase) or [carry a mug to the sink](https://bnta-iec.github.io/robotics-lab/home-helper-lab/fixed-tools.html#mug). Students design a rigid fork or hook and use the robot's motion to pick up and release the object. [Teacher notes and film](home-helper-lab/FIXED-TOOLS.md)

在家庭机器人助手的固定工具实验中，学生可调整固定叉的间距和长度来搬运花瓶，或设计挂钩将咖啡杯送到水槽。

See the [classroom audit](CLASSROOM-AUDIT.md) for checks, limits and teaching suggestions.

- Use a WebGL 2 browser. A laptop or tablet gives more space for controls and the 3D view. Select the BNTA tree in any lab to return to the collection.
- Robot Arm Lab and Six Axis Agent support English and Chinese. Home Helper Lab uses English controls.
- **Six Axis Agent** checks the BNTA Qwen connection on IEC Pages. Look for **AI connected** before using free-form chat. In **Local** mode, use the [English and Chinese command examples](six-axis-agent/README.md) or choose **Retry AI**. Forks and local copies start in local mode. Optional dictation uses your browser's speech service.
- Save Robot Arm Lab and Home Helper Lab files before leaving. Six Axis recordings stay in the current page session. This collection contains the student tools only.

建议使用支持 WebGL 2 的电脑或平板浏览器。点击各项目左上角的校徽可返回首页。前两个项目支持中英文，家庭机器人助手使用英文界面。六轴机械臂助手显示“AI 已连接”后即可自由对话。若显示“本地指令”，可按中英文示例操作或选择“重连 AI”。下载和派生版本默认使用本地指令。离开前请保存机械臂实验室和家庭机器人助手的文件，六轴录制仅在本次页面会话中保留。

## Run and maintain

Serve this folder as a single static site. From the repository root, run `python -m http.server 8000 --bind 127.0.0.1` and visit [localhost](http://127.0.0.1:8000/). The BNTA tree is bundled in `assets/bnta-tree.png` and loads relative to each page, even under a different repository name. No build step is needed. Keep the folders together because the two arm simulators share Three.js, kinematics and the FR5 rig.

GitHub Pages serves the root of `main`. The empty `.nojekyll` file preserves the static tree. Run `node --test tests/*.test.mjs` with a current Node.js installation to check the package and local command sequences.

## Credits

Developed by Christopher Hansen for the BNTA Interdisciplinary Education Center. The previews are views of the included simulations. The BNTA tree identifies Beijing New Talent Academy.

The arm labs build on [BNTA Robotics](https://github.com/zhinii/bnta-robotics/tree/2b769bbb7feb566575e52f1a0097e927cfd04722). Their original MIT notices are retained in [Robot Arm Lab](robot-arm-lab/LICENSE) and [Six Axis Agent](six-axis-agent/LICENSE). The FAIRINO FR5 model records are included with [Robot Arm Lab](robot-arm-lab/assets/challenge-fr5/PROVENANCE.json) and [Six Axis Agent](six-axis-agent/assets/fr5-provenance.json). See [Three.js](robot-arm-lab/vendor/three/LICENSE), [meshoptimizer](robot-arm-lab/vendor/three/examples/jsm/libs/MESHOPT-LICENSE.md) and [Home Helper library notices](home-helper-lab/vendor/NOTICE.txt) for third-party credits. Preserve the original notices when sharing. No additional license is granted here for school branding, CAD or other third-party materials.
