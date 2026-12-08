import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { useSite } from '../context/SiteContext';
import { useSeo } from '../utils/seo';
import { paragraphs } from '../utils/format';
import SocialIcons from '../components/SocialIcons';

const VALUES = {
  en: [
    ['bi-shield-check', 'Accuracy', 'Every story is verified before it is published.'],
    ['bi-balance-scale', 'Fairness', 'We report without bias or agenda.'],
    ['bi-heart-pulse', 'Public service', 'From district news to our blood donor network, we serve our community.'],
  ],
  hi: [
    ['bi-shield-check', 'सटीकता', 'हर खबर प्रकाशित करने से पहले सत्यापित की जाती है।'],
    ['bi-balance-scale', 'निष्पक्षता', 'हम बिना किसी पक्षपात या एजेंडे के रिपोर्टिंग करते हैं।'],
    ['bi-heart-pulse', 'जनसेवा', 'जिले की खबरों से लेकर रक्तदाता नेटवर्क तक, हम समाज की सेवा करते हैं।'],
  ],
};

/** Short Q&A that answer engines (Google, ChatGPT, Perplexity…) can quote directly — also exposed as FAQPage JSON-LD. */
export const faqs = (settings, hi) => {
  const phone = settings.adPhone || settings.contactPhone || '';
  return hi
    ? [
      ['सोर समाचार क्या है?', `सोर समाचार (Soar Samachar) पिथौरागढ़, उत्तराखंड से संचालित एक हिंदी डिजिटल समाचार मंच है, जो पिथौरागढ़, उत्तराखंड के सभी 13 जिलों और देश की प्रामाणिक खबरें प्रकाशित करता है। टैगलाइन: "${settings.taglineHi}"।`],
      ['सोर समाचार कहाँ से संचालित होता है?', `${settings.addressHi || 'पिथौरागढ़, उत्तराखंड'} (सोर घाटी)।`],
      ['सोर समाचार में विज्ञापन कैसे दें?', `"हमारे साथ विज्ञापन करें" पेज का फ़ॉर्म भरें${phone ? ` या ${phone} पर कॉल / WhatsApp करें` : ''}।`],
      ['रक्तदाता के रूप में पंजीकरण कैसे करें?', 'रक्तदाता अभियान पेज पर फ़ॉर्म भरें। हमारी टीम के सत्यापन के बाद आपका नाम सूची में दिखेगा; आपका नंबर आपकी अनुमति से ही दिखाया जाता है।'],
      ['सोर समाचार से संपर्क कैसे करें?', `ईमेल: ${settings.contactEmail || ''}${settings.contactPhone ? `, फ़ोन: ${settings.contactPhone}` : ''} या "संपर्क करें" पेज का फ़ॉर्म।`],
    ]
    : [
      ['What is Soar Samachar?', `Soar Samachar (सोर समाचार) is a Hindi digital news platform based in Pithoragarh, Uttarakhand, publishing verified news from Pithoragarh, all 13 districts of Uttarakhand and India. Tagline: "${settings.taglineEn}".`],
      ['Where is Soar Samachar based?', `${settings.addressEn || 'Pithoragarh, Uttarakhand'} (Soar Valley), India.`],
      ['How can I advertise on Soar Samachar?', `Fill in the form on the Advertise with Us page${phone ? ` or call / WhatsApp ${phone}` : ''}.`],
      ['How do I register as a blood donor?', 'Fill in the form on the Blood Donor Initiative page. Your entry appears after our team verifies it; your number is shown only with your consent.'],
      ['How can I contact Soar Samachar?', `Email ${settings.contactEmail || ''}${settings.contactPhone ? `, phone ${settings.contactPhone}` : ''}, or use the Contact Us form.`],
    ];
};

const AboutPage = () => {
  const { language, t } = useLanguage();
  const { settings } = useSite();
  const hi = language === 'hi';
  const qa = useMemo(() => faqs(settings, hi), [settings, hi]);
  const faqLd = useMemo(() => ({
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: qa.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
  }), [qa]);
  useSeo({ title: t('aboutUs'), description: hi ? settings.aboutHi : settings.aboutEn, jsonLd: faqLd });
  return (
    <div className="container-xl py-5">
      <div className="row justify-content-center">
        <div className="col-lg-9">
          <div className="text-center mb-4">
            <img src={settings.logoUrl || '/logo.png'} alt="" className="about-logo mb-3" width="96" height="96" />
            <h1 className="fw-bold">{hi ? settings.siteNameHi : settings.siteNameEn}</h1>
            <p className="lead text-danger fw-semibold">{hi ? settings.taglineHi : settings.taglineEn}</p>
          </div>
          <div className="widget p-4 p-md-5">
            <h2 className="sub-head">{t('aboutUs')}</h2>
            {paragraphs(hi ? settings.aboutHi : settings.aboutEn).map((p, i) => <p key={i} className="lh-lg">{p}</p>)}
            <div className="row g-3 my-3">
              {VALUES[language].map(([icon, title, text]) => (
                <div key={title} className="col-md-4">
                  <div className="value-card"><i className={`bi ${icon}`}></i><strong>{title}</strong><span>{text}</span></div>
                </div>
              ))}
            </div>
            <h2 className="sub-head mt-4">{hi ? 'अक्सर पूछे जाने वाले प्रश्न' : 'Frequently asked questions'}</h2>
            <div className="faq-list mb-4" data-testid="about-faq">
              {qa.map(([q, a]) => (
                <details key={q} className="faq-item">
                  <summary>{q}</summary>
                  <p className="mb-0">{a}</p>
                </details>
              ))}
            </div>
            <div className="d-flex flex-wrap gap-2 align-items-center">
              <Link to="/contact-us" className="btn btn-danger">{t('contactUs')}</Link>
              <SocialIcons size="lg" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AboutPage;
