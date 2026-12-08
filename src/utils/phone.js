/** Phone helpers for advertisement Call / WhatsApp buttons. */
export const digits = (phone) => String(phone || '').replace(/\D/g, '');

/** tel: link, keeping a leading + (e.g. tel:+919389925581). */
export const telHref = (phone) => {
  const raw = String(phone || '').trim();
  const d = digits(raw);
  if (d.length < 6) return '';
  return `tel:${raw.startsWith('+') ? '+' : ''}${d}`;
};

/** wa.me number: Indian 10-digit mobiles get the 91 country code; a leading 0 is dropped. */
export const waNumber = (phone) => {
  let d = digits(phone);
  if (d.length === 11 && d.startsWith('0')) d = d.slice(1);
  if (d.length === 10) d = `91${d}`;
  return d.length >= 11 && d.length <= 15 ? d : '';
};

export const waHref = (phone, text = '') => {
  const n = waNumber(phone);
  if (!n) return '';
  return `https://wa.me/${n}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
};
