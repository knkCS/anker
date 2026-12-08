import { ChakraProvider } from "@chakra-ui/react";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type React from "react";
import { StrictMode, useEffect, useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { ConfirmModalProvider } from "../../feedback";
import system from "../../theme";
import { useWizardDrawer, WizardDrawer, type WizardDrawerStep } from ".";

/**
 * The wizard as a consumer sees it: a drawer whose header shows a Stepper of
 * the steps, a footer of Cancel / Back / Next (or the developer's own actions
 * on the last step), and a confirmation before input is thrown away.
 *
 * Chakra's Drawer runs on zag, which moves its state machine on microtasks,
 * so the drawer's content is awaited with `findBy*`, not read synchronously.
 */

function ChangeLink({ to, label }: { to: number | string; label: string }) {
	const { goTo } = useWizardDrawer();
	// `to` is a step's index or its id.
	return (
		<button type="button" onClick={() => goTo(to)}>
			{label}
		</button>
	);
}

interface HarnessProps {
	canProceedFirst?: boolean;
	defaultStep?: number;
	dirty?: boolean;
	onClose?: () => void;
	onStepChange?: (index: number) => void;
}

function Harness({
	canProceedFirst = true,
	defaultStep,
	dirty,
	onClose = () => {},
	onStepChange,
}: HarnessProps) {
	const [open, setOpen] = useState(true);
	const steps: WizardDrawerStep[] = [
		{
			id: "file",
			title: "Source File",
			canProceed: canProceedFirst,
			content: (
				<label>
					File name
					<input />
				</label>
			),
		},
		{
			id: "profile",
			title: "Import Profile",
			content: (
				<>
					<p>Pick a profile</p>
					<ChangeLink to={2} label="Skip ahead" />
				</>
			),
		},
		{
			id: "review",
			title: "Review",
			content: (
				<>
					<ChangeLink to={0} label="Change file" />
					<ChangeLink to="profile" label="Change profile" />
				</>
			),
		},
	];
	return (
		<WizardDrawer
			open={open}
			onClose={() => {
				onClose();
				setOpen(false);
			}}
			title="Start Import"
			steps={steps}
			defaultStep={defaultStep}
			dirty={dirty}
			onStepChange={onStepChange}
			lastStepActions={
				<>
					<button type="button">Dry Run</button>
					<button type="button">Start Import</button>
				</>
			}
		/>
	);
}

function renderWizard(props: HarnessProps = {}) {
	// StrictMode outermost: it does not survive inside ChakraProvider (CLAUDE.md).
	return render(
		<StrictMode>
			<ChakraProvider value={system}>
				<ConfirmModalProvider>
					<Harness {...props} />
				</ConfirmModalProvider>
			</ChakraProvider>
		</StrictMode>,
	);
}

async function drawer() {
	return screen.findByRole("dialog", { name: "Start Import" });
}

describe("WizardDrawer", () => {
	it("shows a drawer whose header holds a Stepper of the steps", async () => {
		renderWizard();
		const dialog = await drawer();
		const header = within(dialog).getByTestId("wizard-drawer-stepper");
		expect(within(header).getByText("Source File")).toBeInTheDocument();
		expect(within(header).getByText("Import Profile")).toBeInTheDocument();
		expect(within(header).getByText("Review")).toBeInTheDocument();
		expect(
			within(header).getByText("Source File").closest("[aria-current]"),
		).toHaveAttribute("aria-current", "step");
		expect(within(dialog).getByLabelText("File name")).toBeVisible();
	});

	it("offers Cancel and Next but no Back on the first step", async () => {
		renderWizard();
		const dialog = await drawer();
		expect(
			within(dialog).getByRole("button", { name: "Cancel" }),
		).toBeInTheDocument();
		expect(within(dialog).getByRole("button", { name: "Next" })).toBeEnabled();
		expect(within(dialog).queryByRole("button", { name: "Back" })).toBeNull();
	});

	it("disables Next while the current step cannot proceed", async () => {
		renderWizard({ canProceedFirst: false });
		const dialog = await drawer();
		expect(within(dialog).getByRole("button", { name: "Next" })).toBeDisabled();
	});

	it("moves forward with Next and back with Back", async () => {
		const user = userEvent.setup();
		const onStepChange = vi.fn();
		renderWizard({ onStepChange });
		const dialog = await drawer();
		await user.click(within(dialog).getByRole("button", { name: "Next" }));
		expect(within(dialog).getByText("Pick a profile")).toBeVisible();
		expect(within(dialog).queryByLabelText("File name")).not.toBeVisible();
		expect(onStepChange).toHaveBeenLastCalledWith(1);
		await user.click(within(dialog).getByRole("button", { name: "Back" }));
		expect(within(dialog).getByLabelText("File name")).toBeVisible();
		expect(onStepChange).toHaveBeenLastCalledWith(0);
	});

	it("keeps what was typed on a step when the person comes back to it", async () => {
		const user = userEvent.setup();
		renderWizard({ dirty: false });
		const dialog = await drawer();
		await user.type(within(dialog).getByLabelText("File name"), "laws.xml");
		await user.click(within(dialog).getByRole("button", { name: "Next" }));
		await user.click(within(dialog).getByRole("button", { name: "Back" }));
		expect(within(dialog).getByLabelText("File name")).toHaveValue("laws.xml");
	});

	it("shows the developer's actions instead of Next on the last step", async () => {
		const user = userEvent.setup();
		renderWizard();
		const dialog = await drawer();
		expect(
			within(dialog).queryByRole("button", { name: "Dry Run" }),
		).toBeNull();
		await user.click(within(dialog).getByRole("button", { name: "Next" }));
		await user.click(within(dialog).getByRole("button", { name: "Next" }));
		expect(within(dialog).queryByRole("button", { name: "Next" })).toBeNull();
		expect(
			within(dialog).getByRole("button", { name: "Dry Run" }),
		).toBeInTheDocument();
		expect(
			within(dialog).getByRole("button", { name: "Start Import" }),
		).toBeInTheDocument();
		expect(
			within(dialog).getByRole("button", { name: "Back" }),
		).toBeInTheDocument();
	});

	it("lets a step send the wizard back to an earlier step", async () => {
		const user = userEvent.setup();
		renderWizard();
		const dialog = await drawer();
		await user.click(within(dialog).getByRole("button", { name: "Next" }));
		await user.click(within(dialog).getByRole("button", { name: "Next" }));
		await user.click(
			within(dialog).getByRole("button", { name: "Change file" }),
		);
		expect(within(dialog).getByLabelText("File name")).toBeVisible();
		expect(within(dialog).queryByRole("button", { name: "Back" })).toBeNull();
	});

	it("closes without asking when nothing was entered", async () => {
		const user = userEvent.setup();
		const onClose = vi.fn();
		renderWizard({ onClose });
		const dialog = await drawer();
		await user.click(within(dialog).getByRole("button", { name: "Cancel" }));
		expect(onClose).toHaveBeenCalledTimes(1);
		expect(screen.queryByRole("alertdialog")).toBeNull();
	});

	it("asks before discarding input, and keeps the wizard open when the person stays", async () => {
		const user = userEvent.setup();
		const onClose = vi.fn();
		renderWizard({ onClose });
		const dialog = await drawer();
		await user.type(within(dialog).getByLabelText("File name"), "x");
		await user.click(within(dialog).getByRole("button", { name: "Cancel" }));
		const confirm = await screen.findByRole("alertdialog");
		expect(within(confirm).getByText("Discard your input?")).toBeVisible();
		await user.click(
			within(confirm).getByRole("button", { name: "Keep editing" }),
		);
		await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
		expect(onClose).not.toHaveBeenCalled();
		expect(within(dialog).getByLabelText("File name")).toHaveValue("x");
	});

	it("closes once the person confirms discarding their input", async () => {
		const user = userEvent.setup();
		const onClose = vi.fn();
		renderWizard({ onClose });
		const dialog = await drawer();
		await user.type(within(dialog).getByLabelText("File name"), "x");
		await user.click(within(dialog).getByRole("button", { name: "Close" }));
		const confirm = await screen.findByRole("alertdialog");
		await user.click(within(confirm).getByRole("button", { name: "Discard" }));
		await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
	});

	it("counts moving past the first step as input", async () => {
		const user = userEvent.setup();
		const onClose = vi.fn();
		renderWizard({ onClose });
		const dialog = await drawer();
		await user.click(within(dialog).getByRole("button", { name: "Next" }));
		await user.click(within(dialog).getByRole("button", { name: "Cancel" }));
		expect(await screen.findByRole("alertdialog")).toBeInTheDocument();
		expect(onClose).not.toHaveBeenCalled();
	});

	it("lets the developer decide what counts as input with `dirty`", async () => {
		const user = userEvent.setup();
		const onClose = vi.fn();
		renderWizard({ onClose, dirty: true });
		const dialog = await drawer();
		await user.click(within(dialog).getByRole("button", { name: "Cancel" }));
		expect(await screen.findByRole("alertdialog")).toBeInTheDocument();
		expect(onClose).not.toHaveBeenCalled();
	});
	it("sends the wizard back to a step named by its id", async () => {
		const user = userEvent.setup();
		renderWizard();
		const dialog = await drawer();
		await user.click(within(dialog).getByRole("button", { name: "Next" }));
		await user.click(within(dialog).getByRole("button", { name: "Next" }));
		await user.click(
			within(dialog).getByRole("button", { name: "Change profile" }),
		);
		expect(within(dialog).getByText("Pick a profile")).toBeVisible();
	});

	it("does not let goTo skip ahead past steps not yet passed", async () => {
		const user = userEvent.setup();
		renderWizard();
		const dialog = await drawer();
		await user.click(within(dialog).getByRole("button", { name: "Next" }));
		await user.click(
			within(dialog).getByRole("button", { name: "Skip ahead" }),
		);
		expect(within(dialog).getByText("Pick a profile")).toBeVisible();
		expect(within(dialog).getByRole("button", { name: "Next" })).toBeVisible();
	});

	it("still notices typed input when the developer passes `dirty={false}`", async () => {
		const user = userEvent.setup();
		const onClose = vi.fn();
		renderWizard({ onClose, dirty: false });
		const dialog = await drawer();
		await user.type(within(dialog).getByLabelText("File name"), "x");
		await user.click(within(dialog).getByRole("button", { name: "Cancel" }));
		expect(await screen.findByRole("alertdialog")).toBeInTheDocument();
		expect(onClose).not.toHaveBeenCalled();
	});

	it("starts afresh on the first step, without input, each time it opens", async () => {
		const user = userEvent.setup();
		const { rerender } = render(
			<StrictMode>
				<ChakraProvider value={system}>
					<ConfirmModalProvider>
						<Reopenable />
					</ConfirmModalProvider>
				</ChakraProvider>
			</StrictMode>,
		);
		void rerender;
		let dialog = await drawer();
		await user.click(within(dialog).getByRole("button", { name: "Next" }));
		await user.click(within(dialog).getByRole("button", { name: "Next" }));
		// The developer closes it, as a last-step action does.
		await user.click(screen.getByRole("button", { name: "Done" }));
		await waitFor(() =>
			expect(screen.queryByRole("dialog", { name: "Start Import" })).toBeNull(),
		);
		await user.click(screen.getByRole("button", { name: "Open" }));
		dialog = await drawer();
		expect(within(dialog).getByLabelText("File name")).toBeVisible();
		expect(within(dialog).queryByText("Pick a profile")).toBeNull();
		await user.click(within(dialog).getByRole("button", { name: "Cancel" }));
		await waitFor(() =>
			expect(screen.queryByRole("dialog", { name: "Start Import" })).toBeNull(),
		);
		expect(screen.queryByRole("alertdialog")).toBeNull();
	});

	it("closes without asking when it opened on a later step and nothing was entered", async () => {
		const user = userEvent.setup();
		const onClose = vi.fn();
		renderWizard({ onClose, defaultStep: 1 });
		const dialog = await drawer();
		expect(within(dialog).getByText("Pick a profile")).toBeVisible();
		await user.click(within(dialog).getByRole("button", { name: "Cancel" }));
		expect(onClose).toHaveBeenCalledTimes(1);
		expect(screen.queryByRole("alertdialog")).toBeNull();
	});

	it("does not count going back from the step it opened on as input", async () => {
		const user = userEvent.setup();
		const onClose = vi.fn();
		renderWizard({ onClose, defaultStep: 1 });
		const dialog = await drawer();
		await user.click(within(dialog).getByRole("button", { name: "Back" }));
		await user.click(within(dialog).getByRole("button", { name: "Cancel" }));
		expect(onClose).toHaveBeenCalledTimes(1);
		expect(screen.queryByRole("alertdialog")).toBeNull();
	});

	it("counts moving past the step it opened on as input", async () => {
		const user = userEvent.setup();
		const onClose = vi.fn();
		renderWizard({ onClose, defaultStep: 1 });
		const dialog = await drawer();
		await user.click(within(dialog).getByRole("button", { name: "Next" }));
		await user.click(within(dialog).getByRole("button", { name: "Cancel" }));
		expect(await screen.findByRole("alertdialog")).toBeInTheDocument();
		expect(onClose).not.toHaveBeenCalled();
	});

	it("does not count a controlled step left over from the last session as input", async () => {
		const user = userEvent.setup();
		renderControlled();
		let dialog = await drawer();
		await user.click(within(dialog).getByRole("button", { name: "Next" }));
		await user.click(within(dialog).getByRole("button", { name: "Next" }));
		await user.click(screen.getByRole("button", { name: "Done" }));
		await waitFor(() =>
			expect(screen.queryByRole("dialog", { name: "Start Import" })).toBeNull(),
		);
		// The developer resets the step in an effect, a render after `open`.
		await user.click(screen.getByRole("button", { name: "Open" }));
		dialog = await drawer();
		await waitFor(() =>
			expect(within(dialog).getByLabelText("File name")).toBeVisible(),
		);
		await user.click(within(dialog).getByRole("button", { name: "Cancel" }));
		await waitFor(() =>
			expect(screen.queryByRole("dialog", { name: "Start Import" })).toBeNull(),
		);
		expect(screen.queryByRole("alertdialog")).toBeNull();
	});

	it("does not mount the last session's step when a controlled step is reset in an effect", async () => {
		const user = userEvent.setup();
		const reviewMounted = vi.fn();
		renderControlled(reviewMounted);
		let dialog = await drawer();
		await user.click(within(dialog).getByRole("button", { name: "Next" }));
		await user.click(within(dialog).getByRole("button", { name: "Next" }));
		expect(await within(dialog).findByText("Review it")).toBeVisible();
		await user.click(screen.getByRole("button", { name: "Done" }));
		await waitFor(() =>
			expect(screen.queryByRole("dialog", { name: "Start Import" })).toBeNull(),
		);
		reviewMounted.mockClear();
		// The developer resets the step in an effect, a render after `open`:
		// the wizard first sees the Review step the last session ended on.
		await user.click(screen.getByRole("button", { name: "Open" }));
		dialog = await drawer();
		await waitFor(() =>
			expect(within(dialog).getByLabelText("File name")).toBeVisible(),
		);
		expect(within(dialog).queryByText("Review it")).toBeNull();
		expect(within(dialog).queryByText("Pick a profile")).toBeNull();
		expect(reviewMounted).not.toHaveBeenCalled();
	});

	it("still counts a controlled move past the starting step as input", async () => {
		const user = userEvent.setup();
		renderControlled();
		const dialog = await drawer();
		await user.click(within(dialog).getByRole("button", { name: "Next" }));
		await user.click(within(dialog).getByRole("button", { name: "Cancel" }));
		expect(await screen.findByRole("alertdialog")).toBeInTheDocument();
	});
});

// The steps of the wizards a test closes and opens again.
const reopenableSteps: WizardDrawerStep[] = [
	{
		id: "file",
		title: "Source File",
		content: (
			<label>
				File name
				<input />
			</label>
		),
	},
	{ id: "profile", title: "Import Profile", content: <p>Pick a profile</p> },
	{ id: "review", title: "Review", content: <p>Review it</p> },
];

function renderControlled(onReviewMount?: () => void) {
	// StrictMode outermost: it does not survive inside ChakraProvider (CLAUDE.md).
	return render(
		<StrictMode>
			<ChakraProvider value={system}>
				<ConfirmModalProvider>
					<ControlledReopenable onReviewMount={onReviewMount} />
				</ConfirmModalProvider>
			</ChakraProvider>
		</StrictMode>,
	);
}

// A step whose effect reports that it mounted.
function MountReporter({
	onMount,
	children,
}: {
	onMount?: () => void;
	children: React.ReactNode;
}) {
	useEffect(() => {
		onMount?.();
	}, [onMount]);
	return <>{children}</>;
}

function ControlledReopenable({
	onReviewMount,
}: {
	onReviewMount?: () => void;
}) {
	const [open, setOpen] = useState(true);
	const [step, setStep] = useState(0);
	// Reset in an effect, not in the render that opens: the wizard first sees
	// the step the last session ended on.
	useEffect(() => {
		if (open) setStep(0);
	}, [open]);
	return (
		<>
			<button type="button" onClick={() => setOpen(true)}>
				Open
			</button>
			<WizardDrawer
				open={open}
				onClose={() => setOpen(false)}
				title="Start Import"
				step={step}
				onStepChange={setStep}
				steps={reopenableSteps.map((s) =>
					s.id === "review"
						? {
								...s,
								content: (
									<MountReporter onMount={onReviewMount}>
										{s.content}
									</MountReporter>
								),
							}
						: s,
				)}
				lastStepActions={
					<button type="button" onClick={() => setOpen(false)}>
						Done
					</button>
				}
			/>
		</>
	);
}

function Reopenable() {
	const [open, setOpen] = useState(true);
	return (
		<>
			<button type="button" onClick={() => setOpen(true)}>
				Open
			</button>
			<WizardDrawer
				open={open}
				onClose={() => setOpen(false)}
				title="Start Import"
				steps={reopenableSteps}
				lastStepActions={
					<button type="button" onClick={() => setOpen(false)}>
						Done
					</button>
				}
			/>
		</>
	);
}
