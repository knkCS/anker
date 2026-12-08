# Guide a person through steps in a drawer

As a UI developer, I want a wizard in a drawer from anker, so that every product's multi-step flows look and behave the same.

## Context

A developer builds a multi-step flow (starting an Import, an export) with `WizardDrawer` from `@knkcs/anker/components`. They give it a title, a list of steps (each an id, a title, its content and whether it can proceed) and the actions of the last step. The wizard draws anker's Drawer with a Stepper in its header and Cancel, Back and Next in its footer. A step's content reaches the wizard through `useWizardDrawer()`, whose `goTo` sends it back to an earlier step. Closing after any input asks through anker's ConfirmModal, so the wizard needs a `ConfirmModalProvider` above it.

## Acceptance Criteria

1. `WizardDrawer` is exported from `@knkcs/anker/components` and shows a Drawer whose header holds a Stepper of the given steps.
2. Its footer offers Cancel, Back and Next; Back is hidden on the first step, and Next is disabled while the current step says it cannot proceed.
3. On the last step, the footer shows the actions the developer gives instead of Next.
4. A developer can send the wizard back to an earlier step, for a review step's "Change" links.
5. Closing the wizard after any input asks for confirmation before discarding it.

## Evidence

Checked at commit `9cd890ef48092d514f2b49f70b6fc3a16c4ab096`. `src/components/wizard-drawer/wizard-drawer.test.tsx` passed 16 of 16 tests when run with `npx vitest run src/components/wizard-drawer`. CI's `check` job (`npm run test`) passed on the same commit. The screenshots show the Storybook story `Components/WizardDrawer › Default`, built with `storybook build` and driven in headless Chromium.

- AC1: `npm run build`, then `import("./dist/components/index.js")`, gave `WizardDrawer` and `useWizardDrawer` as functions. The test "shows a drawer whose header holds a Stepper of the steps" passed. It finds the dialog named by the title, all three step titles in the header's Stepper, and `aria-current="step"` on the first. The header shows the Stepper Source File, Import Profile and Review: ![The wizard drawer with a Stepper of three steps in its header](assets/guide-a-person-through-steps-in-a-drawer/ac1-ac2-first-step.png)
- AC2: these tests passed: "offers Cancel and Next but no Back on the first step", "disables Next while the current step cannot proceed" and "moves forward with Next and back with Back". In the story, the first step had no Back button and a disabled Next while its field was empty (both read back by Playwright). The same screenshot shows Cancel and a disabled Next.
- AC3: the test "shows the developer's actions instead of Next on the last step" passed. On the Review step the footer shows Cancel, Back and the developer's Dry Run and Start Import, and no Next: ![The Review step's footer offers Back, Dry Run and Start Import instead of Next](assets/guide-a-person-through-steps-in-a-drawer/ac3-ac4-review-step.png)
- AC4: these tests passed: "lets a step send the wizard back to an earlier step" (by index), "sends the wizard back to a step named by its id" and "does not let goTo skip ahead past steps not yet passed". In the story, clicking the Review step's first "Change" returned the wizard to Source File, with the value typed there kept: ![Back on the Source File step after clicking Change](assets/guide-a-person-through-steps-in-a-drawer/ac4-back-to-earlier-step.png)
- AC5: these tests passed: "closes without asking when nothing was entered", "asks before discarding input, and keeps the wizard open when the person stays", "closes once the person confirms discarding their input", "counts moving past the first step as input" and "still notices typed input when the developer passes `dirty={false}`". In the story, Cancel after typing opened "Discard your input?" with Keep editing and Discard: ![The confirmation before the wizard discards input](assets/guide-a-person-through-steps-in-a-drawer/ac5-confirm-discard.png)

## Shaped by

- knkCS/importhub#4246: created
