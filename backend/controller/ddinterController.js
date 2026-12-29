import { loadDDInterReference, searchDDInterDrugs, checkDDInterPairs } from '../services/ddinterReference.js';

function unavailable(res) {
  return res.status(503).json({ message: 'DDInter reference is unavailable', usableForClinicalCare: false, usableForSigning: false });
}

export async function getDDInterSource(req, res) {
  const data = await loadDDInterReference();
  if (!data) return unavailable(res);
  res.json({ source: data.source, mode: 'educational_reference', usableForClinicalCare: false, usableForSigning: false, allergyChecked: false });
}

export async function findDDInterDrugs(req, res) {
  const data = await loadDDInterReference();
  if (!data) return unavailable(res);
  res.json(searchDDInterDrugs(data, req.ddinterSearch));
}

export async function checkDDInter(req, res) {
  const data = await loadDDInterReference();
  if (!data) return unavailable(res);
  const check = checkDDInterPairs(data, req.ddinterIds);
  if (!check) return res.status(400).json({ message: 'Choose drugs from the DDInter reference list' });
  res.json({ check });
}
