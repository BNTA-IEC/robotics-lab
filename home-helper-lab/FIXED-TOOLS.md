# Fixed Tool Lab · Teacher notes

[Try the tapered vase](https://bnta-iec.github.io/robotics-lab/home-helper-lab/fixed-tools.html#vase) · [Try the coffee mug](https://bnta-iec.github.io/robotics-lab/home-helper-lab/fixed-tools.html#mug) · [Watch the 50-second film](https://bnta-iec.github.io/robotics-lab/home-helper-lab/media/fixed-tools.mp4)

**Can a robot pick something up without closing its fingers?** Ask students to sketch where the object will rest and how they will remove the tool once it is down.

## Common end effectors

An end effector is the device that does the work at the end of a robot arm. Examples include two- and three-finger grippers, vacuum cups, inspection cameras and welding tools. A [guide from Universal Robots](https://www.universal-robots.com/blog/robot-grippers-explained/) describes these families. A [magnetic gripper](https://onrobot.com/en/products/mg10-magnetic-gripper) can carry compatible ferromagnetic parts, including perforated steel where a suction seal is difficult.

**Passive** means the manipulator supplies the motion needed for grasping. In these activities the tool is also **rigid**. Its shape stays fixed throughout the run. Students change dimensions between attempts. A passive design can also use flexible material or a spring. The important distinction in this lesson is whether the tool needs its own actuator.

Research on [designing passive grippers](https://homes.cs.washington.edu/~milink/passive-gripper/) treats the shape of the gripper and the path it takes into the object as a joint design problem. The [robot tool-use survey](https://www.frontiersin.org/journals/robotics-and-ai/articles/10.3389/frobt.2022.1009488/full) describes experiments with different tool shapes and actions. The two exercises below are original classroom models. Their dimensions are specific to this simulation.

| Rigid tool | What carries the weight? | What must the student consider? |
| --- | --- | --- |
| Fork | Two tines under a widening surface or projecting edge | Entry gap, depth and support on both sides |
| Hook | A rigid tip or rail under a loop | Opening, orientation, retention and a way to slide out |
| Scoop or spatula | A broad surface under the load | Clearance under the leading edge and room to withdraw |
| Pusher | The table or floor | Direction of contact and a clear path along the supporting surface |

## Run a classroom investigation

1. Choose an object. Start with the empty wrist and ask students to identify two places where a tool might touch the object. Let them pick either end effector and explain their prediction. Save the **Examples** film for discussion after the first attempts.
2. Use **Step** and **Close-up** to see which surfaces meet first. Change one dimension and repeat. The robot follows the same approach each time.
3. Switch tools on the same object. Can a change of size fix the problem, or does a different part of the tool get in the way? Use **Test design** to see the transfer or the first stop.
4. Select **View trials** to restore a design. Returning to an object recalls the student's last tool choice for it. Each object keeps separate measurements for both tools.
5. **My designs → Save designs** downloads all four designs, both choices and the latest 30 trials. Earlier files reopen with their original tools and dimensions. The mobile arm missions use separate project files.

### Interpreting the stops

On the mug, a narrow fork can contact the wall first. A wider one may clear the wall and hit the bottom of the handle instead. Very short tines can miss both. On the vase, changing the hook offset can move the tip clear while the fixed side support still hits the taper. These outcomes depend on this approach height and tool geometry. A differently shaped tool or a different path could work.

### Tapered vase

At the bottom the vase has a radius of 3 cm. At the top, 18 cm up, its radius is 7.5 cm. The diameter at height *h* in centimetres is **6 + 0.5h**.

The top of each tine enters 2 cm above the table, where the vase is 7 cm across. The inside gap must exceed 7 cm to enter and stay below 15 cm to catch the widening sides. Each tine must extend beyond the centre, 9 cm from the bridge.

Try a 10 cm gap with 16 cm tines. At first contact the radius is 5 cm, so the fork has risen to **8 cm** above the vase base. It has moved up 6 cm before lifting the vase at all. Ask students to predict how a wider gap changes this distance.

### Kitchen mug

The handle opening is 5 cm wide and 5 cm high. It begins 4 cm from the mug centre and ends 9 cm from it. Subtract half the 1.5 cm hook width at both edges. The hook centre must be farther than 4.75 cm and closer than 8.25 cm from the mug centre.

The top of the hook rail starts 5.5 cm above the table. The upper handle bar begins at 8 cm. The lip must be shorter than 2.5 cm to pass underneath. This model also requires the lip to reach at least halfway up the 1.5 cm upper bar after engagement. Try a 6.5 cm offset and 1.5 cm lip. Follow the side support and watch the tip clear the bar as the mug settles onto the sink rack.

## Scope of the model

This is a slow, aligned motion with simplified contact checks. The test checks the geometry of this path, including release. It does not calculate friction, deformation, breakage or dynamic stability. Success in the simulation is not a physical load rating. The fixed tool activities leave the package, pot and bin programs unchanged.

Review [the contact and movement model](passive/model.mjs), [the 3D scene](passive/scene.mjs) and [the automated geometry tests](../tests/passive-model.test.mjs).
