import type { Meta, StoryObj } from "@storybook/react";
import { useState } from "react";
import { Button } from "../atoms/button/button";
import { Text } from "../primitives/typography";
import { DrawerRoot } from "./drawer";

const meta = {
	title: "Components/Drawer",
	component: DrawerRoot,
} satisfies Meta<typeof DrawerRoot>;

export default meta;
type Story = StoryObj<typeof meta>;

const DefaultDemo = () => {
	const [open, setOpen] = useState(false);
	return (
		<>
			<Button onClick={() => setOpen(true)}>Open Drawer</Button>
			<DrawerRoot
				open={open}
				onClose={() => setOpen(false)}
				title="Drawer Title"
				onSave={() => setOpen(false)}
			>
				<Text>Drawer body content goes here.</Text>
			</DrawerRoot>
		</>
	);
};

export const Default: Story = {
	render: () => <DefaultDemo />,
};

const WithFooterTextDemo = () => {
	const [open, setOpen] = useState(false);
	return (
		<>
			<Button onClick={() => setOpen(true)}>Open Drawer</Button>
			<DrawerRoot
				open={open}
				onClose={() => setOpen(false)}
				title="Edit Item"
				footerText="Last saved 5 minutes ago"
				onSave={() => setOpen(false)}
				saveLabel="Update"
			>
				<Text>Form content goes here.</Text>
			</DrawerRoot>
		</>
	);
};

export const WithFooterText: Story = {
	render: () => <WithFooterTextDemo />,
};

const WithHeaderDemo = () => {
	const [open, setOpen] = useState(false);
	return (
		<>
			<Button onClick={() => setOpen(true)}>Open Drawer</Button>
			<DrawerRoot
				open={open}
				onClose={() => setOpen(false)}
				title="Edit Item"
				// Stacked under the title, full width; the title alone stays the
				// dialog's accessible name. WizardDrawer puts its Stepper here.
				header={<Text color="muted">Draft — not yet released</Text>}
				onSave={() => setOpen(false)}
			>
				<Text>Form content goes here.</Text>
			</DrawerRoot>
		</>
	);
};

export const WithHeader: Story = {
	render: () => <WithHeaderDemo />,
};
