import React from 'react';
import { useLanguage } from '../context/LanguageContext';

/** EN / हिं toggle switch. English is the default language. */
const LanguageToggle = ({ className = '' }) => {
  const { language, toggleLanguage, t } = useLanguage();
  const isHindi = language === 'hi';
  return (
    <button
      type="button"
      role="switch"
      aria-checked={isHindi}
      aria-label={`${t('switchLanguage')}: ${isHindi ? 'हिन्दी' : 'English'}`}
      title={t('switchLanguage')}
      onClick={toggleLanguage}
      className={`lang-switch ${isHindi ? 'is-hi' : 'is-en'} ${className}`}
      data-testid="language-toggle"
    >
      <span className={`lang-switch-opt ${!isHindi ? 'active' : ''}`}>EN</span>
      <span className={`lang-switch-opt ${isHindi ? 'active' : ''}`}>हिं</span>
      <span className="lang-switch-thumb" aria-hidden="true"></span>
    </button>
  );
};

export default LanguageToggle;
