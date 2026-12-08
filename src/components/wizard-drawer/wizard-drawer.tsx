import type React from "react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Button } from "../../atoms/button";
import { type ConfirmOptions, useConfirmModal } from "../../feedback";
import { Box } from "../../primitives/layout";
import { type DrawerProps, DrawerRoot } from "../drawer";
import { StepperContainer, StepperStep, StepperSteps } from "../stepper";
import {
	WizardDrawerContext,
	type WizardDrawerContextValue,
} from "./use-wizard-drawer";

export interface WizardDrawerStep {
	/** Stable identity of the step (its React key). */
	id: string;
	/** Shown in the header's Stepper. */
	title: React.ReactNode;
	/** The step's body. Mounted when first reached, kept mounted after. */
	content: React.ReactNode;
	/**
	 * Whether the person may move on from this step: `false` disables Next.
	 * @default true
	 */
	canProceed?: boolean;
}

export interface WizardDrawerProps
	extends Omit<
		DrawerProps,
		| "children"
		| "header"
		| "footerText"
		| "onSave"
		| "saveLabel"
		| "saveButtonDisabled"
		| "loading"
		| "additionalButtons"
	> {
	/** The steps, in order. The header's Stepper shows their titles. */
	steps: WizardDrawerStep[];
	/**
	 * The actions the footer shows on the last step, in place of Next —
	 * "Dry Run" and "Start Import", say. They are the developer's: they run
	 * the wizard's work and close it by setting `open` to `false`.
	 */
	lastStepActions?: React.ReactNode;
	/**
	 * The active step's index, for a controlled wizard. Pair it with
	 * `onStepChange`. Uncontrolled when omitted.
	 */
	step?: number;
	/** The step an uncontrolled wizard starts on, each time it opens. @default 0 */
	defaultStep?: number;
	/** Called with the new index whenever the wizard asks to change step. */
	onStepChange?(index: number): void;
	/**
	 * Input the wizard cannot see for itself — a drop zone that keeps its
	 * files in state, a custom picker. The wizard already counts a change
	 * event from a field in its body and a move forward with its Next as
	 * input — not the step it opens on, nor a step the developer sets.
	 * `dirty` adds to that, it does not replace it.
	 */
	dirty?: boolean;
	/** @default "Cancel" */
	cancelLabel?: string;
	/** @default "Back" */
	backLabel?: string;
	/** @default "Next" */
	nextLabel?: string;
	/**
	 * The confirmation before input is discarded, passed to
	 * `useConfirmModal`'s `confirm`. Defaults: "Discard your input?",
	 * "Closing the wizard throws away what you have entered.", "Discard",
	 * "Keep editing".
	 */
	discardConfirm?: Partial<ConfirmOptions>;
}

/**
 * A multi-step wizard in a drawer: anker's `DrawerRoot` with a `Stepper` of
 * the steps in its header and Cancel / Back / Next in its footer. On the last
 * step the developer's `lastStepActions` take Next's place.
 *
 * Closing it — Cancel, the close button, Escape, the backdrop — after any
 * input asks for confirmation through `useConfirmModal`, so it must render
 * inside a `ConfirmModalProvider` (`@knkcs/anker/feedback`).
 *
 * Keep it mounted and drive it with `open` (the Modal mount pattern of
 * CLAUDE-ANKER.md); each opening starts again on `defaultStep` with no
 * input.
 */
export const WizardDrawer: React.FC<WizardDrawerProps> = ({
	steps,
	lastStepActions,
	step: controlledStep,
	defaultStep = 0,
	onStepChange,
	dirty,
	open,
	onClose,
	cancelLabel = "Cancel",
	backLabel = "Back",
	nextLabel = "Next",
	discardConfirm,
	size = "lg",
	...rest
}) => {
	const { confirm } = useConfirmModal();
	const [ownStep, setOwnStep] = useState(defaultStep);
	const [sawInput, setSawInput] = useState(false);
	// Whether the person moved forward this session. Counted on the move
	// itself, not read off the steps reached: a wizard opened on
	// `defaultStep={1}` has reached a later step without anyone choosing
	// anything.
	const [movedForward, setMovedForward] = useState(false);
	// Steps are mounted when first reached and stay mounted, so what was
	// typed on a step survives Back and a "Change" link — without mounting
	// (and running the effects of) steps the person has not reached yet.
	const [reached, setReached] = useState<ReadonlySet<number>>(
		() => new Set([defaultStep]),
	);
	const [wasOpen, setWasOpen] = useState(open);
	// Whether a controlled wizard's step has settled since it opened. The
	// developer may reset `step` in an effect, which runs after the render
	// that sees `open` turn true — so that render still carries the step the
	// last session ended on. Mounting it there would run that step's effects
	// and, once in `reached`, keep it mounted for the whole session. So the
	// opening render of a controlled wizard mounts no step, and the effect
	// below marks it settled: it runs in the same passive-effect flush as the
	// developer's own effects, whose state updates React batches into one
	// render, so that render sees both the reset step and `settled`, and
	// starts `reached` from it. Only the body waits: the header and footer
	// show the stale step for that one commit, with nothing mounted under it.
	const [settled, setSettled] = useState(true);
	useEffect(() => {
		if (open && !settled) setSettled(true);
	}, [open, settled]);

	// Each opening is a fresh session. Reset during the render that sees
	// `open` turn true — an effect would first render, and mount, the step
	// the last session ended on — and not on exit: zag can skip
	// `onExitComplete` (CLAUDE-ANKER.md, Modal mount pattern). A controlled
	// wizard's step is the developer's to reset.
	let current = ownStep;
	let seen = reached;
	let isSettled = settled;
	if (open !== wasOpen) {
		setWasOpen(open);
		if (open) {
			current = defaultStep;
			seen = new Set();
			setOwnStep(current);
			setSawInput(false);
			setMovedForward(false);
			if (controlledStep !== undefined) {
				isSettled = false;
				setSettled(false);
			}
		}
	}

	const active = controlledStep ?? current;
	const stepCount = steps.length;
	const isFirstStep = active <= 0;
	const isLastStep = active >= stepCount - 1;

	if (isSettled && !seen.has(active)) {
		seen = new Set(seen).add(active);
	}
	if (seen !== reached) {
		setReached(seen);
	}

	const moveTo = useCallback(
		(index: number) => {
			if (index > active) setMovedForward(true);
			if (controlledStep === undefined) setOwnStep(index);
			onStepChange?.(index);
		},
		[active, controlledStep, onStepChange],
	);

	const context = useMemo<WizardDrawerContextValue>(
		() => ({
			step: active,
			stepCount,
			goTo: (target) => {
				const index =
					typeof target === "string"
						? steps.findIndex((s) => s.id === target)
						: target;
				if (!Number.isInteger(index) || index < 0 || index > active) return;
				moveTo(index);
			},
		}),
		[active, stepCount, steps, moveTo],
	);

	// Moving past a step is input too: what the person chose there is thrown
	// away with the wizard.
	const isDirty = dirty === true || sawInput || movedForward;

	const close = useCallback(async () => {
		if (
			isDirty &&
			!(await confirm({
				title: "Discard your input?",
				message: "Closing the wizard throws away what you have entered.",
				confirmLabel: "Discard",
				cancelLabel: "Keep editing",
				...discardConfirm,
			}))
		) {
			return;
		}
		onClose();
	}, [isDirty, confirm, discardConfirm, onClose]);
	const requestClose = () => void close();

	const canProceed = steps[active]?.canProceed ?? true;

	const stepper = (
		<StepperContainer step={active} py={0} data-testid="wizard-drawer-stepper">
			<StepperSteps mb={0}>
				{steps.map((s) => (
					<StepperStep key={s.id} title={s.title} />
				))}
			</StepperSteps>
		</StepperContainer>
	);

	const footerActions = (
		<>
			{!isFirstStep && (
				<Button size="sm" variant="outline" onClick={() => moveTo(active - 1)}>
					{backLabel}
				</Button>
			)}
			{isLastStep ? (
				lastStepActions
			) : (
				<Button
					size="sm"
					variant="solid"
					onClick={() => moveTo(active + 1)}
					disabled={!canProceed}
				>
					{nextLabel}
				</Button>
			)}
		</>
	);

	return (
		<WizardDrawerContext.Provider value={context}>
			<DrawerRoot
				lazyMount
				unmountOnExit
				size={size}
				{...rest}
				open={open}
				onClose={requestClose}
				header={stepper}
				footerText={
					<Button size="sm" variant="ghost" onClick={requestClose}>
						{cancelLabel}
					</Button>
				}
				additionalButtons={footerActions}
			>
				{/* Any change event a field in the body bubbles counts as input. */}
				<Box onChange={() => setSawInput(true)}>
					{steps.map((s, index) =>
						seen.has(index) ? (
							<Box key={s.id} hidden={index !== active}>
								{s.content}
							</Box>
						) : null,
					)}
				</Box>
			</DrawerRoot>
		</WizardDrawerContext.Provider>
	);
};

WizardDrawer.displayName = "WizardDrawer";
