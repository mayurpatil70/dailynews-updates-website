import React from 'react';
import { useLanguage } from '../context/LanguageContext';
import { useSeo } from '../utils/seo';

const CONTENT = {
  privacy: {
    en: {
      title: 'Privacy Policy',
      sections: [
        ['Information we collect', 'You can read news on Soar Samachar without sharing any personal information. We store your language and theme preference in your browser.'],
        ['Blood donor registrations', 'When you register as a blood donor we store your name, blood group, district, area, mobile number, availability and consent. Registrations are visible only after verification by our team. Your mobile number is shown publicly only if you choose to share it; otherwise it is masked. You can ask us to update or delete your details at any time.'],
        ['Third-party services', 'We embed YouTube videos and use Open-Meteo for weather. These services may set their own cookies under their privacy policies.'],
        ['Data security', 'We never sell your personal information. Data is stored in a secured database over encrypted (SSL) connections.'],
      ],
    },
    hi: {
      title: 'गोपनीयता नीति',
      sections: [
        ['हम कौन-सी जानकारी लेते हैं', 'सोर समाचार पर खबरें पढ़ने के लिए किसी व्यक्तिगत जानकारी की आवश्यकता नहीं है। आपकी भाषा और थीम की पसंद आपके ब्राउज़र में सहेजी जाती है।'],
        ['रक्तदाता पंजीकरण', 'रक्तदाता के रूप में पंजीकरण पर हम आपका नाम, ब्लड ग्रुप, जिला, क्षेत्र, मोबाइल नंबर, उपलब्धता और सहमति सुरक्षित रखते हैं। हमारी टीम के सत्यापन के बाद ही पंजीकरण दिखाई देता है। आपका मोबाइल नंबर तभी सार्वजनिक होता है जब आप इसकी अनुमति देते हैं, अन्यथा यह छुपा रहता है। आप कभी भी अपनी जानकारी अपडेट या हटाने का अनुरोध कर सकते हैं।'],
        ['तृतीय-पक्ष सेवाएँ', 'हम YouTube वीडियो और मौसम के लिए Open-Meteo का उपयोग करते हैं। ये सेवाएँ अपनी नीतियों के अनुसार कुकीज़ का उपयोग कर सकती हैं।'],
        ['डेटा सुरक्षा', 'हम आपकी व्यक्तिगत जानकारी कभी नहीं बेचते। डेटा एन्क्रिप्टेड (SSL) कनेक्शन के साथ सुरक्षित डेटाबेस में रखा जाता है।'],
      ],
    },
  },
  terms: {
    en: {
      title: 'Terms & Conditions',
      sections: [
        ['Use of content', 'All news, images and videos on Soar Samachar are protected by copyright. You may share links, but republishing content requires our permission.'],
        ['Accuracy', 'We work hard to publish accurate information. If you find an error, please contact us and we will correct it promptly.'],
        ['Blood donor network', 'Soar Samachar only connects donors and people in need. Please verify donor details and follow medical advice; we are not responsible for any arrangement made between parties.'],
      ],
    },
    hi: {
      title: 'नियम और शर्तें',
      sections: [
        ['सामग्री का उपयोग', 'सोर समाचार की सभी खबरें, चित्र और वीडियो कॉपीराइट से सुरक्षित हैं। आप लिंक साझा कर सकते हैं, पर सामग्री के पुनः प्रकाशन के लिए अनुमति आवश्यक है।'],
        ['सटीकता', 'हम सटीक जानकारी प्रकाशित करने का पूरा प्रयास करते हैं। कोई त्रुटि दिखे तो हमसे संपर्क करें, हम तुरंत सुधार करेंगे।'],
        ['रक्तदाता नेटवर्क', 'सोर समाचार केवल रक्तदाताओं और ज़रूरतमंदों को जोड़ता है। कृपया रक्तदाता की जानकारी सत्यापित करें और चिकित्सकीय सलाह का पालन करें।'],
      ],
    },
  },
};

const PolicyPage = ({ kind }) => {
  const { language } = useLanguage();
  const c = CONTENT[kind][language];
  useSeo({ title: c.title, description: c.sections[0][1] });
  return (
    <div className="container-xl py-5">
      <div className="row justify-content-center">
        <div className="col-lg-9 widget p-4 p-md-5">
          <h1 className="fw-bold mb-4">{c.title}</h1>
          {c.sections.map(([h, p]) => (
            <section key={h} className="mb-3">
              <h2 className="h5 fw-bold">{h}</h2>
              <p className="lh-lg">{p}</p>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
};

export const PrivacyPolicyPage = () => <PolicyPage kind="privacy" />;
export const TermsPage = () => <PolicyPage kind="terms" />;
