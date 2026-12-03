// Display helpers shared by every page.
export const oldLabel = (s) => (s.oldSection ? `${s.oldCode} ${s.oldSection}` : `${s.oldCode} —`);
export const newLabel = (s) => (s.newSection ? `${s.newCode} ${s.newSection}` : 'Repealed');
