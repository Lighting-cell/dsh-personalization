import type { PersonalizationKey } from './locales.ts';
/** Injected dependencies of {@link PersonalizationSection} (slot `inject`). */
export interface PersonalizationSectionInjected {
    /** Section copy. */
    t: (key: PersonalizationKey) => string;
}
/**
 * Props delivered by the slot outlet: the inject face spread flat (the
 * renderer erases the share boundary at the render call).
 */
export type PersonalizationSectionProps = Partial<PersonalizationSectionInjected>;
/**
 * Render the Personalization section content column.
 * @param props - composed slot props.
 * @returns the section element tree.
 */
export declare function PersonalizationSection({ t }: PersonalizationSectionProps): import("react").JSX.Element | null;
