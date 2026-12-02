// First-run demo content. Only inserted into empty tables, so admin edits are never overwritten.
const img = (id) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=1200&q=80`;
const DESK_HI = 'सोर समाचार डेस्क';
const DESK_EN = 'Soar Samachar Desk';
const hoursAgo = (h) => new Date(Date.now() - h * 3600 * 1000).toISOString();

const ARTICLES = [
  {
    slug: 'uttarakhand-new-governor-journey-from-doctor-to-raj-bhavan',
    category: 'uttarakhand', district: 'dehradun', image: img('photo-1577962917302-cd874c4e31d2'), featured: true, breaking: true, h: 2,
    title_hi: 'उत्तराखंड के नए राज्यपाल: डॉक्टर से विधायक, मंत्री और अब राजभवन तक का सफर',
    title_en: "Uttarakhand's New Governor: A Journey from Doctor to MLA, Minister and Raj Bhavan",
    summary_hi: 'उत्तराखंड को नया राज्यपाल मिल गया है। जानें उनके सामाजिक और राजनीतिक सफर के बारे में।',
    summary_en: 'Uttarakhand has a new Governor. Here is a look at a career spanning medicine, public service and politics.',
    content_hi: 'उत्तराखंड को नया राज्यपाल मिल गया है। चिकित्सा क्षेत्र में डिग्री हासिल करने के बाद उन्होंने समाज सेवा की राह चुनी और बाद में विधायक तथा मंत्री के रूप में जनता की सेवा की।\n\nमुख्यमंत्री ने नियुक्ति पर बधाई देते हुए कहा कि उनके अनुभव से देवभूमि विकास के नए कीर्तिमान स्थापित करेगी।\n\nराजभवन देहरादून में शपथ ग्रहण समारोह आयोजित किया जाएगा।',
    content_en: 'Uttarakhand has a new Governor. After earning a medical degree, the new Governor chose a life of public service and later served the people as an MLA and minister.\n\nCongratulating the appointee, the Chief Minister said that this experience would help Devbhoomi set new benchmarks of development.\n\nThe swearing-in ceremony will be held at Raj Bhavan, Dehradun.',
    tags: ['Uttarakhand', 'Governor', 'Raj Bhavan'],
  },
  {
    slug: 'cm-orders-time-bound-redressal-of-public-grievances',
    category: 'uttarakhand', district: 'dehradun', image: img('photo-1529107386315-e1a2ed48a620'), featured: true, breaking: true, h: 5,
    title_hi: 'सरकारी दफ्तरों के चक्कर से मिलेगी मुक्ति? मुख्यमंत्री ने समयबद्ध जनसमस्या निवारण के दिए निर्देश',
    title_en: 'No More Running Between Offices? CM Orders Time-Bound Redressal of Public Grievances',
    summary_hi: 'सचिवालय में उच्चस्तरीय बैठक में अधिकारियों को जनसमस्याओं का समयबद्ध निस्तारण सुनिश्चित करने के निर्देश दिए गए।',
    summary_en: 'At a high-level meeting in the Secretariat, officials were told to ensure public complaints are resolved on time.',
    content_hi: 'नागरिकों को सरकारी दफ्तरों के बेवजह चक्कर न लगाने पड़ें, इसके लिए मुख्यमंत्री ने कड़ा रुख अपनाया है।\n\nसीएम हेल्पलाइन 1905 पर आने वाली शिकायतों का तय समय सीमा में समाधान होना चाहिए। लापरवाही बरतने वाले अधिकारियों पर कार्रवाई होगी।',
    content_en: 'The Chief Minister has taken a firm stand so that citizens do not have to make repeated trips to government offices.\n\nComplaints received on the CM Helpline 1905 must be resolved within a fixed time limit, and officials found negligent will face action.',
    tags: ['Governance', 'CM Helpline'],
  },
  {
    slug: 'pithoragarh-adventure-tourism-paragliding-festival',
    category: 'pithoragarh', district: 'pithoragarh', image: img('photo-1626621341517-bbf3d9990a23'), featured: true, breaking: true, h: 3,
    title_hi: 'पिथौरागढ़ में साहसिक पर्यटन को बढ़ावा: सोर घाटी में पैराग्लाइडिंग महोत्सव की तैयारी',
    title_en: 'Boost for Adventure Tourism in Pithoragarh: Paragliding Festival Planned in Soar Valley',
    summary_hi: 'जिला प्रशासन ने सोर घाटी में पैराग्लाइडिंग महोत्सव के आयोजन की रूपरेखा तैयार की है, जिससे स्थानीय युवाओं को रोजगार मिलेगा।',
    summary_en: 'The district administration has drawn up plans for a paragliding festival in the Soar Valley, expected to create jobs for local youth.',
    content_hi: 'सोर घाटी की प्राकृतिक सुंदरता को देश-दुनिया तक पहुँचाने के लिए जिला प्रशासन पैराग्लाइडिंग महोत्सव आयोजित करेगा।\n\nस्थानीय युवाओं को पायलट प्रशिक्षण भी दिया जाएगा, जिससे होमस्टे और पर्यटन से जुड़े व्यवसायों को लाभ होगा।',
    content_en: 'To showcase the natural beauty of the Soar Valley, the district administration will organise a paragliding festival.\n\nLocal youth will also receive pilot training, benefiting homestays and tourism-related businesses.',
    tags: ['Pithoragarh', 'Tourism', 'Adventure'],
  },
  {
    slug: 'pithoragarh-district-hospital-new-icu-ward',
    category: 'pithoragarh', district: 'pithoragarh', image: img('photo-1519494026892-80bbd2d6fd0d'), h: 9,
    title_hi: 'पिथौरागढ़ जिला अस्पताल में नया आईसीयू वार्ड शुरू, सीमांत क्षेत्र के मरीजों को राहत',
    title_en: 'New ICU Ward Opens at Pithoragarh District Hospital, Relief for Border-Area Patients',
    summary_hi: 'अब गंभीर मरीजों को हल्द्वानी या दिल्ली रेफर करने की जरूरत कम होगी।',
    summary_en: 'Critically ill patients will now need fewer referrals to Haldwani or Delhi.',
    content_hi: 'जिला अस्पताल में 10 बेड का अत्याधुनिक आईसीयू वार्ड शुरू हो गया है।\n\nधारचूला, मुनस्यारी और बेरीनाग जैसे दूरस्थ क्षेत्रों के मरीजों को इससे बड़ी राहत मिलेगी।',
    content_en: 'A modern 10-bed ICU ward has started functioning at the district hospital.\n\nPatients from remote areas such as Dharchula, Munsiyari and Berinag will benefit the most.',
    tags: ['Health', 'Pithoragarh'],
  },
  {
    slug: 'munsiyari-snowfall-tourists-arrive',
    category: 'pithoragarh', district: 'pithoragarh', image: img('photo-1483664852095-d6cc6870702d'), h: 20,
    title_hi: 'मुनस्यारी में सीजन की पहली बर्फबारी, पर्यटकों की आमद बढ़ी',
    title_en: "Munsiyari Receives Season's First Snowfall, Tourist Arrivals Rise",
    summary_hi: 'पंचाचूली की चोटियों पर बर्फ की सफेद चादर बिछने से पर्यटन कारोबारियों के चेहरे खिल उठे।',
    summary_en: 'A blanket of snow on the Panchachuli peaks has brought cheer to local tourism businesses.',
    content_hi: 'मुनस्यारी और आसपास के ऊंचाई वाले इलाकों में सीजन की पहली बर्फबारी हुई है।\n\nप्रशासन ने वाहन चालकों से सावधानी बरतने की अपील की है।',
    content_en: 'Munsiyari and the surrounding high-altitude areas received the first snowfall of the season.\n\nThe administration has urged drivers to take extra care on mountain roads.',
    tags: ['Munsiyari', 'Weather'],
  },
  {
    slug: 'haridwar-ganga-ghats-cleanliness-drive',
    category: 'uttarakhand', district: 'haridwar', image: img('photo-1591018533273-d1d6d62a7b97'), h: 7,
    title_hi: 'हरिद्वार: गंगा घाटों पर विशेष स्वच्छता अभियान, हजारों स्वयंसेवक जुटे',
    title_en: 'Haridwar: Special Cleanliness Drive on Ganga Ghats Draws Thousands of Volunteers',
    summary_hi: 'हर की पैड़ी से लेकर आसपास के घाटों तक सफाई अभियान चलाया गया।',
    summary_en: 'The drive covered Har Ki Pauri and the surrounding ghats.',
    content_hi: 'हरिद्वार में गंगा घाटों पर विशेष स्वच्छता अभियान चलाया गया जिसमें हजारों स्वयंसेवकों ने भाग लिया।',
    content_en: 'A special cleanliness drive was held on the Ganga ghats in Haridwar with thousands of volunteers taking part.',
    tags: ['Haridwar', 'Ganga'],
  },
  {
    slug: 'nainital-lake-water-level-monitoring',
    category: 'uttarakhand', district: 'nainital', image: img('photo-1600011689032-8b628b8a8747'), h: 12,
    title_hi: 'नैनीताल झील के जलस्तर की निगरानी के लिए लगेंगे आधुनिक सेंसर',
    title_en: 'Modern Sensors to Monitor Water Level of Nainital Lake',
    summary_hi: 'झील संरक्षण के लिए प्रशासन ने वैज्ञानिक निगरानी व्यवस्था शुरू करने का फैसला किया है।',
    summary_en: 'The administration has decided to start scientific monitoring to protect the lake.',
    content_hi: 'नैनी झील के जलस्तर और गुणवत्ता की रियल-टाइम निगरानी के लिए सेंसर लगाए जाएंगे।',
    content_en: 'Sensors will be installed for real-time monitoring of the water level and quality of Naini Lake.',
    tags: ['Nainital', 'Environment'],
  },
  {
    slug: 'almora-bal-mithai-gi-tag-push',
    category: 'uttarakhand', district: 'almora', image: img('photo-1606313564200-e75d5e30476c'), h: 26,
    title_hi: 'अल्मोड़ा की बाल मिठाई को जीआई टैग दिलाने की कवायद तेज',
    title_en: "Efforts Intensify to Secure GI Tag for Almora's Bal Mithai",
    summary_hi: 'स्थानीय व्यापारियों और प्रशासन ने मिलकर आवेदन की प्रक्रिया आगे बढ़ाई।',
    summary_en: 'Local traders and the administration are jointly pushing the application forward.',
    content_hi: 'अल्मोड़ा की प्रसिद्ध बाल मिठाई को भौगोलिक संकेतक (जीआई) टैग दिलाने के प्रयास तेज हो गए हैं।',
    content_en: "Efforts to secure a Geographical Indication (GI) tag for Almora's famous Bal Mithai have gained momentum.",
    tags: ['Almora', 'GI Tag'],
  },
  {
    slug: 'chamoli-char-dham-road-work-review',
    category: 'uttarakhand', district: 'chamoli', image: img('photo-1626714485836-5a8b9a6c8b4f'), h: 30,
    title_hi: 'चमोली: बदरीनाथ हाईवे पर सड़क सुधार कार्यों की समीक्षा',
    title_en: 'Chamoli: Review of Road Improvement Works on Badrinath Highway',
    summary_hi: 'भूस्खलन संभावित क्षेत्रों में सुरक्षा उपायों को प्राथमिकता देने के निर्देश।',
    summary_en: 'Officials told to prioritise safety measures in landslide-prone stretches.',
    content_hi: 'जिलाधिकारी ने बदरीनाथ हाईवे पर चल रहे सड़क सुधार कार्यों की समीक्षा की।',
    content_en: 'The District Magistrate reviewed ongoing road improvement works on the Badrinath highway.',
    tags: ['Chamoli', 'Roads'],
  },
  {
    slug: 'national-digital-public-infrastructure-rural-india',
    category: 'national', image: img('photo-1532375810709-75b1da00537c'), featured: true, h: 4,
    title_hi: 'डिजिटल सेवाओं का विस्तार: ग्रामीण भारत तक पहुँच रही ऑनलाइन सरकारी सुविधाएँ',
    title_en: 'Digital Services Expand: Online Government Facilities Reach Rural India',
    summary_hi: 'देशभर में कॉमन सर्विस सेंटरों के माध्यम से गाँवों तक सरकारी सेवाएँ पहुँचाई जा रही हैं।',
    summary_en: 'Government services are reaching villages across the country through Common Service Centres.',
    content_hi: 'देश के ग्रामीण इलाकों में डिजिटल सेवाओं का तेजी से विस्तार हो रहा है।\n\nप्रमाण पत्र, पेंशन और बैंकिंग जैसी सुविधाएँ अब गाँव में ही उपलब्ध हैं।',
    content_en: 'Digital services are expanding rapidly in rural parts of the country.\n\nCertificates, pensions and banking services are now available in villages themselves.',
    tags: ['National', 'Digital India'],
  },
  {
    slug: 'national-monsoon-session-key-bills',
    category: 'national', image: img('photo-1555848962-6e79363ec58f'), h: 15,
    title_hi: 'संसद सत्र: कई अहम विधेयकों पर होगी चर्चा',
    title_en: 'Parliament Session: Several Key Bills Up for Discussion',
    summary_hi: 'सत्र के दौरान शिक्षा, स्वास्थ्य और कृषि से जुड़े विधेयक पेश किए जाने की संभावना।',
    summary_en: 'Bills related to education, health and agriculture are likely to be introduced.',
    content_hi: 'आगामी संसद सत्र में कई महत्वपूर्ण विधेयकों पर चर्चा होने की संभावना है।',
    content_en: 'Several important bills are likely to be discussed in the upcoming session of Parliament.',
    tags: ['Parliament', 'National'],
  },
  {
    slug: 'national-cricket-team-series-win',
    category: 'national', image: img('photo-1531415074968-036ba1b575da'), h: 22,
    title_hi: 'भारतीय क्रिकेट टीम ने सीरीज़ पर किया कब्जा, युवा खिलाड़ियों ने किया प्रभावित',
    title_en: 'Indian Cricket Team Clinches Series as Young Players Impress',
    summary_hi: 'हरफनमौला प्रदर्शन के दम पर टीम ने निर्णायक मुकाबला जीता।',
    summary_en: 'An all-round performance helped the team win the decider.',
    content_hi: 'भारतीय टीम ने शानदार प्रदर्शन करते हुए सीरीज़ अपने नाम की।',
    content_en: 'The Indian team put up a brilliant performance to win the series.',
    tags: ['Cricket', 'Sports'],
  },
  {
    slug: 'explainer-why-himalayan-glaciers-matter',
    category: 'explainer', image: img('photo-1464822759023-fed622ff2c3b'), featured: true, h: 10,
    title_hi: 'एक्सप्लेनर: हिमालय के ग्लेशियर क्यों हैं हमारे लिए इतने अहम?',
    title_en: 'Explainer: Why Do Himalayan Glaciers Matter So Much to Us?',
    summary_hi: 'नदियों, खेती और पेयजल से लेकर मौसम तक — जानिए ग्लेशियरों का महत्व।',
    summary_en: 'From rivers, farming and drinking water to weather — understand why glaciers matter.',
    content_hi: 'हिमालय के ग्लेशियर गंगा, यमुना और काली जैसी नदियों का स्रोत हैं।\n\nजलवायु परिवर्तन के कारण इनके पिघलने की दर बढ़ रही है, जिसका असर करोड़ों लोगों पर पड़ सकता है।',
    content_en: 'Himalayan glaciers feed rivers such as the Ganga, Yamuna and Kali.\n\nClimate change is increasing the rate at which they melt, which could affect hundreds of millions of people.',
    tags: ['Explainer', 'Climate'],
  },
  {
    slug: 'aapki-kalam-migration-from-hills',
    category: 'aapki-kalam', image: img('photo-1500530855697-b586d89ba3ee'), h: 36,
    title_hi: 'आपकी कलम: पलायन रुके तो पहाड़ फिर से मुस्कुराएंगे',
    title_en: 'Your Pen: If Migration Stops, the Hills Will Smile Again',
    summary_hi: 'एक पाठक की नजर से पहाड़ों से हो रहे पलायन और उसके समाधान।',
    summary_en: "A reader's view on migration from the hills and possible solutions.",
    content_hi: 'पहाड़ों के गाँव खाली हो रहे हैं। रोजगार, शिक्षा और स्वास्थ्य सुविधाएँ गाँव तक पहुँचें तो पलायन रुक सकता है।',
    content_en: 'Hill villages are emptying out. If jobs, education and healthcare reach the villages, migration can be stopped.',
    tags: ['Your Pen', 'Migration'],
  },
];

const SHOWS = [
  {
    slug: 'the-social-desk', sort: 1, image: img('photo-1557804506-669a67965ba0'),
    name_hi: 'द सोशल डेस्क', name_en: 'The Social Desk',
    tagline_hi: 'समाज के मुद्दे, जनता की आवाज़', tagline_en: 'Social issues, people\'s voices',
    description_hi: 'समाज से जुड़े मुद्दों, जनसरोकारों और आम लोगों की कहानियों पर विशेष कार्यक्रम।',
    description_en: 'A special programme on social issues, public concerns and the stories of ordinary people.',
  },
  {
    slug: 'wardat', sort: 2, image: img('photo-1453873531674-2151bcd01707'),
    name_hi: 'वारदात', name_en: 'Wardat',
    tagline_hi: 'अपराध की हर परत', tagline_en: 'Every layer of crime',
    description_hi: 'अपराध की बड़ी घटनाओं की पड़ताल और उनके पीछे की सच्चाई।',
    description_en: 'Investigations into major crimes and the truth behind them.',
  },
  {
    slug: 'siyasatnama', sort: 3, image: img('photo-1541872703-74c5e44368f9'),
    name_hi: 'सियासतनामा', name_en: 'Siyasatnama',
    tagline_hi: 'राजनीति का पूरा हिसाब', tagline_en: 'The full account of politics',
    description_hi: 'उत्तराखंड और देश की राजनीति का गहन विश्लेषण।',
    description_en: 'In-depth analysis of the politics of Uttarakhand and the nation.',
  },
  {
    slug: 'dewal', sort: 4, image: img('photo-1470770841072-f978cf4d019e'),
    name_hi: 'देवाल (लोक कहानियाँ)', name_en: 'Dewal (Folk Tales)',
    tagline_hi: 'पहाड़ की लोक कथाएँ', tagline_en: 'Folk tales of the hills',
    description_hi: 'कुमाऊँ और गढ़वाल की लोक कथाएँ, परंपराएँ और विरासत।',
    description_en: 'Folk tales, traditions and heritage of Kumaon and Garhwal.',
  },
];

const QUOTES = [
  { text_hi: 'उठो, जागो और तब तक मत रुको जब तक लक्ष्य प्राप्त न हो जाए।', text_en: 'Arise, awake, and stop not till the goal is reached.', author_hi: 'स्वामी विवेकानंद', author_en: 'Swami Vivekananda' },
  { text_hi: 'सपने देखो, सपने देखो, सपने देखो। सपने विचारों में बदलते हैं और विचार कर्म में।', text_en: 'Dream, dream, dream. Dreams transform into thoughts and thoughts result in action.', author_hi: 'डॉ. ए.पी.जे. अब्दुल कलाम', author_en: 'Dr. A.P.J. Abdul Kalam' },
  { text_hi: 'सिर्फ खड़े होकर पानी को देखते रहने से आप समुद्र पार नहीं कर सकते।', text_en: "You can't cross the sea merely by standing and staring at the water.", author_hi: 'रवीन्द्रनाथ टैगोर', author_en: 'Rabindranath Tagore' },
  { text_hi: 'बुरा जो देखन मैं चला, बुरा न मिलिया कोय। जो दिल खोजा आपना, मुझसे बुरा न कोय॥', text_en: 'I went looking for the wicked and found none; when I searched my own heart, I found none worse than me.', author_hi: 'संत कबीर', author_en: 'Sant Kabir' },
  { text_hi: 'सत्य किसी न्यायपूर्ण उद्देश्य को कभी हानि नहीं पहुँचाता।', text_en: 'Truth never damages a cause that is just.', author_hi: 'महात्मा गांधी', author_en: 'Mahatma Gandhi' },
];

async function isEmpty(db, table) {
  const rows = await db.query(`SELECT count(*)::int AS n FROM ${table}`);
  return rows[0].n === 0;
}

async function run(db) {
  if (await isEmpty(db, 'articles')) {
    for (const a of ARTICLES) {
      await db.query(
        `INSERT INTO articles (slug, title_hi, title_en, summary_hi, summary_en, content_hi, content_en,
           category, district, image_url, author_hi, author_en, tags, is_breaking, is_featured, views, published_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13::jsonb,$14,$15,$16,$17::timestamptz)
         ON CONFLICT (slug) DO NOTHING`,
        [a.slug, a.title_hi, a.title_en, a.summary_hi, a.summary_en, a.content_hi, a.content_en,
          a.category, a.district || null, a.image, DESK_HI, DESK_EN, JSON.stringify(a.tags || []),
          !!a.breaking, !!a.featured, 100 + Math.round(1000 / (a.h + 1)), hoursAgo(a.h)]
      );
    }
  }
  if (await isEmpty(db, 'breaking_news')) {
    const linked = await db.query(
      `SELECT id, title_hi, title_en FROM articles WHERE is_breaking = true ORDER BY published_at DESC LIMIT 3`
    );
    let order = 0;
    for (const a of linked) {
      await db.query(
        `INSERT INTO breaking_news (text_hi, text_en, article_id, sort_order) VALUES ($1,$2,$3,$4)`,
        [a.title_hi, a.title_en, a.id, order++]
      );
    }
  }
  if (await isEmpty(db, 'shows')) {
    for (const s of SHOWS) {
      await db.query(
        `INSERT INTO shows (slug, name_hi, name_en, tagline_hi, tagline_en, description_hi, description_en, image_url, sort_order)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) ON CONFLICT (slug) DO NOTHING`,
        [s.slug, s.name_hi, s.name_en, s.tagline_hi, s.tagline_en, s.description_hi, s.description_en, s.image, s.sort]
      );
    }
  }
  if (await isEmpty(db, 'quotes')) {
    for (const q of QUOTES) {
      await db.query(
        `INSERT INTO quotes (text_hi, text_en, author_hi, author_en) VALUES ($1,$2,$3,$4)`,
        [q.text_hi, q.text_en, q.author_hi, q.author_en]
      );
    }
  }
}

module.exports = { run, ARTICLES, SHOWS, QUOTES, DESK_HI, DESK_EN };
