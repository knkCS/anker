import type React from "react";
import {
	createContext,
	useCallback,
	useContext,
	useEffect,
	useMemo,
	useState,
} from "react";
import { Button } from "../../atoms/button";
import { useConfirmModal } from "../../feedback";
import { Box } from "../../primitives/layout";
import { type DrawerProps, DrawerRoot } from "../drawer";
import { StepperContainer, StepperStep, StepperSteps } from "../stepper";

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
	 * Whether the person has entered anything a close would throw away. When
	 * omitted the wizard decides itself: it counts as dirty once a field in its
	 * body reports a change, or once the person has moved past the first step.
	 * Pass it when input happens where the wizard cannot see it (a drop zone
	 * that keeps its files in state, a custom picker).
	 */
	dirty?: boolean;
	/** @default "Cancel" */
	cancelLabel?: string;
	/** @default "Back" */
	backLabel?: string;
	/** @default "Next" */
	nextLabel?: string;
	/** Title of the confirmation before discarding input. @default "Discard your input?" */
	discardTitle?: string;
	/** @default "Closing the wizard throws away what you have entered." */
	discardMessage?: React.ReactNode;
	/** @default "Discard" */
	discardConfirmLabel?: string;
	/** @default "Keep editing" */
	discardCancelLabel?: string;
}

export interface WizardDrawerContextValue {
	/** The active step's index. */
	step: number;
	/** How many steps the wizard has. */
	stepCount: number;
	isFirstStep: boolean;
	isLastStep: boolean;
	/**
	 * Moves to the step at `index` — for a review step's "Change" links,
	 * which send the person back to an earlier step. Out-of-range indices are
	 * ignored.
	 */
	goTo(index: number): void;
	/** Moves to the next step, as Next does (ignoring `canProceed`). */
	next(): void;
	/** Moves to the previous step, as Back does. */
	back(): void;
}

const WizardDrawerContext = createContext<WizardDrawerContextValue | null>(
	null,
);

/**
 * Reads the wizard a step's content renders in: the active step and
 * `goTo` / `next` / `back`. Throws outside a `WizardDrawer`.
 */
export function useWizardDrawer(): WizardDrawerContextValue {
	const context = useContext(WizardDrawerContext);
	if (!context) {
		throw new Error("useWizardDrawer must be used within a WizardDrawer");
	}
	return context;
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
	discardTitle = "Discard your input?",
	discardMessage = "Closing the wizard throws away what you have entered.",
	discardConfirmLabel = "Discard",
	discardCancelLabel = "Keep editing",
	size = "lg",
	...rest
}) => {
	const { confirm } = useConfirmModal();
	const [ownStep, setOwnStep] = useState(defaultStep);
	const [sawInput, setSawInput] = useState(false);
	// Steps are mounted when first reached and stay mounted, so what was
	// typed on a step survives Back and a "Change" link — without mounting
	// (and running the effects of) steps the person has not reached yet.
	const [reached, setReached] = useState<ReadonlySet<number>>(
		() => new Set([defaultStep]),
	);

	const active = controlledStep ?? ownStep;
	const stepCount = steps.length;
	const isFirstStep = active <= 0;
	const isLastStep = active >= stepCount - 1;

	if (!reached.has(active)) {
		setReached(new Set(reached).add(active));
	}

	// Each opening is a fresh session. Reset on the open transition rather
	// than on exit: zag can skip `onExitComplete` (CLAUDE-ANKER.md, Modal
	// mount pattern).
	useEffect(() => {
		if (!open) return;
		setOwnStep(defaultStep);
		setSawInput(false);
		setReached(new Set([defaultStep]));
	}, [open, defaultStep]);

	const goTo = useCallback(
		(index: number) => {
			if (!Number.isInteger(index) || index < 0 || index >= stepCount) return;
			if (index > 0) setSawInput(true);
			if (controlledStep === undefined) setOwnStep(index);
			onStepChange?.(index);
		},
		[stepCount, controlledStep, onStepChange],
	);

	const context = useMemo<WizardDrawerContextValue>(
		() => ({
			step: active,
			stepCount,
			isFirstStep,
			isLastStep,
			goTo,
			next: () => goTo(active + 1),
			back: () => goTo(active - 1),
		}),
		[active, stepCount, isFirstStep, isLastStep, goTo],
	);

	const isDirty = dirty ?? sawInput;

	const requestClose = useCallback(async () => {
		if (
			isDirty &&
			!(await confirm({
				title: discardTitle,
				message: discardMessage,
				confirmLabel: discardConfirmLabel,
				cancelLabel: discardCancelLabel,
			}))
		) {
			return;
		}
		onClose();
	}, [
		isDirty,
		confirm,
		discardTitle,
		discardMessage,
		discardConfirmLabel,
		discardCancelLabel,
		onClose,
	]);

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
				<Button size="sm" variant="outline" onClick={context.back}>
					{backLabel}
				</Button>
			)}
			{isLastStep ? (
				lastStepActions
			) : (
				<Button
					size="sm"
					variant="solid"
					onClick={context.next}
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
				onClose={() => void requestClose()}
				header={stepper}
				footerText={
					<Button size="sm" variant="ghost" onClick={() => void requestClose()}>
						{cancelLabel}
					</Button>
				}
				additionalButtons={footerActions}
			>
				{/* Any change event a field in the body bubbles counts as input. */}
				<Box onChange={() => setSawInput(true)}>
					{steps.map((s, index) =>
						reached.has(index) ? (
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
