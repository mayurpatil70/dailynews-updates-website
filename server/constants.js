// Shared constants for the API (mirrors src/data/constants.js — a unit test keeps them in sync).
const UTTARAKHAND_DISTRICTS = [
  'dehradun', 'haridwar', 'udham-singh-nagar', 'nainital', 'almora', 'bageshwar',
  'champawat', 'pauri-garhwal', 'tehri-garhwal', 'uttarkashi', 'chamoli', 'rudraprayag',
];
const ALL_DISTRICTS = ['pithoragarh', ...UTTARAKHAND_DISTRICTS];
const CATEGORIES = ['national', 'uttarakhand', 'pithoragarh', 'aapki-kalam', 'explainer', 'health', 'sanskriti'];
const SHOWS = ['the-social-desk', 'wardat', 'siyasatnama', 'dewal'];
const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'];

module.exports = { UTTARAKHAND_DISTRICTS, ALL_DISTRICTS, CATEGORIES, SHOWS, BLOOD_GROUPS };
