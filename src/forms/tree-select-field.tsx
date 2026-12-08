import {
	chakra,
	createTreeCollection,
	mergeRefs,
	useRecipe,
} from "@chakra-ui/react";
import { ChevronDown, ChevronRight, X } from "lucide-react";
import type React from "react";
import { useId, useMemo, useRef, useState } from "react";
import type { FieldValues } from "react-hook-form";
import { Button, IconButton } from "../atoms/button";
import TextInput from "../atoms/text-input/text-input";
import {
	TreeViewBranchControl,
	TreeViewBranchIndicator,
	TreeViewBranchText,
	TreeViewBranchTrigger,
	TreeViewItem,
	TreeViewItemText,
	TreeViewNode,
	TreeViewRoot,
	TreeViewTree,
} from "../components/tree-view";
import { Box, HStack } from "../primitives/layout";
import {
	Popover,
	PopoverBody,
	PopoverContent,
	PopoverTrigger,
} from "../primitives/popover";
import { Switch } from "../primitives/switch";
import { Text } from "../primitives/typography";
import { FormField, type FormFieldProps } from "./form-field";

/**
 * One node of the tree a `TreeSelectField` offers. `id` must be unique across
 * the whole tree — it keys expansion, focus and search, never the form value.
 * `data` carries whatever the developer needs to derive the value or render
 * the node; the field never reads it.
 */
export interface TreeSelectNode<D = unknown> {
	id: string;
	label: string;
	children?: TreeSelectNode<D>[];
	/** Shown but neither focusable nor choosable. */
	disabled?: boolean;
	data?: D;
}

export interface TreeSelectFieldLabels {
	/** The trigger's text while the field is empty. */
	placeholder: string;
	/** The search box's accessible name and placeholder. */
	search: string;
	/** The tree's accessible name. */
	tree: string;
	/** Shown when the search matches no node. */
	noResults: string;
	/** The clear button's accessible name. */
	clear: string;
	/** The switch that shows and edits the raw value (with `allowFreeText`). */
	raw: string;
	/** The accessible names of a branch's expand / collapse button. */
	expand: string;
	collapse: string;
}

export const DEFAULT_TREE_SELECT_LABELS: TreeSelectFieldLabels = {
	placeholder: "Choose…",
	search: "Search",
	tree: "Options",
	noResults: "Nothing matches",
	clear: "Clear",
	raw: "Raw value",
	expand: "Expand",
	collapse: "Collapse",
};

export interface TreeSelectFieldProps<T extends FieldValues, D = unknown>
	extends Omit<FormFieldProps<T>, "children"> {
	/** The tree's top-level nodes. */
	nodes: TreeSelectNode<D>[];
	/**
	 * The form value for a chosen node. `ancestors` runs from the top level
	 * down to the node's parent, so a value can be a path.
	 * @default the node's `id`
	 */
	getValue?: (
		node: TreeSelectNode<D>,
		ancestors: TreeSelectNode<D>[],
	) => string;
	/**
	 * The readable label for a stored value. Return `null`/`undefined` when
	 * the value has none; the field then falls back to the label of the node
	 * whose value it is, and last to the raw value. With `allowFreeText`, a
	 * value nothing can label opens on the raw value, also when the form sets
	 * it later (a reset, `setValue`); a value that gains a label later (a tree
	 * loaded after mount) switches to the label, unless the person chose the
	 * raw value.
	 */
	formatValue?: (value: string) => string | null | undefined;
	/**
	 * Whether a node can be chosen. A node that cannot still expands.
	 * @default every node, branches included
	 */
	isSelectable?: (
		node: TreeSelectNode<D>,
		ancestors: TreeSelectNode<D>[],
	) => boolean;
	/** Extra content after a node's label in the tree (badges, hints). */
	renderNodeDetail?: (
		node: TreeSelectNode<D>,
		ancestors: TreeSelectNode<D>[],
	) => React.ReactNode;
	/**
	 * Accept any text, not only a node's value: a switch at the field shows
	 * the raw value in a text input that edits it.
	 * @default false
	 */
	allowFreeText?: boolean;
	/** Offer a button that empties the field. @default true */
	isClearable?: boolean;
	/** User-facing strings; each defaults to English. */
	labels?: Partial<TreeSelectFieldLabels>;
}

interface IndexedNode<D> {
	node: TreeSelectNode<D>;
	ancestors: TreeSelectNode<D>[];
}

function walk<D>(
	nodes: TreeSelectNode<D>[],
	visit: (entry: IndexedNode<D>) => void,
	ancestors: TreeSelectNode<D>[] = [],
) {
	for (const node of nodes) {
		visit({ node, ancestors });
		if (node.children?.length) {
			walk(node.children, visit, [...ancestors, node]);
		}
	}
}

/**
 * The part of `nodes` a search for `query` shows: every node whose label
 * contains the query (case-insensitively), and the branches leading to it.
 * `branchIds` lists the kept nodes that still have children, so the caller
 * can open them all. An empty query returns `nodes` itself.
 */
export function filterTree<D>(
	nodes: TreeSelectNode<D>[],
	query: string,
): { nodes: TreeSelectNode<D>[]; branchIds: string[] } {
	const needle = query.trim().toLocaleLowerCase();
	if (!needle) return { nodes, branchIds: [] };
	const branchIds: string[] = [];
	const keep = (list: TreeSelectNode<D>[]): TreeSelectNode<D>[] =>
		list.flatMap((node) => {
			const children = node.children ? keep(node.children) : [];
			const matches = node.label.toLocaleLowerCase().includes(needle);
			if (!matches && children.length === 0) return [];
			if (children.length === 0) {
				const { children: _dropped, ...leaf } = node;
				return [leaf];
			}
			branchIds.push(node.id);
			return [{ ...node, children }];
		});
	const kept = keep(nodes);
	// Pre-order, top-down: the order the tree shows them.
	const order = new Map<string, number>();
	let i = 0;
	walk(kept, ({ node }) => order.set(node.id, i++));
	branchIds.sort((a, b) => (order.get(a) ?? 0) - (order.get(b) ?? 0));
	return { nodes: kept, branchIds };
}

/**
 * Picks a value from a searchable tree, bound to react-hook-form. The tree
 * opens in a popover: search by label, expand and collapse branches, choose a
 * node. The form value is the string `getValue` derives from the chosen node
 * (its `id` by default), `null` when empty; the trigger shows `formatValue`'s
 * readable label for it.
 *
 * The field is generic: it knows nothing of what the tree describes. A
 * consumer that stores a path language (XPath, JSON pointer) derives the path
 * in `getValue`, labels it in `formatValue`, and sets `allowFreeText` for the
 * expressions the tree cannot show.
 *
 * Keyboard: Enter or Space on the trigger opens it with the search focused;
 * Down moves into the tree, where the arrows walk and open branches (Right /
 * Left), Home/End jump, and Enter or Space chooses. Escape closes.
 */
export function TreeSelectField<T extends FieldValues, D = unknown>({
	ref,
	...props
}: TreeSelectFieldProps<T, D> & { ref?: React.Ref<HTMLElement> }) {
	const {
		name,
		label,
		nodes,
		getValue,
		formatValue,
		isSelectable,
		renderNodeDetail,
		allowFreeText = false,
		isClearable = true,
		labels: labelOverrides,
		readOnly,
		disabled,
		showDirtyState,
		...rest
	} = props;
	const labels = { ...DEFAULT_TREE_SELECT_LABELS, ...labelOverrides };

	return (
		<FormField<T>
			name={name}
			label={label}
			readOnly={readOnly}
			disabled={disabled}
			showDirtyState={showDirtyState}
			{...rest}
		>
			{(field) => (
				<TreeSelectControl<D>
					fieldRef={mergeRefs(field.ref, ref)}
					id={name}
					name={field.name}
					value={typeof field.value === "string" ? field.value : null}
					onChange={field.onChange}
					onBlur={field.onBlur}
					describedBy={field["aria-describedby"]}
					nodes={nodes}
					getValue={getValue}
					formatValue={formatValue}
					isSelectable={isSelectable}
					renderNodeDetail={renderNodeDetail}
					allowFreeText={allowFreeText}
					isClearable={isClearable}
					readOnly={readOnly}
					disabled={disabled}
					labels={labels}
				/>
			)}
		</FormField>
	);
}
(TreeSelectField as { displayName?: string }).displayName = "TreeSelectField";

interface TreeSelectControlProps<D> {
	fieldRef: React.Ref<HTMLElement>;
	id: string;
	name: string;
	value: string | null;
	onChange: (value: string | null) => void;
	onBlur: () => void;
	describedBy?: string;
	nodes: TreeSelectNode<D>[];
	getValue?: TreeSelectFieldProps<FieldValues, D>["getValue"];
	formatValue?: TreeSelectFieldProps<FieldValues, D>["formatValue"];
	isSelectable?: TreeSelectFieldProps<FieldValues, D>["isSelectable"];
	renderNodeDetail?: TreeSelectFieldProps<FieldValues, D>["renderNodeDetail"];
	allowFreeText: boolean;
	isClearable: boolean;
	readOnly?: boolean;
	disabled?: boolean;
	labels: TreeSelectFieldLabels;
}

function TreeSelectControl<D>({
	fieldRef,
	id,
	name,
	value,
	onChange,
	onBlur,
	describedBy,
	nodes,
	getValue,
	formatValue,
	isSelectable,
	renderNodeDetail,
	allowFreeText,
	isClearable,
	readOnly,
	disabled,
	labels,
}: TreeSelectControlProps<D>) {
	const valueId = useId();
	const searchId = `${valueId}-search`;
	const triggerRef = useRef<HTMLButtonElement>(null);
	const contentRef = useRef<HTMLDivElement>(null);
	const [open, setOpen] = useState(false);

	// Every node with its ancestors and its value, once per tree.
	const index = useMemo(() => {
		const byId = new Map<string, IndexedNode<D> & { value: string }>();
		walk(nodes, ({ node, ancestors }) =>
			byId.set(node.id, {
				node,
				ancestors,
				value: getValue ? getValue(node, ancestors) : node.id,
			}),
		);
		return byId;
	}, [nodes, getValue]);
	const chosen = useMemo(() => {
		if (value == null) return undefined;
		for (const entry of index.values()) {
			if (entry.value === value) return entry;
		}
		return undefined;
	}, [index, value]);

	const readable =
		value == null ? null : (formatValue?.(value) ?? chosen?.node.label ?? null);
	// A value nothing can label is shown raw: in the text input when free
	// text is allowed, otherwise as the trigger's text.
	const opensRaw = allowFreeText && Boolean(value) && readable == null;
	const [isRawMode, setRawMode] = useState(opensRaw);
	// The mode is chosen again whenever the value comes from outside (a form
	// reset, a setValue): a value nothing can label must still open raw, and a
	// labelled one shows its label (#382). A value the raw input typed itself
	// keeps the input, or typing a labelled value would swap the input for
	// the trigger under the person's fingers. Adjusted during render, React's
	// pattern for state that follows a prop, so no frame shows the old mode.
	const [seenValue, setSeenValue] = useState(value);
	const [typedValue, setTypedValue] = useState<string | null | undefined>(
		undefined,
	);
	// The mode is also chosen again when the same value gains a label: a tree
	// loaded after mount (empty first, then loaded) can label a value that
	// opened raw, and the value must then show that label (#386). Only while
	// the field chose the mode: once the person typed into the raw input or
	// flipped the switch, the mode is theirs until the value next comes from
	// outside. Losing a label switches nothing: a refetch that empties the
	// tree for a moment would otherwise swap the trigger for the input, and
	// close its popover, and back. The trigger then shows the raw value.
	const isLabelled = readable != null;
	const [seenLabelled, setSeenLabelled] = useState(isLabelled);
	const [personChoseMode, setPersonChoseMode] = useState(false);
	// While the person is in the raw input, a value from outside changes
	// what it holds but never the mode: a form that rewrites what was typed
	// (an emptied field stored as "" rather than null) would otherwise swap
	// the input for the trigger under the person's fingers.
	const [isTypingRaw, setTypingRaw] = useState(false);
	if (value !== seenValue) {
		setSeenValue(value);
		setSeenLabelled(isLabelled);
		if (value !== typedValue && !isTypingRaw) {
			setRawMode(opensRaw);
			setPersonChoseMode(false);
		}
		// Spent: the same value set from outside later is outside's again.
		setTypedValue(undefined);
	} else if (isLabelled !== seenLabelled) {
		setSeenLabelled(isLabelled);
		if (isLabelled && !personChoseMode) setRawMode(false);
	}
	const display = value ? (readable ?? value) : null;
	const hasValue = Boolean(value);
	const locked = Boolean(disabled || readOnly);

	const describedByAll =
		[valueId, describedBy].filter(Boolean).join(" ") || undefined;

	const pick = (entry: IndexedNode<D> & { value: string }) => {
		onChange(entry.value);
		// A close driven by `open` never reaches onOpenChange, so the blur
		// that marks a form field touched is reported here.
		setOpen(false);
		onBlur();
		triggerRef.current?.focus();
	};

	const rawSwitch = allowFreeText ? (
		<Switch
			size="sm"
			checked={isRawMode}
			disabled={disabled}
			invalid={false}
			// Its own ids: inside the field's Field.Root the switch would
			// otherwise take the field's control id and label, and the field's
			// label would name the switch instead of the value.
			ids={{ hiddenInput: `${valueId}-raw`, label: `${valueId}-raw-label` }}
			onCheckedChange={(details) => {
				setRawMode(details.checked);
				setPersonChoseMode(true);
			}}
			flexShrink={0}
		>
			{labels.raw}
		</Switch>
	) : null;

	if (isRawMode) {
		return (
			<HStack gap={3} width="full">
				<TextInput
					ref={fieldRef as React.Ref<HTMLInputElement>}
					id={id}
					name={name}
					value={value ?? ""}
					onChange={(event) => {
						const next = event.target.value || null;
						setTypedValue(next);
						setPersonChoseMode(true);
						onChange(next);
					}}
					onFocus={() => setTypingRaw(true)}
					onBlur={() => {
						setTypingRaw(false);
						onBlur();
					}}
					readOnly={readOnly}
					disabled={disabled}
					aria-describedby={describedBy}
					fontFamily="mono"
					spellCheck={false}
					autoComplete="off"
				/>
				{rawSwitch}
			</HStack>
		);
	}

	return (
		<HStack gap={3} width="full">
			<HStack gap={1} flex="1" minWidth={0}>
				<Popover
					open={open}
					onOpenChange={(details) => {
						if (details.open && locked) return;
						setOpen(details.open);
						if (details.open) return;
						onBlur();
						// The panel unmounts on close, and the focus inside it would
						// fall to the page: Escape must leave the keyboard on the
						// trigger. A click elsewhere keeps the focus it moved.
						const active = document.activeElement;
						if (
							!active ||
							active === document.body ||
							contentRef.current?.contains(active)
						) {
							triggerRef.current?.focus();
						}
					}}
					// zag finds the trigger by its id to anchor the panel to it. The
					// trigger carries the field's id (the label points at it), so
					// zag must be told that id: an id set on the trigger itself
					// overrides zag's, and the panel then opens at the page's
					// top-left corner (#379).
					ids={{ trigger: id }}
					positioning={{ placement: "bottom-start", sameWidth: true }}
					initialFocusEl={() => document.getElementById(searchId)}
					// The panel holds the whole tree: build it on open, drop it on
					// close.
					lazyMount
					unmountOnExit
				>
					<PopoverTrigger asChild>
						<Button
							ref={mergeRefs(triggerRef, fieldRef)}
							type="button"
							variant="outline"
							width="full"
							justifyContent="space-between"
							fontWeight="normal"
							disabled={disabled}
							data-readonly={readOnly || undefined}
							// The trigger is named by the field label; the value rides
							// along as its description so it is still announced.
							aria-describedby={describedByAll}
							onBlur={() => {
								if (!open) onBlur();
							}}
						>
							<Text
								as="span"
								id={valueId}
								truncate
								color={hasValue ? undefined : "muted"}
							>
								{display ?? labels.placeholder}
							</Text>
							<ChevronDown size={16} aria-hidden="true" />
						</Button>
					</PopoverTrigger>
					<PopoverContent ref={contentRef} minWidth="xs" maxWidth="md">
						<PopoverBody padding={2}>
							<TreeSelectPanel<D>
								nodes={nodes}
								index={index}
								chosenId={chosen?.node.id}
								searchId={searchId}
								isSelectable={isSelectable}
								renderNodeDetail={renderNodeDetail}
								labels={labels}
								onPick={pick}
							/>
						</PopoverBody>
					</PopoverContent>
				</Popover>
				{isClearable && hasValue && !locked && (
					<IconButton
						aria-label={labels.clear}
						variant="ghost"
						size="sm"
						onClick={() => {
							onChange(null);
							onBlur();
							// The button leaves with the value; keep the keyboard on the
							// field rather than dropping it to the page.
							triggerRef.current?.focus();
						}}
					>
						<X size={16} aria-hidden="true" />
					</IconButton>
				)}
			</HStack>
			{rawSwitch}
			<input type="hidden" name={name} value={value ?? ""} />
		</HStack>
	);
}

interface TreeSelectPanelProps<D> {
	nodes: TreeSelectNode<D>[];
	index: Map<string, IndexedNode<D> & { value: string }>;
	chosenId?: string;
	searchId: string;
	isSelectable?: TreeSelectFieldProps<FieldValues, D>["isSelectable"];
	renderNodeDetail?: TreeSelectFieldProps<FieldValues, D>["renderNodeDetail"];
	labels: TreeSelectFieldLabels;
	onPick: (entry: IndexedNode<D> & { value: string }) => void;
}

function TreeSelectPanel<D>({
	nodes,
	index,
	chosenId,
	searchId,
	isSelectable,
	renderNodeDetail,
	labels,
	onPick,
}: TreeSelectPanelProps<D>) {
	const inputRecipe = useRecipe({ key: "input" });
	const treeRef = useRef<HTMLDivElement>(null);
	const [query, setQuery] = useState("");
	// Opens on the chosen node: its ancestors expanded.
	const [expanded, setExpanded] = useState<string[]>(() =>
		chosenId ? (index.get(chosenId)?.ancestors.map((a) => a.id) ?? []) : [],
	);
	const filtered = useMemo(() => filterTree(nodes, query), [nodes, query]);
	const collection = useMemo(
		() =>
			createTreeCollection<TreeSelectNode<D>>({
				nodeToValue: (node) => node.id,
				nodeToString: (node) => node.label,
				isNodeDisabled: (node) => Boolean(node.disabled),
				rootNode: { id: "", label: "", children: filtered.nodes },
			}),
		[filtered],
	);

	const choose = (id: string) => {
		const entry = index.get(id);
		if (!entry || entry.node.disabled) return false;
		if (isSelectable && !isSelectable(entry.node, entry.ancestors)) {
			return false;
		}
		onPick(entry);
		return true;
	};

	// Enter / Space choose. Handled on the node, before the tree's own
	// handler: Ark selects but reports nothing when the node is already the
	// selected one, so re-choosing the current value would do nothing.
	const onNodeKeyDown = (event: React.KeyboardEvent, id: string) => {
		// Up from the first node hands the keyboard back to the search box.
		if (event.key === "ArrowUp") {
			const first = treeRef.current?.querySelector(
				"[data-part=item], [data-part=branch-control]",
			);
			if (first && first === event.currentTarget) {
				event.preventDefault();
				document.getElementById(searchId)?.focus();
			}
			return;
		}
		if (event.key !== "Enter" && event.key !== " ") return;
		if (choose(id)) event.preventDefault();
	};

	const focusTree = () => {
		const tree = treeRef.current;
		if (!tree) return;
		const target =
			tree.querySelector<HTMLElement>(
				"[data-part=item][tabindex='0'], [data-part=branch-control][tabindex='0']",
			) ??
			tree.querySelector<HTMLElement>(
				"[data-part=item], [data-part=branch-control]",
			);
		target?.focus();
	};

	return (
		<Box display="flex" flexDirection="column" gap={2}>
			<chakra.input
				id={searchId}
				// The theme's input look on a plain input: Chakra's Input would
				// read the surrounding Field and take the field's id, label and
				// description, which belong to the trigger.
				css={inputRecipe({ size: "sm" })}
				type="search"
				aria-label={labels.search}
				placeholder={labels.search}
				autoComplete="off"
				spellCheck={false}
				value={query}
				onChange={(event: React.ChangeEvent<HTMLInputElement>) => {
					const next = event.target.value;
					setQuery(next);
					// A search opens every branch leading to a match.
					if (next.trim()) setExpanded(filterTree(nodes, next).branchIds);
				}}
				onKeyDown={(event: React.KeyboardEvent<HTMLInputElement>) => {
					if (event.key === "ArrowDown") {
						event.preventDefault();
						focusTree();
					}
				}}
			/>
			{filtered.nodes.length === 0 ? (
				<Text role="status" fontSize="sm" color="muted" paddingInline={2}>
					{labels.noResults}
				</Text>
			) : (
				<Box maxHeight="xs" overflowY="auto">
					<TreeViewRoot
						ref={treeRef}
						collection={collection}
						size="sm"
						// Expanding is the branch button's or the arrow keys' job;
						// a click on a branch chooses it.
						expandOnClick={false}
						expandedValue={expanded}
						onExpandedChange={(details) => setExpanded(details.expandedValue)}
						selectedValue={chosenId ? [chosenId] : []}
						// Typing belongs to the search box.
						typeahead={false}
					>
						<TreeViewTree aria-label={labels.tree}>
							<TreeViewNode<TreeSelectNode<D>>
								render={({ node, nodeState }) => {
									const entry = index.get(node.id);
									const detail =
										entry && renderNodeDetail
											? renderNodeDetail(entry.node, entry.ancestors)
											: null;
									return nodeState.isBranch ? (
										<TreeViewBranchControl
											onClick={() => choose(node.id)}
											onKeyDown={(event) => onNodeKeyDown(event, node.id)}
										>
											<TreeViewBranchTrigger
												aria-label={
													nodeState.expanded ? labels.collapse : labels.expand
												}
												tabIndex={-1}
												display="inline-flex"
											>
												<TreeViewBranchIndicator>
													<ChevronRight size={14} aria-hidden="true" />
												</TreeViewBranchIndicator>
											</TreeViewBranchTrigger>
											<TreeViewBranchText>{node.label}</TreeViewBranchText>
											{detail}
										</TreeViewBranchControl>
									) : (
										<TreeViewItem
											onClick={() => choose(node.id)}
											onKeyDown={(event) => onNodeKeyDown(event, node.id)}
										>
											<TreeViewItemText>{node.label}</TreeViewItemText>
											{detail}
										</TreeViewItem>
									);
								}}
							/>
						</TreeViewTree>
					</TreeViewRoot>
				</Box>
			)}
		</Box>
	);
}
