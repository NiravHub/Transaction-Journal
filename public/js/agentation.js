import { createAnnotator } from "agentation-vanilla";

const annotator = createAnnotator({
    enabled: true,
    storageKey: "transaction-journal-annotations",
    position: "bottom-center",
    theme: "system"
});

annotator.mount();