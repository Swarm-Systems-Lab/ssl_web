---
title: "How distributed are robot teams? Most of their ROS code shares one frame"
date: 2026-12-26
summary: "Robot teams are often called distributed, yet most of their open ROS code is written in a frame that all the robots share, often when the task names no map. We looked at 1804 repositories, with the evidence for each."
image: ./01-puppets.png
imageAlt: "A linocut in black and green: a coordinate frame, drawn as a board with a grid and the axes x, y and z, holds the strings of fifty-four drones in ranks, while seven green aircraft fly free, linked only to each other"
works: ["T3"]
---

*In black, the 1458 repositories, out of 1804, whose robots hang from a shared frame: each drone stands for 27 of them. In green, one by one, the 7 packages we found that cut the strings: their robots look only at each other.*

Robot teams are often presented as distributed: no robot in charge, each one deciding with what it knows. But if they all need the same frame, something is still shared by everyone, and somebody has to provide it. We asked one question of the 1804 open ROS repositories for robot teams that we found on GitHub: is the code written in a frame that all robots share, such as a common map or satellite positions? A script finds one in 1458 of them.

Sometimes the task asks for it: a map for people needs a frame. But among the 471 repositories that come with a paper, 397 rely on a shared frame, and in 209 of those the task names no map. We think that the field has turned a convenience into a habit. The habit has a price: the frame comes from satellites, motion capture or anchors, and a team that leans on it is in trouble where they do not reach. ROS 2 removed the central server of ROS 1, but its conventions kept the frame.

It can be done otherwise, though it is rare: we found only 7 packages with no shared frame, and in all of them the robots flock, follow or locate each other with their on-board sensors. Our criticism is of the convention, ours included, and not of any one package. The searches and the readings were done with the AI model Claude, under our direction, and every entry links to the code it rests on. [Browse the study](/ros-teams), and [tell us](mailto:swarmsystemslab@gmail.com) if we got yours wrong.
