export type Tab = "today" | "food" | "progress";
export type ModalKind = "food" | "camera" | "profile" | "weight" | "exercise" | "health" | "help" | "account";
export type Theme = "light" | "dark" | "system";
export type OpenModal = (modal: ModalKind) => void;
export type FormatKcal = (value: number) => string;
