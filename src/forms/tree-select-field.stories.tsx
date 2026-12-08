import type { Meta, StoryObj } from "@storybook/react";
import { type ComponentProps, useEffect, useState } from "react";
import { FormProvider, useForm, useWatch } from "react-hook-form";
import { Badge } from "../primitives/badge";
import { Box } from "../primitives/layout";
import { Code, Text } from "../primitives/typography";
import { TreeSelectField, type TreeSelectNode } from "./tree-select-field";

// A document format as a tree: elements, their attributes and children.
const nodes: TreeSelectNode<{ required?: boolean; repeats?: boolean }>[] = [
	{
		id: "article",
		label: "article",
		children: [
			{
				id: "article/title",
				label: "title",
				data: { required: true },
				children: [{ id: "article/title/@lang", label: "@lang" }],
			},
			{
				id: "article/para",
				label: "para",
				data: { repeats: true },
				children: [
					{ id: "article/para/@gueltig-ab", label: "@gueltig-ab" },
					{ id: "article/para/@gueltig-bis", label: "@gueltig-bis" },
					{ id: "article/para/em", label: "em", data: { repeats: true } },
				],
			},
		],
	},
	{ id: "meta", label: "meta" },
];

// The stored value is the node's path; the readable label joins it with ›.
const getValue = (
	node: TreeSelectNode<unknown>,
	ancestors: TreeSelectNode<unknown>[],
) => [...ancestors, node].map((n) => n.label).join("/");
const formatValue = (value: string) =>
	/^[\w@/-]+$/.test(value) ? value.split("/").join(" › ") : null;

function Value() {
	const value = useWatch({ name: "selector" });
	return (
		<Text marginTop={3} fontSize="sm">
			Form value: <Code>{JSON.stringify(value)}</Code>
		</Text>
	);
}

const meta = {
	title: "Forms/TreeSelectField",
	component: TreeSelectField,
	parameters: {
		docs: {
			description: {
				component:
					"Picks a value from a searchable tree in a popover. The form value is the string `getValue` derives from the chosen node (its `id` by default), `null` when empty; the trigger shows `formatValue`'s readable label. With `allowFreeText`, a switch shows and edits the raw value.",
			},
		},
	},
	decorators: [
		(Story) => {
			const methods = useForm({
				defaultValues: { selector: "article/para" as string | null },
			});
			return (
				<FormProvider {...methods}>
					<Box maxWidth="md">
						<Story />
						<Value />
					</Box>
				</FormProvider>
			);
		},
	],
} satisfies Meta<typeof TreeSelectField>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
	args: {
		name: "selector",
		label: "Element",
		helperText: "The element each item is read from",
		nodes,
		getValue,
		formatValue,
	},
};

export const FreeText: Story = {
	args: {
		...Default.args,
		label: "Selector",
		allowFreeText: true,
		labels: { raw: "XPath" },
	},
};

export const OnlyAttributes: Story = {
	args: {
		...Default.args,
		label: "Attribute",
		isSelectable: (node) => node.label.startsWith("@"),
	},
};

export const WithNodeDetail: Story = {
	args: {
		...Default.args,
		renderNodeDetail: (node) => {
			const data = node.data as { required?: boolean; repeats?: boolean };
			return (
				<>
					{data?.required && <Badge size="sm">required</Badge>}
					{data?.repeats && <Badge size="sm">repeats</Badge>}
				</>
			);
		},
	},
};

export const Disabled: Story = {
	args: { ...Default.args, disabled: true },
};

// Labels only through the tree: what a consumer does whose tree comes from a
// server. The stored value opens raw while the tree loads, and shows its
// label once the tree can give one (#386).
function LoadingTree(args: ComponentProps<typeof TreeSelectField>) {
	const [loaded, setLoaded] = useState<typeof nodes>([]);
	useEffect(() => {
		const timer = setTimeout(() => setLoaded(nodes), 1500);
		return () => clearTimeout(timer);
	}, []);
	return <TreeSelectField {...args} nodes={loaded} />;
}

export const LoadedAfterMount: Story = {
	args: {
		...FreeText.args,
		formatValue: undefined,
		helperText: "The tree arrives after 1.5 s",
	},
	render: (args) => <LoadingTree {...args} />,
};
