export const interactionOutcomes = {
  warning: 'Simulated ingredient pair warning',
  no_demo_interaction: 'No interaction in this fictional example',
};

export function interactionError(error) {
  const status = error.response?.status;
  if (status === 400) return 'Check the ingredient pair, simulated outcome and list filters.';
  if (status === 403) return 'Your account cannot perform this interaction rule action.';
  if (status === 404) return 'The rule or a current simulated ingredient is unavailable.';
  if (status === 409) return 'A rule for this pair already exists, including the reverse order. Review it; fixed rules cannot be overwritten.';
  return 'Unable to complete the rule request. Check the latest rule list before repeating a write.';
}
