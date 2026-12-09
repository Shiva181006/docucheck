/**
 * Static bilingual (English & Hindi) fallback explanations per issue code.
 * Used whenever Gemini AI is unavailable, rate-limited, or returns invalid output,
 * ensuring the verification report always loads with actionable fix guidance.
 */

const AUTHORITY_DISCLAIMER = {
  en: 'Note: Exact rules vary by portal and issuing authority—please confirm with the concerned authority before submission. This is general guidance, not legal advice.',
  hi: 'नोट: पोर्टल और जारीकर्ता प्राधिकरण के अनुसार नियम अलग-अलग हो सकते हैं—जमा करने से पहले संबंधित प्राधिकरण से पुष्टि करें। यह केवल सामान्य मार्गदर्शन है, कानूनी सलाह नहीं।',
};

const FALLBACK_BY_CODE = {
  NAME_MISMATCH: {
    en: {
      explanation: 'The person name differs significantly across the uploaded documents.',
      whyItCausesRejection:
        'Automated KYC and scholarship scrutiny portals reject applications when identity documents and academic records do not appear to belong to the same individual.',
      fixSteps: [
        'Check which document has the spelling error relative to your 10th marksheet or Aadhaar card.',
        'Apply for a name correction at an Aadhaar Seva Kendra (for Aadhaar) or through your school/board (for marksheets).',
        'If correction takes longer than the portal deadline, check whether a notarized name-variation / "one and the same person" affidavit is accepted.',
        AUTHORITY_DISCLAIMER.en,
      ],
    },
    hi: {
      explanation: 'अपलोड किए गए दस्तावेज़ों में व्यक्ति का नाम काफी अलग दिखाई दे रहा है।',
      whyItCausesRejection:
        'जब पहचान पत्र और शैक्षणिक प्रमाणपत्रों में नाम मेल नहीं खाते, तो छात्रवृत्ति और ई-केवाईसी पोर्टल आवेदन को अस्वीकार कर देते हैं।',
      fixSteps: [
        'जांचें कि 10वीं की मार्कशीट या आधार कार्ड की तुलना में किस दस्तावेज़ में वर्तनी की गलती है।',
        'आधार के लिए आधार सेवा केंद्र पर या मार्कशीट के लिए अपने स्कूल/बोर्ड के माध्यम से नाम सुधार के लिए आवेदन करें।',
        'यदि सुधार में समय लग रहा है, तो जांचें कि क्या नाम-समानता का नोटरीकृत हलफनामा (Affidavit) मान्य है।',
        AUTHORITY_DISCLAIMER.hi,
      ],
    },
  },

  NAME_PARTIAL: {
    en: {
      explanation:
        'Names partially match across documents, with differences in initials, middle name, spacing, word order, or minor spelling.',
      whyItCausesRejection:
        'Strict string-matching portals and DBT/Aadhaar seeding checks often flag initial abbreviations or missing middle names as mismatches.',
      fixSteps: [
        'Compare your Aadhaar name with your 10th marksheet and bank/application form—both should match your portal profile exactly.',
        'Update initials or spacing on Aadhaar or supporting certificates so all documents use the same full name format.',
        'Keep a name-variation affidavit ready if the portal asks for clarification during physical verification.',
        AUTHORITY_DISCLAIMER.en,
      ],
    },
    hi: {
      explanation:
        'दस्तावेज़ों में नाम आंशिक रूप से मेल खाते हैं, लेकिन इनिशियल, मध्य नाम, स्पेस, क्रम या छोटी वर्तनी का अंतर है।',
      whyItCausesRejection:
        'कई सरकारी पोर्टल और आधार-डीबीटी जांच इनिशियल या मध्य नाम के अंतर को भी नाम की असंगति मानकर आवेदन रोक देते हैं।',
      fixSteps: [
        'आधार और 10वीं की मार्कशीट में नाम के पूरे प्रारूप का मिलान करें ताकि आवेदन फॉर्म से पूरी तरह मेल हो।',
        'जहां संभव हो, आधार या प्रमाणपत्र में इनिशियल/स्पेस को एकसमान करवाएं।',
        'सत्यापन के समय यदि आवश्यकता हो, तो नाम-भिन्नता हलफनामा (Name Variation Affidavit) तैयार रखें।',
        AUTHORITY_DISCLAIMER.hi,
      ],
    },
  },

  DOB_DAY_MONTH_SWAP: {
    en: {
      explanation:
        'The day and month in the Date of Birth appear swapped across documents (for example DD/MM vs MM/DD).',
      whyItCausesRejection:
        'Date of Birth is a primary identity and age-eligibility key; swapped day/month values cause instant automated rejection.',
      fixSteps: [
        'Verify the true Date of Birth against your 10th board marksheet or birth certificate.',
        'Request a DOB correction on whichever document has the swapped day and month (such as Aadhaar update with a valid DOB proof).',
        'Wait for the updated document before submitting on the application portal.',
        AUTHORITY_DISCLAIMER.en,
      ],
    },
    hi: {
      explanation:
        'दस्तावेज़ों में जन्मतिथि के दिन और महीने आपस में बदले हुए प्रतीत होते हैं (जैसे DD/MM और MM/DD का अंतर)।',
      whyItCausesRejection:
        'जन्मतिथि पहचान और आयु पात्रता की मुख्य शर्त होती है; दिन और महीना बदलने पर आवेदन तुरंत अस्वीकार हो सकता है।',
      fixSteps: [
        'अपनी 10वीं की मार्कशीट या जन्म प्रमाणपत्र से सही जन्मतिथि की पुष्टि करें।',
        'जिस दस्तावेज़ में दिन और महीना उलटे हैं (जैसे आधार), उसमें वैध प्रमाण के साथ जन्मतिथि सुधार करवाएं।',
        'पोर्टल पर आवेदन जमा करने से पहले अपडेटेड दस्तावेज़ प्राप्त कर लें।',
        AUTHORITY_DISCLAIMER.hi,
      ],
    },
  },

  DOB_DIFFERENT_YEAR: {
    en: {
      explanation: 'The birth year differs between your verified documents.',
      whyItCausesRejection:
        'A mismatch in birth year triggers fraud/identity checks and breaks age-limit eligibility verification.',
      fixSteps: [
        'Use your Class 10 board marksheet or municipal birth certificate as the canonical birth year reference.',
        'Submit a DOB correction request for the mismatched document (for example Aadhaar demographic update or board certificate correction).',
        'If a board correction is required, contact your school or regional examination board office early.',
        AUTHORITY_DISCLAIMER.en,
      ],
    },
    hi: {
      explanation: 'आपके सत्यापित दस्तावेज़ों में जन्म के वर्ष अलग-अलग हैं।',
      whyItCausesRejection:
        'जन्म वर्ष में अंतर होने पर आयु-सीमा और पहचान सत्यापन विफल हो जाता है और आवेदन अस्वीकार कर दिया जाता है।',
      fixSteps: [
        'सही जन्म वर्ष के लिए 10वीं की मार्कशीट या जन्म प्रमाणपत्र को मुख्य आधार मानें।',
        'जिस दस्तावेज़ में वर्ष गलत है (जैसे आधार या बोर्ड प्रमाणपत्र), उसमें सुधार के लिए आवेदन करें।',
        'बोर्ड प्रमाणपत्र में सुधार के लिए अपने स्कूल या क्षेत्रीय बोर्ड कार्यालय से संपर्क करें।',
        AUTHORITY_DISCLAIMER.hi,
      ],
    },
  },

  DOB_MISMATCH: {
    en: {
      explanation: 'The Date of Birth does not match across your verified documents.',
      whyItCausesRejection:
        'Applications with conflicting Dates of Birth across identity and educational records are routinely rejected during verification.',
      fixSteps: [
        'Confirm your exact Date of Birth on your Class 10 certificate or birth certificate.',
        'Correct the mismatched document at the relevant issuing office (such as Aadhaar center or school board) before applying.',
        AUTHORITY_DISCLAIMER.en,
      ],
    },
    hi: {
      explanation: 'आपके सत्यापित दस्तावेज़ों में जन्मतिथि मेल नहीं खाती है।',
      whyItCausesRejection:
        'पहचान और शैक्षणिक दस्तावेज़ों में अलग-अलग जन्मतिथि होने पर जांच के दौरान आवेदन रद्द कर दिया जाता है।',
      fixSteps: [
        '10वीं के प्रमाणपत्र या जन्म प्रमाणपत्र से अपनी सही जन्मतिथि की जांच करें।',
        'आवेदन से पहले गलत जन्मतिथि वाले दस्तावेज़ को संबंधित कार्यालय (जैसे आधार केंद्र या शिक्षा बोर्ड) से ठीक करवाएं।',
        AUTHORITY_DISCLAIMER.hi,
      ],
    },
  },

  MISSING_REQUIRED_DOC: {
    en: {
      explanation: 'A mandatory document required for this application category has not been uploaded.',
      whyItCausesRejection:
        'Portals reject incomplete submissions or disqualify candidates during document scrutiny when mandatory enclosures are absent.',
      fixSteps: [
        'Obtain or locate the missing required document from the concerned issuing authority.',
        'Upload a clear, readable JPG, PNG, or PDF scan in the corresponding slot and confirm its extracted details.',
        AUTHORITY_DISCLAIMER.en,
      ],
    },
    hi: {
      explanation: 'इस आवेदन श्रेणी के लिए आवश्यक एक अनिवार्य दस्तावेज़ अभी अपलोड नहीं किया गया है।',
      whyItCausesRejection:
        'अनिवार्य दस्तावेज़ न होने पर आवेदन अधूरा माना जाता है और जांच के समय अस्वीकार हो सकता है।',
      fixSteps: [
        'संबंधित प्राधिकरण से आवश्यक दस्तावेज़ प्राप्त करें या उसकी स्पष्ट प्रति तैयार करें।',
        'संबंधित स्लॉट में स्पष्ट JPG, PNG या PDF स्कैन अपलोड करें और विवरण सत्यापित करें।',
        AUTHORITY_DISCLAIMER.hi,
      ],
    },
  },

  DOC_EXPIRED: {
    en: {
      explanation: 'A time-bound certificate (such as an Income Certificate) has passed its validity window.',
      whyItCausesRejection:
        'Scholarships and fee-waiver schemes reject expired income certificates because current financial eligibility cannot be established.',
      fixSteps: [
        'Apply for a fresh Income Certificate through your state e-District portal or Tehsildar/Revenue office.',
        'Upload the newly issued certificate and confirm its updated issue date before submitting your application.',
        AUTHORITY_DISCLAIMER.en,
      ],
    },
    hi: {
      explanation: 'एक समय-सीमित प्रमाणपत्र (जैसे आय प्रमाणपत्र) की वैधता अवधि समाप्त हो चुकी है।',
      whyItCausesRejection:
        'छात्रवृत्ति और शुल्क छूट योजनाओं में समय-सीमा समाप्त आय प्रमाणपत्र अमान्य माना जाता है और आवेदन रद्द हो सकता है।',
      fixSteps: [
        'अपने राज्य के ई-डिस्ट्रिक्ट पोर्टल या तहसीलदार/राजस्व कार्यालय से नया आय प्रमाणपत्र बनवाएं।',
        'नया प्रमाणपत्र अपलोड करें और आवेदन जमा करने से पहले उसकी नई जारी तिथि सत्यापित करें।',
        AUTHORITY_DISCLAIMER.hi,
      ],
    },
  },

  INVALID_ISSUE_DATE: {
    en: {
      explanation:
        'The certificate issue date is missing, unreadable, or appears to be in the future, so validity cannot be verified.',
      whyItCausesRejection:
        'Reviewers cannot confirm whether a time-limited certificate is currently valid without a clear issue date.',
      fixSteps: [
        'Check the printed issue date on the original certificate scan.',
        'Open the Review & Confirm modal for that document, enter the exact issue date (YYYY-MM-DD), and save.',
        'If the printed date is smudged or missing, upload a clearer scan or obtain a legible copy from the issuing office.',
        AUTHORITY_DISCLAIMER.en,
      ],
    },
    hi: {
      explanation:
        'प्रमाणपत्र की जारी तिथि गायब, अस्पष्ट या भविष्य की प्रतीत होती है, जिससे वैधता की पुष्टि नहीं हो सकी।',
      whyItCausesRejection:
        'स्पष्ट जारी तिथि के बिना सत्यापन अधिकारी यह नहीं जांच पाते कि प्रमाणपत्र वर्तमान में वैध है या नहीं।',
      fixSteps: [
        'मूल प्रमाणपत्र पर छपी जारी तिथि को ध्यान से देखें।',
        'दस्तावेज़ के रिव्यू मॉडल को खोलकर सही जारी तिथि (YYYY-MM-DD) दर्ज करें और सेव करें।',
        'यदि तिथि धुंधली या कटी हुई है, तो स्पष्ट स्कैन अपलोड करें या जारीकर्ता कार्यालय से साफ प्रति प्राप्त करें।',
        AUTHORITY_DISCLAIMER.hi,
      ],
    },
  },

  UNVERIFIED_DOCS_SKIPPED: {
    en: {
      explanation:
        'One or more uploaded text documents have not been extracted and confirmed by you yet, so they were excluded from cross-checks.',
      whyItCausesRejection:
        'Unchecked documents can hide spelling, DOB, or expiry errors that cause rejection after you submit.',
      fixSteps: [
        'Click "Extract details" on each pending text document card.',
        'Review the highlighted fields against the original scan and click "Confirm & Mark Verified", then re-run the check.',
        AUTHORITY_DISCLAIMER.en,
      ],
    },
    hi: {
      explanation:
        'एक या अधिक अपलोड किए गए दस्तावेज़ों का विवरण अभी आपने सत्यापित नहीं किया है, इसलिए उन्हें जांच में शामिल नहीं किया गया।',
      whyItCausesRejection:
        'बिना जांचे गए दस्तावेज़ों में नाम, जन्मतिथि या वैधता की त्रुटियां छिपी रह सकती हैं, जो आवेदन अस्वीकार करा सकती हैं।',
      fixSteps: [
        'प्रत्येक लंबित दस्तावेज़ कार्ड पर "Extract details" पर क्लिक करें।',
        'मूल स्कैन से मिलान करके विवरण को "Confirm & Mark Verified" करें और फिर से जांच चलाएं।',
        AUTHORITY_DISCLAIMER.hi,
      ],
    },
  },

  EXACT_MATCH: {
    en: {
      explanation: 'All verified documents match consistently for this field.',
      whyItCausesRejection: 'No rejection risk detected for this field across the verified documents.',
      fixSteps: [
        'No action needed for this field—keep your verified scans ready for upload on the target portal.',
        AUTHORITY_DISCLAIMER.en,
      ],
    },
    hi: {
      explanation: 'सभी सत्यापित दस्तावेज़ों में यह विवरण पूरी तरह मेल खाता है।',
      whyItCausesRejection: 'सत्यापित दस्तावेज़ों में इस विवरण के कारण अस्वीकृति का कोई जोखिम नहीं है।',
      fixSteps: [
        'इस विवरण के लिए किसी सुधार की आवश्यकता नहीं है—पोर्टल पर अपलोड के लिए सत्यापित स्कैन तैयार रखें।',
        AUTHORITY_DISCLAIMER.hi,
      ],
    },
  },

  VALID_DOCUMENT: {
    en: {
      explanation: 'This time-bound certificate is within its valid period.',
      whyItCausesRejection: 'No expiry-related rejection risk detected based on the verified issue date.',
      fixSteps: [
        'Ensure the certificate remains valid until the final submission and verification date of your target portal.',
        AUTHORITY_DISCLAIMER.en,
      ],
    },
    hi: {
      explanation: 'यह समय-सीमित प्रमाणपत्र अपनी वैध अवधि के भीतर है।',
      whyItCausesRejection: 'सत्यापित जारी तिथि के आधार पर समाप्ति से जुड़ा कोई जोखिम नहीं है।',
      fixSteps: [
        'सुनिश्चित करें कि पोर्टल पर अंतिम जमा और सत्यापन तिथि तक यह प्रमाणपत्र वैध बना रहे।',
        AUTHORITY_DISCLAIMER.hi,
      ],
    },
  },
};

const DEFAULT_FALLBACK = {
  en: {
    explanation: 'An inconsistency or missing requirement was detected during verification.',
    whyItCausesRejection:
      'Government portals routinely reject applications when required documents are missing, expired, or inconsistent.',
    fixSteps: [
      'Review the affected document(s) and confirm that all printed details match your official identity and academic records.',
      'Apply for correction or renewal at the relevant issuing office before submitting.',
      AUTHORITY_DISCLAIMER.en,
    ],
  },
  hi: {
    explanation: 'दस्तावेज़ सत्यापन के दौरान एक असंगति या कमी पाई गई है।',
    whyItCausesRejection:
      'आवश्यक दस्तावेज़ न होने, समय-सीमा समाप्त होने या विवरण मेल न खाने पर सरकारी पोर्टल आवेदन अस्वीकार कर देते हैं।',
    fixSteps: [
      'प्रभावित दस्तावेज़ों की जांच करें और सुनिश्चित करें कि सभी विवरण आपके पहचान एवं शैक्षणिक रिकॉर्ड से मेल खाते हैं।',
      'आवेदन जमा करने से पहले संबंधित कार्यालय से सुधार या नवीनीकरण करवाएं।',
      AUTHORITY_DISCLAIMER.hi,
    ],
  },
};

function getFallbackExplanation(code, language = 'en') {
  const lang = language === 'hi' ? 'hi' : 'en';
  const entry = FALLBACK_BY_CODE[code]?.[lang] || DEFAULT_FALLBACK[lang];
  return {
    explanation: entry.explanation,
    whyItCausesRejection: entry.whyItCausesRejection,
    fixSteps: [...entry.fixSteps],
  };
}

module.exports = {
  AUTHORITY_DISCLAIMER,
  FALLBACK_BY_CODE,
  getFallbackExplanation,
};
