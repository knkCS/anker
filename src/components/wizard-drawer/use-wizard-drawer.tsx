import { createContext, useContext } from "react";

export interface WizardDrawerContextValue {
	/** The active step's index. */
	step: number;
	/** How many steps the wizard has. */
	stepCount: number;
	/**
	 * Sends the wizard back to an earlier step, named by its index or its
	 * `id` — a review step's "Change" links. The id survives a reordered or
	 * conditional step list; the index does not. A later step, or one the
	 * wizard does not have, is ignored: moving forward is Next's, and Next
	 * asks the step's `canProceed`.
	 */
	goTo(step: number | string): void;
}

export const WizardDrawerContext =
	createContext<WizardDrawerContextValue | null>(null);

/**
 * Reads the wizard a step's content renders in: the active step and
 * `goTo`. Throws outside a `WizardDrawer`.
 */
export function useWizardDrawer(): WizardDrawerContextValue {
	const context = useContext(WizardDrawerContext);
	if (!context) {
		throw new Error("useWizardDrawer must be used within a WizardDrawer");
	}
	return context;
}
