/**
 * Judge a Morse practice answer. Letter case does not matter.
 * SOS, sos, and Sos all match the target SOS. SOA does not.
 */

export function practiceCorrect(typed, target) {
  return String(typed == null ? "" : typed).trim().toUpperCase() === String(target == null ? "" : target).trim().toUpperCase();
}
