import type { Meta, StoryObj } from "@storybook/react";
import { useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { Button } from "../../atoms/button/button";
import { ConfirmModalProvider } from "../../feedback";
import { InputField } from "../../forms/input-field";
import { Stack } from "../../primitives/layout";
import { Text } from "../../primitives/typography";
import { DescriptionList } from "../description-list";
import { useWizardDrawer, WizardDrawer } from "./wizard-drawer";

const meta = {
	title: "Components/WizardDrawer",
	component: WizardDrawer,
	decorators: [
		(Story) => (
			<ConfirmModalProvider>
				<Story />
			</ConfirmModalProvider>
		),
	],
} satisfies Meta<typeof WizardDrawer>;

export default meta;
type Story = StoryObj<typeof meta>;

interface ImportForm {
	file: string;
	profile: string;
}

const ChangeButton = ({ step }: { step: number }) => {
	const { goTo } = useWizardDrawer();
	return (
		<Button size="xs" variant="ghost" onClick={() => goTo(step)}>
			Change
		</Button>
	);
};

const Review = ({ values }: { values: ImportForm }) => (
	<DescriptionList>
		<DescriptionList.Row label="Source File">
			{values.file} <ChangeButton step={0} />
		</DescriptionList.Row>
		<DescriptionList.Row label="Import Profile">
			{values.profile} <ChangeButton step={1} />
		</DescriptionList.Row>
	</DescriptionList>
);

const DefaultDemo = () => {
	const [open, setOpen] = useState(false);
	const [result, setResult] = useState("");
	const methods = useForm<ImportForm>({
		defaultValues: { file: "", profile: "" },
	});
	const values = methods.watch();
	const close = () => {
		setOpen(false);
		methods.reset();
	};
	const finish = (what: string) => {
		setResult(`${what}: ${values.file} with ${values.profile}`);
		close();
	};
	return (
		<Stack align="start">
			<Button onClick={() => setOpen(true)}>Start Import</Button>
			{result && <Text>{result}</Text>}
			<FormProvider {...methods}>
				<WizardDrawer
					open={open}
					onClose={close}
					title="Start Import"
					steps={[
						{
							id: "file",
							title: "Source File",
							canProceed: values.file.trim() !== "",
							content: <InputField name="file" label="Source File" />,
						},
						{
							id: "profile",
							title: "Import Profile",
							canProceed: values.profile.trim() !== "",
							content: <InputField name="profile" label="Import Profile" />,
						},
						{
							id: "review",
							title: "Review",
							content: <Review values={values} />,
						},
					]}
					lastStepActions={
						<>
							<Button
								size="sm"
								variant="outline"
								onClick={() => finish("Dry Run")}
							>
								Dry Run
							</Button>
							<Button
								size="sm"
								variant="solid"
								onClick={() => finish("Import")}
							>
								Start Import
							</Button>
						</>
					}
				/>
			</FormProvider>
		</Stack>
	);
};

/**
 * Next stays disabled until the step's field holds a value; the Review step
 * sends the person back with its "Change" buttons and ends in the
 * developer's own actions. Close after typing anything to see the
 * confirmation.
 */
export const Default: Story = {
	args: { open: false, onClose: () => {}, title: "", steps: [] },
	render: () => <DefaultDemo />,
};

const ControlledDemo = () => {
	const [open, setOpen] = useState(false);
	const [step, setStep] = useState(0);
	return (
		<Stack align="start">
			<Button
				onClick={() => {
					setStep(0);
					setOpen(true);
				}}
			>
				Open on the first step
			</Button>
			<Text>Active step: {step + 1}</Text>
			<WizardDrawer
				open={open}
				onClose={() => setOpen(false)}
				title="Controlled wizard"
				step={step}
				onStepChange={setStep}
				dirty={false}
				steps={[
					{ id: "a", title: "One", content: <Text>First step</Text> },
					{ id: "b", title: "Two", content: <Text>Second step</Text> },
					{ id: "c", title: "Three", content: <Text>Third step</Text> },
				]}
				lastStepActions={
					<Button size="sm" variant="solid" onClick={() => setOpen(false)}>
						Done
					</Button>
				}
			/>
		</Stack>
	);
};

/** The developer owns the step (`step` + `onStepChange`); `dirty={false}` closes without asking. */
export const Controlled: Story = {
	args: { open: false, onClose: () => {}, title: "", steps: [] },
	render: () => <ControlledDemo />,
};
