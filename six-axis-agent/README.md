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

## AI chat and local commands · AI 对话与本地指令

On the IEC site, the lab checks the AI service when it opens. **AI connected** means you can describe a task in your own words or ask a question. The service receives your request, recent conversation and simulated desk state. Some requests include an image of the simulation. Keep personal details out of the conversation. If you use the microphone, your browser may send audio to its speech service.

在 IEC 网站上，实验室打开时会自动检查 AI 服务。看到 **AI 已连接** 后，可以用自己的话描述任务或提问。AI 服务会收到你的指令、近期对话和模拟桌面信息。部分请求会附上模拟画面的截图。请勿输入个人信息。使用麦克风时，浏览器可能会将音频发送到语音识别服务。

If the service is unavailable, the lab switches to **Local**. Typed commands then stay in the browser. Use the examples above, type **Help** or open **Command ideas**. The same planner, collision checks, previews and replay still work. If a reply is interrupted, review the restored draft before sending it again. **Retry AI** checks the connection without resending drafts or local chat. Your desk and recordings stay in place. Keep the tab open to keep recordings.

连接失败时，实验室会切换到**本地指令**，文字指令只在浏览器中处理。可以使用上表的句式，输入“帮助”或打开“指令示例”。路径规划、碰撞检查、预览和回放仍可使用。若回复中断，请检查输入框中恢复的指令后再发送。**重连 AI** 只会检查连接，不会发送草稿或本地对话，也不会重置桌面或录制。关闭页面后录制将丢失。

## Deployment

[deployment.mjs](deployment.mjs) enables hosted chat only on `https://bnta-iec.github.io`. The [client](agent.mjs) sends requests to `https://bnta-robot-lab-connection.zhinii.chatgpt.site/api/chat`. Forks and locally served downloads use **Local commands** by default. To connect a separate deployment, configure its own relay URL, authorize the deployment origin on that relay and update the origin check. Keep provider keys on the server.

From the repository root, run `node --test tests/local-commands.test.mjs tests/six-connection.test.mjs`. With Playwright and Chrome available, run `node tests/six-connection.browser.mjs` to check the UI. The browser test intercepts requests, so it does not verify the production service.

Adapted from Christopher Hansen's [BNTA Robotics](https://github.com/zhinii/bnta-robotics/tree/2b769bbb7feb566575e52f1a0097e927cfd04722/six-axis-agent). The desk simulation uses a scaled [FAIRINO FR5 model](assets/fr5-provenance.json). See the [software license](LICENSE) and [shared library notices](../README.md#credits).
