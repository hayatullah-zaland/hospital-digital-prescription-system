import { guideTopics } from './systemGuide.js';

// د اصلي کارونو لنډ، پرله‌پسې ګامونه؛ نورې برخې خپل موجود لارښود کاروي.
export const projectHelpSteps = {
  patients: ['Open Patients and choose Register patient.', 'Enter the patient name, date of birth, gender, phone and address. Add relative details if available.', 'Save patient, then open the saved record and check the details. Reception does not need administrator approval to register a patient.'],
  doctors: ['An administrator first creates a doctor login in Users.', 'Open Doctors and link that login to a profile with specialization, department and registration number.', 'Activate the profile and save weekly availability for the intended appointment day.'],
  appointments: ['Choose an existing patient, an active doctor and a future available 30-minute slot.', 'Reception checks the patient in when they arrive.', 'The assigned doctor starts at the scheduled time. Finish notes and prescription signing before completing the visit.'],
  prescriptions: ['From your own in-progress appointment, create a prescription draft and add catalog medicine lines.', 'Enter the required instructions and run a fresh simulated safety check. Warning, unknown or stale results block signing.', 'Enter dispensing quantities, confirm academic mode and sign using your current doctor password. Then select the approved destination pharmacy and transmit.'],
  inventory: ['Select a pharmacy where you have active membership.', 'Receive a batch with the correct medicine, quantity, batch number, future expiry and reason.', 'Check the stock and movement history before entering another receipt. Repeating a receipt increases stock again.'],
  dispensing: ['The recipient pharmacy member opens the transmission and records receipt, then acceptance.', 'Allocate valid batches for each medicine. Check remaining prescription quantities and available stock.', 'Confirm dispensing with a reason. Review the remaining quantities and stock movements before any retry.'],
  account: ['Open My account and edit your name, last name or profile image.', 'Enter your current password and Save profile. Selecting an image alone does not save it.', 'Refresh to check the saved profile. Use Change password separately; changing it ends previous sessions.'],
  messages: ['Open Messages and choose New message to see People. Choose an active staff colleague; searching by name or role is optional.', 'Write your message and press Enter to send. Shift+Enter starts a new line. Switch between people to see separate histories.', 'Unread messages notify only the recipient with a silent ten-second toast, including when they return. Opening the conversation marks it read.'],
};

export function getProjectHelpSteps(topic) {
  if (topic.id === 'workflow') {
    const steps = [];
    for (const id of ['patients', 'appointments', 'records', 'prescriptions', 'dispensing', 'portal']) {
      steps.push(guideTopics.find(item => item.id === id).answer);
    }
    return steps;
  }
  return projectHelpSteps[topic.id] || [topic.answer];
}
