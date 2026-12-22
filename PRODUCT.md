# Product

<!-- impeccable:product-schema 1 -->

## Platform

android

## Users
Teachers, in class, on a phone held in one hand with students watching. They need to pick who comes to the board now, and be able to show it was fair.

## Product Purpose
Every student of a class gets a fair turn. Success is calls saved every week.

## Positioning
Draws follow rounds and remember who has already been called, with per-list rules, fully offline.

## Operating Context
A classroom lesson: interruptions, a noisy room, one quick action between other things. The screen may be seen by the class.

## Capabilities and Constraints
- Draw (with replace, absent, justify, volunteer), several active rounds per list, random groups, waiting list, log, classes and subjects, rules, file backup.
- Expo (React Native). Android phones and tablets first; iPhone must work.
- No server, no network calls; all data stays on the device.
- Italian only, sentence case.

## Brand Commitments
Name "A chi tocca". The look is standard Android Material 3 (chosen over school-themed looks), seeded from the colour the teacher picks.

## Evidence on Hand
Only the invented sample classes in `expo/lib/sample.ts`. No real student data, testimonials or usage figures; never fabricate them.

## Product Principles
- Fairness is visible: who was called and who is left can always be checked.
- One tap to the next call.
- Routine actions are undoable; rare destructive ones are confirmed.
- What is in the log stays readable.
