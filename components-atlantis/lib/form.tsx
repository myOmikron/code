import React from "react";

/**
 * The properties for {@link Form}
 */
export type FormProps = {
    /** Additional classes */
    className?: string;
    /** Called on submit instead of the browser's submit, for TanStack Form's `form.handleSubmit` */
    onSubmit: () => void;
    /** The fields and the submit button */
    children?: React.ReactNode;
    /** The form element */
    ref?: React.Ref<HTMLFormElement>;
};

/**
 * A form that hands its submit to a callback, the page does not reload
 *
 * Bind a TanStack Form by passing `() => form.handleSubmit()` as `onSubmit`.
 */
export function Form(props: FormProps) {
    return (
        <form
            ref={props.ref}
            method={"post"}
            className={props.className}
            onSubmit={(event) => {
                event.preventDefault();
                event.stopPropagation();
                props.onSubmit();
            }}
        >
            {props.children}
        </form>
    );
}
