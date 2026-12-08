import React from 'react';
import { useLanguage } from '../context/LanguageContext';
import { useSite } from '../context/SiteContext';
import { useSeo } from '../utils/seo';
import ContactForm from '../components/ContactForm';

/**
 * Policy pages. The text can be replaced from Admin → Site Settings → Pages (blank line = new paragraph,
 * a line starting with "## " = heading). Empty setting → the built-in text below.
 */
export const DEFAULT_PAGES = {
  privacy: {
    en: {
      title: 'Privacy Policy',
      text: `## Information we collect
You can read news on Soar Samachar without creating an account or sharing personal information. Your language and theme choices are saved only in your own browser.

## Contact and advertising forms
When you send us a message we store your name, email and/or mobile number and your message so that we can reply. We use these details only to answer you.

## Blood donor registrations
When you register as a blood donor we store your name, blood group, district, area, mobile number, availability and consent. Registrations appear only after verification by our team. Your number is shown publicly only if you allow it; otherwise it is masked. You can ask us to update or delete your details at any time.

## Visitor statistics
We count page visits to understand which news is useful. These statistics are anonymous and aggregated by day: we do not store IP addresses or use advertising cookies. If Google Analytics is enabled it may set its own cookies under Google's privacy policy.

## Third-party services
We embed YouTube videos and use Open-Meteo for weather. These services may set their own cookies under their privacy policies. Advertisements may link to other websites, which have their own policies.

## Data security
We never sell your personal information. Data is stored in a secured database over encrypted (SSL) connections.

## Contact
For any privacy question or a request to delete your data, write to us using the Contact Us page.`,
    },
    hi: {
      title: 'गोपनीयता नीति',
      text: `## हम कौन-सी जानकारी लेते हैं
सोर समाचार पर खबरें पढ़ने के लिए किसी खाते या व्यक्तिगत जानकारी की आवश्यकता नहीं है। आपकी भाषा और थीम की पसंद केवल आपके ब्राउज़र में सहेजी जाती है।

## संपर्क और विज्ञापन फ़ॉर्म
जब आप हमें संदेश भेजते हैं, तो जवाब देने के लिए हम आपका नाम, ईमेल और/या मोबाइल नंबर तथा संदेश सुरक्षित रखते हैं। इनका उपयोग केवल आपको उत्तर देने के लिए होता है।

## रक्तदाता पंजीकरण
रक्तदाता के रूप में पंजीकरण पर हम आपका नाम, ब्लड ग्रुप, जिला, क्षेत्र, मोबाइल नंबर, उपलब्धता और सहमति सुरक्षित रखते हैं। हमारी टीम के सत्यापन के बाद ही पंजीकरण दिखाई देता है। आपका मोबाइल नंबर तभी सार्वजनिक होता है जब आप अनुमति देते हैं, अन्यथा यह छुपा रहता है। आप कभी भी अपनी जानकारी अपडेट या हटाने का अनुरोध कर सकते हैं।

## आगंतुक आँकड़े
कौन-सी खबरें उपयोगी हैं, यह समझने के लिए हम पेज विज़िट गिनते हैं। ये आँकड़े गुमनाम हैं और प्रतिदिन के हिसाब से जोड़े जाते हैं — हम IP पता सुरक्षित नहीं रखते और विज्ञापन कुकीज़ का उपयोग नहीं करते। यदि Google Analytics चालू है, तो वह Google की नीति के अनुसार अपनी कुकीज़ उपयोग कर सकता है।

## तृतीय-पक्ष सेवाएँ
हम YouTube वीडियो और मौसम के लिए Open-Meteo का उपयोग करते हैं। ये सेवाएँ अपनी नीतियों के अनुसार कुकीज़ का उपयोग कर सकती हैं। विज्ञापन अन्य वेबसाइटों पर ले जा सकते हैं, जिनकी अपनी नीतियाँ हैं।

## डेटा सुरक्षा
हम आपकी व्यक्तिगत जानकारी कभी नहीं बेचते। डेटा एन्क्रिप्टेड (SSL) कनेक्शन के साथ सुरक्षित डेटाबेस में रखा जाता है।

## संपर्क
गोपनीयता से जुड़े किसी भी प्रश्न या अपनी जानकारी हटाने के अनुरोध के लिए "संपर्क करें" पेज से हमें लिखें।`,
    },
  },
  terms: {
    en: {
      title: 'Terms & Conditions',
      text: `## Use of content
All news, images and videos on Soar Samachar are protected by copyright. You may share links to our stories, but republishing our content requires written permission.

## Accuracy and corrections
We work hard to publish accurate information. If you find an error, please contact us and we will correct it promptly.

## Reader contributions
Articles sent for "Your Pen" (आपकी कलम) may be edited for length and clarity. The views in them belong to the writers.

## Advertisements
Advertisements are the responsibility of the advertisers. Please verify any product or service before buying.

## Blood donor network
Soar Samachar only connects donors and people in need. Please verify donor details and follow medical advice; we are not responsible for any arrangement made between parties.

## Changes
We may update these terms from time to time. Continued use of the website means you accept the current terms.`,
    },
    hi: {
      title: 'नियम और शर्तें',
      text: `## सामग्री का उपयोग
सोर समाचार की सभी खबरें, चित्र और वीडियो कॉपीराइट से सुरक्षित हैं। आप हमारी खबरों के लिंक साझा कर सकते हैं, पर सामग्री के पुनः प्रकाशन के लिए लिखित अनुमति आवश्यक है।

## सटीकता और सुधार
हम सटीक जानकारी प्रकाशित करने का पूरा प्रयास करते हैं। कोई त्रुटि दिखे तो हमसे संपर्क करें, हम तुरंत सुधार करेंगे।

## पाठकों का योगदान
"आपकी कलम" के लिए भेजे गए लेखों को लंबाई और स्पष्टता के लिए संपादित किया जा सकता है। उनमें व्यक्त विचार लेखकों के अपने हैं।

## विज्ञापन
विज्ञापनों की ज़िम्मेदारी विज्ञापनदाताओं की है। कोई भी उत्पाद या सेवा लेने से पहले स्वयं जाँच लें।

## रक्तदाता नेटवर्क
सोर समाचार केवल रक्तदाताओं और ज़रूरतमंदों को जोड़ता है। कृपया रक्तदाता की जानकारी सत्यापित करें और चिकित्सकीय सलाह का पालन करें।

## बदलाव
हम समय-समय पर इन शर्तों को अपडेट कर सकते हैं। वेबसाइट का उपयोग जारी रखने का अर्थ है कि आप वर्तमान शर्तें स्वीकार करते हैं।`,
    },
  },
  disclaimer: {
    en: {
      title: 'Disclaimer',
      text: `## General information
The news and information on Soar Samachar are published in good faith for general information only. While we try to keep everything accurate and up to date, we make no guarantee about completeness or reliability.

## Opinions
Opinions expressed in articles, "Your Pen" (आपकी कलम) pieces and videos are those of the authors and do not necessarily reflect the views of Soar Samachar.

## Health information
Articles in the Health section are for awareness only and are not a substitute for professional medical advice. Always consult a qualified doctor.

## External links and advertisements
Our website may contain links to other websites and advertisements. We have no control over their content and are not responsible for it.

## Liability
Soar Samachar is not liable for any loss or damage arising from the use of information on this website.`,
    },
    hi: {
      title: 'अस्वीकरण (Disclaimer)',
      text: `## सामान्य जानकारी
सोर समाचार पर प्रकाशित खबरें और जानकारी केवल सामान्य जानकारी के लिए सद्भावना से प्रकाशित की जाती हैं। हम सब कुछ सटीक और अद्यतन रखने का प्रयास करते हैं, फिर भी पूर्णता या विश्वसनीयता की कोई गारंटी नहीं देते।

## विचार
लेखों, "आपकी कलम" और वीडियो में व्यक्त विचार लेखकों के अपने हैं; ज़रूरी नहीं कि वे सोर समाचार के विचार हों।

## स्वास्थ्य संबंधी जानकारी
हेल्थ सेक्शन के लेख केवल जागरूकता के लिए हैं, ये चिकित्सकीय सलाह का विकल्प नहीं हैं। हमेशा योग्य डॉक्टर से परामर्श लें।

## बाहरी लिंक और विज्ञापन
हमारी वेबसाइट पर अन्य वेबसाइटों के लिंक और विज्ञापन हो सकते हैं। उनकी सामग्री पर हमारा नियंत्रण नहीं है और हम उसके लिए ज़िम्मेदार नहीं हैं।

## दायित्व
इस वेबसाइट की जानकारी के उपयोग से होने वाली किसी भी हानि के लिए सोर समाचार उत्तरदायी नहीं है।`,
    },
  },
  advertise: {
    en: {
      title: 'Advertise with Us',
      text: `## Reach readers across Pithoragarh and Uttarakhand
Soar Samachar is read every day by people in Pithoragarh, the Soar Valley, all 13 districts of Uttarakhand and by the hill community living elsewhere. Promote your shop, school, hospital, event or business at reasonable rates.

## Where your advertisement appears
- Popup advertisement when a reader opens a story or section
- Banner slots on the homepage, inside stories and on listing pages
- Area-wise (local) advertisements and paid campaigns with a start and end date

## How to book
Call or WhatsApp us on the number below, or send the form on this page. Share your advertisement image (or we can help design it), the area you want to reach and the dates.`,
    },
    hi: {
      title: 'हमारे साथ विज्ञापन करें',
      text: `## पिथौरागढ़ और पूरे उत्तराखंड के पाठकों तक पहुँचें
सोर समाचार को पिथौरागढ़, सोर घाटी, उत्तराखंड के सभी 13 जिलों और बाहर रहने वाले पहाड़ के लोग रोज़ पढ़ते हैं। अपनी दुकान, स्कूल, अस्पताल, कार्यक्रम या व्यवसाय का प्रचार उचित दरों पर करें।

## आपका विज्ञापन कहाँ दिखेगा
- खबर या सेक्शन खोलने पर पॉपअप विज्ञापन
- होमपेज, खबरों के अंदर और सूची पेजों पर बैनर विज्ञापन
- क्षेत्रवार (लोकल) विज्ञापन और तय तारीख़ों वाले पेड कैंपेन

## बुकिंग कैसे करें
नीचे दिए नंबर पर कॉल या WhatsApp करें, या इस पेज का फ़ॉर्म भेजें। अपना विज्ञापन चित्र (या डिज़ाइन में हम मदद करेंगे), लक्षित क्षेत्र और तारीख़ें बताएं।`,
    },
  },
};

const SETTING_KEYS = { privacy: 'privacy', terms: 'terms', disclaimer: 'disclaimer', advertise: 'advertise' };

/** "## heading" lines, "- item" lists and paragraphs (blank-line separated). */
export const RichText = ({ text }) => {
  const blocks = String(text || '').split(/\r?\n\s*\r?\n/).map((b) => b.trim()).filter(Boolean);
  return (
    <>
      {blocks.map((b, i) => {
        const lines = b.split(/\r?\n/);
        const out = [];
        let list = [];
        const flush = () => {
          if (list.length) out.push(<ul key={`u${out.length}`} className="lh-lg">{list.map((li, j) => <li key={j}>{li}</li>)}</ul>);
          list = [];
        };
        lines.forEach((ln) => {
          if (/^##\s+/.test(ln)) {
            flush();
            out.push(<h2 key={`h${out.length}`} className="h5 fw-bold mt-4">{ln.replace(/^##\s+/, '')}</h2>);
          } else if (/^[-•]\s+/.test(ln)) list.push(ln.replace(/^[-•]\s+/, ''));
          else {
            flush();
            out.push(<p key={`p${out.length}`} className="lh-lg mb-2">{ln}</p>);
          }
        });
        flush();
        return <React.Fragment key={i}>{out}</React.Fragment>;
      })}
    </>
  );
};

export const pageText = (kind, settings, language) => {
  const key = `${SETTING_KEYS[kind]}${language === 'hi' ? 'Hi' : 'En'}`;
  const custom = String(settings[key] || '').trim();
  return custom || DEFAULT_PAGES[kind][language === 'hi' ? 'hi' : 'en'].text;
};

const firstParagraph = (text) => (String(text).split(/\r?\n/).find((l) => l.trim() && !/^##|^[-•]/.test(l)) || '').slice(0, 300);

const PolicyPage = ({ kind, children }) => {
  const { language } = useLanguage();
  const { settings } = useSite();
  const c = DEFAULT_PAGES[kind][language === 'hi' ? 'hi' : 'en'];
  const text = pageText(kind, settings, language);
  useSeo({ title: c.title, description: firstParagraph(text) });
  return (
    <div className="container-xl py-5">
      <div className="row justify-content-center">
        <div className="col-lg-9 widget p-4 p-md-5" data-testid={`page-${kind}`}>
          <h1 className="fw-bold mb-3">{c.title}</h1>
          <RichText text={text} />
          {children}
        </div>
      </div>
    </div>
  );
};

export const PrivacyPolicyPage = () => <PolicyPage kind="privacy" />;
export const TermsPage = () => <PolicyPage kind="terms" />;
export const DisclaimerPage = () => <PolicyPage kind="disclaimer" />;

export const AdvertisePage = () => {
  const { t } = useLanguage();
  const { settings } = useSite();
  const phone = settings.adPhone || settings.contactPhone || '';
  const digits = phone.replace(/[^\d]/g, '');
  return (
    <PolicyPage kind="advertise">
      {phone && (
        <div className="d-flex flex-wrap gap-2 my-4">
          <a href={`tel:${phone.replace(/[^+\d]/g, '')}`} className="btn btn-danger btn-lg"><i className="bi bi-telephone-fill me-2"></i>{t('callUs')}: {phone}</a>
          <a href={`https://wa.me/${digits.length === 10 ? `91${digits}` : digits}`} target="_blank" rel="noopener noreferrer" className="btn btn-success btn-lg"><i className="bi bi-whatsapp me-2"></i>WhatsApp</a>
        </div>
      )}
      <ContactForm kind="advertise" title={t('advertiseFormTitle')} />
    </PolicyPage>
  );
};
