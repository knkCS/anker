// TreeSelectField laid out by a real browser (knkCS/anker#379).
//
// jsdom lays nothing out, so a popover that opens at the page's top-left
// corner passes there as well as one that opens under its field. Chromium
// (the `layout` project of `vitest.config.ts`) answers where the panel is:
// under the field, starting at its inline-start edge, as wide as the field.
import { act, StrictMode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { FormProvider, useForm } from "react-hook-form";
import { afterEach, describe, expect, it } from "vitest";
import { Box } from "../primitives/layout";
import { Provider } from "../primitives/provider";
import { TreeSelectField, type TreeSelectNode } from "./tree-select-field";

let root: Root | undefined;
let host: HTMLDivElement | undefined;

const frame = () =>
	new Promise((resolve) => requestAnimationFrame(() => resolve(null)));

const nodes: TreeSelectNode[] = [
	{
		id: "article",
		label: "article",
		children: [{ id: "article/title", label: "title" }],
	},
];

function Harness() {
	const form = useForm<{ selector: string | null }>({
		defaultValues: { selector: null },
	});
	return (
		<FormProvider {...form}>
			{/* Away from the page origin, so "anchored" and "at the top-left
			    corner" can't be confused. */}
			<Box position="absolute" top="300px" left="400px" width="420px">
				<TreeSelectField
					name="selector"
					label="Selector"
					nodes={nodes}
					getValue={(node, ancestors) =>
						[...ancestors, node].map((n) => n.label).join("/")
					}
				/>
			</Box>
		</FormProvider>
	);
}

async function mount(): Promise<HTMLElement> {
	host = document.createElement("div");
	document.body.appendChild(host);
	root = createRoot(host);
	await act(async () => {
		root?.render(
			<StrictMode>
				<Provider>
					<Harness />
				</Provider>
			</StrictMode>,
		);
	});
	await frame();
	return host;
}

afterEach(() => {
	act(() => root?.unmount());
	host?.remove();
	root = undefined;
	host = undefined;
});

async function waitForPanel(): Promise<HTMLElement> {
	for (let i = 0; i < 60; i++) {
		const el = document.querySelector<HTMLElement>(
			"[data-scope='popover'][data-part='content'][data-state='open']",
		);
		if (el && el.getBoundingClientRect().height > 0) {
			// Let the positioner settle its last computation.
			await frame();
			await frame();
			return el;
		}
		await frame();
	}
	throw new Error("the popover did not open");
}

describe("TreeSelectField layout", () => {
	it("opens its popover under the field, not at the page's corner", async () => {
		const container = await mount();
		const trigger = container.querySelector<HTMLButtonElement>(
			"[data-scope='popover'][data-part='trigger']",
		);
		if (!trigger) throw new Error("no trigger");

		await act(async () => trigger.click());
		const panel = await waitForPanel();

		// The positioner, not the content: the content animates in (a slight
		// scale and slide), the positioner sits where zag placed it.
		const positioner = panel.parentElement;
		if (!positioner) throw new Error("no positioner");
		const field = trigger.getBoundingClientRect();
		const box = positioner.getBoundingClientRect();

		// Below the field, close to its bottom edge.
		expect(box.top).toBeGreaterThanOrEqual(field.bottom - 1);
		expect(box.top - field.bottom).toBeLessThan(24);
		// Starting at the field's inline-start edge (placement bottom-start).
		expect(Math.abs(box.left - field.left)).toBeLessThan(2);

		// The positioner has the field as its reference: a non-zero width.
		const referenceWidth = Number.parseFloat(
			getComputedStyle(positioner).getPropertyValue("--reference-width"),
		);
		expect(referenceWidth).toBeGreaterThan(0);
		expect(Math.abs(referenceWidth - field.width)).toBeLessThan(2);
	});
});
