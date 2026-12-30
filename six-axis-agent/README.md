# <img src="../assets/bnta-tree.png" width="40" alt="BNTA"> Six Axis Agent · 六轴机械臂助手

[Open the lab](https://bnta-iec.github.io/robotics-lab/six-axis-agent/?lang=en) · [中文入口](https://bnta-iec.github.io/robotics-lab/six-axis-agent/?lang=zh)

Guide a simulated six-axis arm to match the reference desk. Each level has a picture and clues. Choose **Top view** to see the rulers. **Start recording** resets the desk, so practice first. Review each preview and choose **Run movement**. Choose **Finish** and then **Play recording** to compare the result with the reference.

参照图片和线索整理桌面。切换到**俯视图**查看刻度尺。**开始录制**会重置桌面，建议先练习。每次输入一条指令，检查预览后选择**执行动作**。完成后结束录制，回放并对照参考图检查结果。

| English | 中文 |
| --- | --- |
| Where is the red book? | 红书在哪里？ |
| Put the red book on the left side of the shelf | 把红书放在整理架左边 |
| Put the blue notebook on the right side of the shelf | 把蓝色笔记本放在整理架右边 |
| Put the pen in the holder | 把钢笔放进笔筒 |
| Move the holder 20 mm right | 把笔筒向右移动20毫米 |
| Undo | 撤销 |

**Local commands** recognize specific phrases, measurements and joint instructions. Type **Help** or open **Command ideas** for examples. Typed commands run in the browser. The microphone uses the browser's speech service if you activate it. Keep the tab open to keep your recordings.

**本地指令**支持特定句式、距离和关节角度。输入“帮助”或打开“指令示例”查看更多用法。文字指令在浏览器中处理。开启麦克风后会使用浏览器的语音服务。关闭页面后录制将丢失。

## Deployment

This static edition selects `local` in [deployment.mjs](deployment.mjs). The original AI client remains available in the source. Free-form chat requires an operational relay configured for this origin. Verify the relay and provider before selecting `hosted`. Keep provider keys on the server and out of the site. Local commands use the same motion planner, collision checks, previews and replay as the connected edition.

Adapted from Christopher Hansen's [BNTA Robotics](https://github.com/zhinii/bnta-robotics/tree/2b769bbb7feb566575e52f1a0097e927cfd04722/six-axis-agent). The desk simulation uses a scaled [FAIRINO FR5 model](assets/fr5-provenance.json). See the [software license](LICENSE) and [shared library notices](../README.md#credits).
