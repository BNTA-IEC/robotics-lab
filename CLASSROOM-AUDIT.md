# Robotics Lab classroom audit

This review covers the browser simulations in [Robotics Lab](https://bnta-iec.github.io/robotics-lab/). It combines code review, automated simulation tests and Chrome checks. No physical robot was connected.

## Robot Arm Lab

| Finding | Change | How to verify |
| --- | --- | --- |
| In Hard mode at 844 × 390, the control area could shrink to 4 pixels high and task text could cover controls. | The editor is now 280 pixels high in that viewport. Scroll the controls to reach Record, or open the task information separately. | Open Hard mode, inspect the instructions, switch arms and change a joint. |
| Record, clear and file import could replace a student's program without warning. | Each asks before replacing steps. Cancel or Escape keeps the program. | Add a step, start recording and cancel. Check the step count. |
| Clicking the active activity could discard a position being edited. | Selecting the current activity keeps the target. | Type a coordinate and select the same activity again. |
| A malformed gripper action could replace a good program and break rendering. | The complete file is checked before any change. Replay recalculates the result. | Open a file with an invalid joint array and verify the original steps still run. |

**Teaching suggestion.** Ask students to reach one point in Explore using three coordinates. Then switch to six joints and keep the point while changing the gripper orientation. Ask what changed at the wrist.

## Home Helper Lab

| Finding | Change | How to verify |
| --- | --- | --- |
| Students were given one tool for every task. | Three end effectors change reach, contact, collision geometry, recording controls and replay. | Compare the [tool dimensions](home-helper-lab/README.md) and test the package, pot and bin. |
| A blank base left students guessing how to begin. | Students can build one link at a time or choose **Try 3 links**. One Undo removes the starter. | Add the starter, undo, then build the first link by hand. |
| Nearby measurements could overlap. A drawing alone gave little help with distance. | Labels avoid joints and controls. The tool and object centres have a live horizontal and vertical comparison in both views. | Change a length, switch to Top and compare start with finish. The example base stop is 130 cm away. Contact still needs a simulation test. |
| Short screens could clip controls or leave almost no space for the diagram. | The control panel scrolls separately and short portrait screens reserve room for the diagram. | Check the diagram and scroll to Undo on a 360 × 640 display. |
| Changing the tool can invalidate a recording. | The current task retains the old design and program in Previous attempts. Each task replays with its own tool. | Record a movement, change the tool and restore the old attempt. Save and reopen the project. |

**Teaching suggestion.** Try the long gripper across the 32 cm side of the package, then the 24 cm side. Ask students to predict which fits a 30 cm opening. Next, compare the flat package with the curved pot and explain why suction fails on one. The suction model checks contact and alignment. It does not simulate air leaks or materials.

## Six Axis Agent

IEC Pages checks the hosted Qwen service before displaying **AI connected**. The local mode supports a defined command vocabulary, movement previews and replay. A retry does not send local chat or an unsent draft. Forks and downloaded copies start in local mode.

A live smoke test should include a question that needs a free-form answer, such as “What does the wrist joint do?” Next ask for a wave, inspect the preview and cancel. An answer from the local command list alone cannot confirm AI connectivity.

## Durability and remaining limits

- Save a JSON file before leaving either design lab. Both request a browser warning for unsaved work. Mobile browsers may skip that warning on app closure. Save each Robot Arm activity separately.
- Home Helper was tested with a single project using suction for the package, long jaws for the pot and parallel jaws for the bin. Earlier gripper designs keep their original geometry.
- Six Axis Agent recordings last for the current tab. Keep it open through replay. AI availability depends on the BNTA relay, network and Qwen subscription.
- Chrome checks included desktop, small portrait and landscape viewports, and emulated touch. Physical iPad, Safari, student usability sessions and long-term classroom load remain untested.
- A useful next classroom check is to let students select a tool unaided, predict a failed grasp, switch tools and recover their first attempt from a saved file. Watch where they need assistance.
