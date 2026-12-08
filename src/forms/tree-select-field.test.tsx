import { ChakraProvider } from "@chakra-ui/react";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type React from "react";
import { useEffect } from "react";
import {
	FormProvider,
	type UseFormReturn,
	useForm,
	useFormContext,
	useWatch,
} from "react-hook-form";
import { beforeAll, describe, expect, it } from "vitest";
import { createAnkerTheme } from "../theme/create-theme";
import * as forms from "./index";
import {
	filterTree,
	TreeSelectField,
	type TreeSelectFieldProps,
	type TreeSelectNode,
} from "./tree-select-field";

const system = createAnkerTheme();

beforeAll(() => {
	// jsdom has no PointerEvent, and zag's press tracking builds one when the
	// switch's input loses focus. A MouseEvent carries everything it reads.
	if (typeof window.PointerEvent === "undefined") {
		(window as { PointerEvent?: unknown }).PointerEvent = class extends (
			MouseEvent
		) {};
	}
});

type Values = { selector: string | null };

// A small document tree: elements with their attributes and children. The
// field knows none of this; the stored value is whatever `getValue` derives.
const nodes: TreeSelectNode[] = [
	{
		id: "article",
		label: "article",
		children: [
			{
				id: "article/title",
				label: "title",
				children: [{ id: "article/title/@lang", label: "@lang" }],
			},
			{
				id: "article/para",
				label: "para",
				children: [{ id: "article/para/@gueltig-ab", label: "@gueltig-ab" }],
			},
		],
	},
	{ id: "meta", label: "meta" },
];

// The developer's value: the node's path from the root, slash-joined.
const toValue: TreeSelectFieldProps<Values>["getValue"] = (node, ancestors) =>
	[...ancestors, node].map((n) => n.label).join("/");
// The developer's readable label for a stored value.
const formatValue = (value: string) => value.split("/").join(" › ");

let form: UseFormReturn<Values>;

function Harness({
	children,
	defaultValues = { selector: null },
}: {
	children: React.ReactNode;
	defaultValues?: Values;
}) {
	form = useForm<Values>({ defaultValues });
	return (
		<ChakraProvider value={system}>
			<FormProvider {...form}>
				<form onSubmit={form.handleSubmit(() => {})}>
					{children}
					<button type="submit">Submit</button>
				</form>
			</FormProvider>
		</ChakraProvider>
	);
}

function Field(
	props: Partial<TreeSelectFieldProps<Values>> = {},
): React.ReactElement {
	return (
		<TreeSelectField<Values>
			name="selector"
			label="Selector"
			nodes={nodes}
			getValue={toValue}
			formatValue={formatValue}
			{...props}
		/>
	);
}

describe("filterTree", () => {
	it("keeps the matches and the path to them, case-insensitively", () => {
		const { nodes: kept, branchIds } = filterTree(nodes, "GUELTIG");
		expect(kept).toEqual([
			{
				id: "article",
				label: "article",
				children: [
					{
						id: "article/para",
						label: "para",
						children: [
							{ id: "article/para/@gueltig-ab", label: "@gueltig-ab" },
						],
					},
				],
			},
		]);
		expect(branchIds).toEqual(["article", "article/para"]);
	});

	it("returns the tree unchanged for an empty query", () => {
		expect(filterTree(nodes, "  ").nodes).toBe(nodes);
	});
});

describe("TreeSelectField", () => {
	it("is exported from the forms entry", () => {
		expect(forms.TreeSelectField).toBe(TreeSelectField);
	});

	it("shows the developer's label for the stored value", () => {
		render(
			<Harness defaultValues={{ selector: "article/para" }}>
				<Field />
			</Harness>,
		);
		const trigger = screen.getByRole("button", { name: "Selector" });
		expect(trigger).toHaveTextContent("article › para");
		expect(trigger).toHaveAccessibleDescription(/article › para/);
	});

	it("falls back to the node's label without formatValue, and to the raw value", () => {
		const { unmount } = render(
			<Harness defaultValues={{ selector: "article/title" }}>
				<Field formatValue={undefined} />
			</Harness>,
		);
		expect(screen.getByRole("button", { name: "Selector" })).toHaveTextContent(
			"title",
		);
		unmount();
		render(
			<Harness defaultValues={{ selector: "//para[1]" }}>
				<Field formatValue={undefined} />
			</Harness>,
		);
		expect(screen.getByRole("button", { name: "Selector" })).toHaveTextContent(
			"//para[1]",
		);
	});

	it("opens the tree in a popover, with branches that expand and collapse", async () => {
		const user = userEvent.setup();
		render(
			<Harness>
				<Field />
			</Harness>,
		);
		await user.click(screen.getByRole("button", { name: "Selector" }));
		const tree = await screen.findByRole("tree");
		expect(within(tree).getByText("article")).toBeVisible();
		expect(within(tree).getByText("meta")).toBeVisible();
		const article = within(tree).getByRole("treeitem", { name: /article/ });
		expect(article).toHaveAttribute("aria-expanded", "false");

		await user.click(within(article).getByRole("button", { name: "Expand" }));
		expect(article).toHaveAttribute("aria-expanded", "true");
		expect(within(tree).getByText("para")).toBeVisible();

		await user.click(within(article).getByRole("button", { name: "Collapse" }));
		expect(article).toHaveAttribute("aria-expanded", "false");
		// Expanding is not choosing.
		expect(form.getValues("selector")).toBeNull();
	});

	it("searches by label and opens the branches leading to the matches", async () => {
		const user = userEvent.setup();
		render(
			<Harness>
				<Field />
			</Harness>,
		);
		await user.click(screen.getByRole("button", { name: "Selector" }));
		await user.type(
			await screen.findByRole("searchbox", { name: "Search" }),
			"gueltig",
		);
		const tree = screen.getByRole("tree");
		expect(await within(tree).findByText("@gueltig-ab")).toBeVisible();
		expect(within(tree).queryByText("title")).not.toBeInTheDocument();
		expect(within(tree).queryByText("meta")).not.toBeInTheDocument();

		await user.clear(screen.getByRole("searchbox", { name: "Search" }));
		await user.type(screen.getByRole("searchbox", { name: "Search" }), "zzz");
		expect(screen.getByRole("status")).toHaveTextContent("Nothing matches");
	});

	it("stores the developer's value for the chosen node and shows its label", async () => {
		const user = userEvent.setup();
		render(
			<Harness>
				<Field />
			</Harness>,
		);
		const trigger = screen.getByRole("button", { name: "Selector" });
		await user.click(trigger);
		await user.type(await screen.findByRole("searchbox"), "gueltig");
		await user.click(await screen.findByText("@gueltig-ab"));

		expect(form.getValues("selector")).toBe("article/para/@gueltig-ab");
		await waitFor(() =>
			expect(screen.queryByRole("tree")).not.toBeInTheDocument(),
		);
		expect(trigger).toHaveTextContent("article › para › @gueltig-ab");
		await waitFor(() =>
			expect(trigger.closest("[data-dirty]")).toHaveAttribute(
				"data-dirty",
				"true",
			),
		);
	});

	it("chooses a branch too, unless the developer says it cannot be chosen", async () => {
		const user = userEvent.setup();
		render(
			<Harness>
				<Field isSelectable={(node) => !node.label.startsWith("@")} />
			</Harness>,
		);
		await user.click(screen.getByRole("button", { name: "Selector" }));
		await user.type(await screen.findByRole("searchbox"), "gueltig");
		await user.click(await screen.findByText("@gueltig-ab"));
		expect(form.getValues("selector")).toBeNull();
		expect(screen.getByRole("tree")).toBeInTheDocument();

		await user.click(await screen.findByText("para"));
		expect(form.getValues("selector")).toBe("article/para");
	});

	it("marks the node of the stored value as selected and opens its ancestors", async () => {
		const user = userEvent.setup();
		render(
			<Harness defaultValues={{ selector: "article/para/@gueltig-ab" }}>
				<Field />
			</Harness>,
		);
		await user.click(screen.getByRole("button", { name: "Selector" }));
		const chosen = await screen.findByRole("treeitem", { name: "@gueltig-ab" });
		expect(chosen).toBeVisible();
		expect(chosen).toHaveAttribute("aria-selected", "true");
	});

	it("clears the value", async () => {
		const user = userEvent.setup();
		render(
			<Harness defaultValues={{ selector: "meta" }}>
				<Field />
			</Harness>,
		);
		await user.click(screen.getByRole("button", { name: "Clear" }));
		expect(form.getValues("selector")).toBeNull();
		expect(form.getFieldState("selector").isTouched).toBe(true);
		// The clear button leaves with the value; focus stays on the field.
		// (Dirty now, so the label carries the dirty dot's name too.)
		expect(screen.getByRole("button", { name: /^Selector/ })).toHaveFocus();
	});

	it("offers no free text unless the developer allows it", () => {
		render(
			<Harness>
				<Field />
			</Harness>,
		);
		expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
		expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
	});

	it("shows and edits the raw value behind a switch when free text is allowed", async () => {
		const user = userEvent.setup();
		render(
			<Harness defaultValues={{ selector: "article/para" }}>
				<Field allowFreeText labels={{ raw: "XPath" }} />
			</Harness>,
		);
		const toggle = screen.getByRole("checkbox", { name: "XPath" });
		expect(toggle).not.toBeChecked();
		// By keyboard: Tab reaches the switch after the trigger and the clear
		// button, Space flips it.
		await user.tab();
		await user.tab();
		await user.tab();
		expect(toggle).toHaveFocus();
		await user.keyboard(" ");
		expect(toggle).toBeChecked();

		const input = screen.getByRole("textbox", { name: "Selector" });
		expect(input).toHaveValue("article/para");
		await user.clear(input);
		await user.type(input, "//para[[@n > 2]");
		expect(form.getValues("selector")).toBe("//para[@n > 2]");

		await user.clear(input);
		expect(form.getValues("selector")).toBeNull();
	});

	it("starts on the raw value when the developer cannot label it", () => {
		render(
			<Harness defaultValues={{ selector: "//para[1]" }}>
				<Field
					allowFreeText
					formatValue={(value) =>
						value.startsWith("/") ? null : formatValue(value)
					}
				/>
			</Harness>,
		);
		expect(screen.getByRole("checkbox", { name: "Raw value" })).toBeChecked();
		expect(screen.getByRole("textbox", { name: "Selector" })).toHaveValue(
			"//para[1]",
		);
	});

	describe("when the form sets the value from outside", () => {
		// Labels only what the tree can show: an XPath expression has no label.
		const labelPaths = (value: string) =>
			value.startsWith("/") ? null : formatValue(value);

		it("switches to the raw value when nothing can label it", () => {
			render(
				<Harness defaultValues={{ selector: "article/para" }}>
					<Field allowFreeText formatValue={labelPaths} />
				</Harness>,
			);
			expect(
				screen.getByRole("checkbox", { name: "Raw value" }),
			).not.toBeChecked();

			act(() => form.reset({ selector: "//para[1]" }));
			expect(screen.getByRole("checkbox", { name: "Raw value" })).toBeChecked();
			expect(screen.getByRole("textbox", { name: "Selector" })).toHaveValue(
				"//para[1]",
			);

			act(() => form.setValue("selector", "//title"));
			expect(screen.getByRole("textbox", { name: "Selector" })).toHaveValue(
				"//title",
			);
		});

		it("shows the node's label when it is set to a labelled value", () => {
			render(
				<Harness defaultValues={{ selector: "//para[1]" }}>
					<Field allowFreeText formatValue={labelPaths} />
				</Harness>,
			);
			expect(screen.getByRole("checkbox", { name: "Raw value" })).toBeChecked();

			act(() => form.reset({ selector: "article/title" }));
			expect(
				screen.getByRole("checkbox", { name: "Raw value" }),
			).not.toBeChecked();
			expect(
				screen.getByRole("button", { name: "Selector" }),
			).toHaveTextContent("article › title");
		});

		it("keeps the raw input while the person types a labelled value into it", async () => {
			const user = userEvent.setup();
			render(
				<Harness defaultValues={{ selector: "//para[1]" }}>
					<Field allowFreeText formatValue={labelPaths} />
				</Harness>,
			);
			const input = screen.getByRole("textbox", { name: "Selector" });
			await user.clear(input);
			await user.type(input, "meta");
			expect(form.getValues("selector")).toBe("meta");
			expect(screen.getByRole("textbox", { name: /^Selector/ })).toHaveFocus();
			expect(screen.getByRole("checkbox", { name: "Raw value" })).toBeChecked();
		});

		it("keeps the raw input while the form rewrites the person's input", async () => {
			// A form that stores an emptied field as "" rather than null, as
			// importhub's selector picker does: the null the field writes comes
			// back as "", a value from outside, while the person is still typing.
			function EmptyAsBlank() {
				const { control, setValue } = useFormContext<Values>();
				const value = useWatch({ control, name: "selector" });
				useEffect(() => {
					if (value === null) setValue("selector", "" as unknown as null);
				}, [value, setValue]);
				return null;
			}
			const user = userEvent.setup();
			render(
				<Harness defaultValues={{ selector: "//para[1]" }}>
					<Field allowFreeText formatValue={labelPaths} />
					<EmptyAsBlank />
				</Harness>,
			);
			const input = screen.getByRole("textbox", { name: "Selector" });
			await user.clear(input);
			await user.type(input, "article/title");

			expect(form.getValues("selector")).toBe("article/title");
			// The same input, still in the page and still focused: the field
			// never swapped it for the trigger and back.
			expect(input).toBeInTheDocument();
			expect(input).toHaveFocus();
			expect(screen.getByRole("checkbox", { name: "Raw value" })).toBeChecked();
		});
	});

	describe("when the tree arrives after mount", () => {
		// An async-loaded tree: empty first, then loaded. Without formatValue
		// only the tree can label a value, so the label arrives with it (#386).
		function renderLoading(selector: string) {
			const ui = (props: Partial<TreeSelectFieldProps<Values>>) => (
				<Harness defaultValues={{ selector }}>
					<Field allowFreeText formatValue={undefined} {...props} />
				</Harness>
			);
			const view = render(ui({ nodes: [] }));
			return {
				load: () => view.rerender(ui({})),
				unload: () => view.rerender(ui({ nodes: [] })),
			};
		}

		it("shows a value the loaded tree can label with its label", () => {
			const { load } = renderLoading("article/para");
			// Nothing can label it yet: it opens raw.
			expect(screen.getByRole("checkbox", { name: "Raw value" })).toBeChecked();

			load();
			expect(
				screen.getByRole("checkbox", { name: "Raw value" }),
			).not.toBeChecked();
			expect(
				screen.getByRole("button", { name: "Selector" }),
			).toHaveTextContent("para");
			expect(form.getValues("selector")).toBe("article/para");
		});

		it("keeps the label's mode while a refetch empties the tree", () => {
			const { load, unload } = renderLoading("article/para");
			load();
			unload();
			// No label for a moment: the trigger shows the raw value rather
			// than swapping itself for the input.
			expect(
				screen.getByRole("checkbox", { name: "Raw value" }),
			).not.toBeChecked();
			expect(
				screen.getByRole("button", { name: "Selector" }),
			).toHaveTextContent("article/para");
			load();
			expect(
				screen.getByRole("button", { name: "Selector" }),
			).toHaveTextContent("para");
		});

		it("shows the label of a formatValue that arrives after mount", () => {
			const view = render(
				<Harness defaultValues={{ selector: "meta/x" }}>
					<Field allowFreeText formatValue={() => null} />
				</Harness>,
			);
			expect(screen.getByRole("checkbox", { name: "Raw value" })).toBeChecked();
			view.rerender(
				<Harness defaultValues={{ selector: "meta/x" }}>
					<Field allowFreeText formatValue={formatValue} />
				</Harness>,
			);
			expect(
				screen.getByRole("button", { name: "Selector" }),
			).toHaveTextContent("meta › x");
			expect(form.getValues("selector")).toBe("meta/x");
		});

		it("keeps a value the loaded tree cannot label raw", () => {
			const { load } = renderLoading("//para[1]");
			load();
			expect(screen.getByRole("checkbox", { name: "Raw value" })).toBeChecked();
			expect(screen.getByRole("textbox", { name: "Selector" })).toHaveValue(
				"//para[1]",
			);
			expect(form.getValues("selector")).toBe("//para[1]");
		});

		it("keeps the raw input the person switched to", async () => {
			const user = userEvent.setup();
			const { load } = renderLoading("article/para");
			// The person turns raw off and on again: the choice is now theirs.
			act(() => screen.getByRole("checkbox", { name: "Raw value" }).focus());
			await user.keyboard(" ");
			expect(
				screen.getByRole("checkbox", { name: "Raw value" }),
			).not.toBeChecked();
			act(() => screen.getByRole("checkbox", { name: "Raw value" }).focus());
			await user.keyboard(" ");
			expect(screen.getByRole("checkbox", { name: "Raw value" })).toBeChecked();
			load();
			expect(screen.getByRole("checkbox", { name: "Raw value" })).toBeChecked();
		});
	});

	it("is operable by keyboard alone", async () => {
		const user = userEvent.setup();
		render(
			<Harness>
				<Field />
			</Harness>,
		);
		const trigger = screen.getByRole("button", { name: "Selector" });
		await user.tab();
		expect(trigger).toHaveFocus();
		await user.keyboard("{Enter}");
		const search = await screen.findByRole("searchbox");
		await waitFor(() => expect(search).toHaveFocus());

		// Down from the search box moves into the tree.
		await user.keyboard("{ArrowDown}");
		const article = screen.getByRole("treeitem", { name: /article/ });
		await waitFor(() =>
			expect(document.activeElement?.closest("[role=treeitem]")).toBe(article),
		);
		// Up from the first node goes back to the search box, and Down returns.
		await user.keyboard("{ArrowUp}");
		expect(search).toHaveFocus();
		await user.keyboard("{ArrowDown}");
		await waitFor(() =>
			expect(document.activeElement?.closest("[role=treeitem]")).toBe(article),
		);
		// Right opens a branch, Down walks into it, Enter chooses.
		await user.keyboard("{ArrowRight}");
		expect(article).toHaveAttribute("aria-expanded", "true");
		await user.keyboard("{ArrowDown}{ArrowDown}");
		await user.keyboard("{Enter}");

		expect(form.getValues("selector")).toBe("article/para");
		await waitFor(() => expect(trigger).toHaveFocus());

		// Escape closes without choosing.
		await user.keyboard("{Enter}");
		await screen.findByRole("tree");
		await user.keyboard("{Escape}");
		await waitFor(() =>
			expect(screen.queryByRole("tree")).not.toBeInTheDocument(),
		);
		await waitFor(() => expect(trigger).toHaveFocus());
		expect(form.getValues("selector")).toBe("article/para");
	});

	it("does not open when disabled or read-only", async () => {
		const user = userEvent.setup();
		render(
			<Harness>
				<Field readOnly />
			</Harness>,
		);
		await user.click(screen.getByRole("button", { name: "Selector" }));
		expect(screen.queryByRole("tree")).not.toBeInTheDocument();
	});
});
