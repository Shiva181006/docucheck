/**
 * EXAMPLE portal specifications for photo and signature uploads.
 * IMPORTANT: Every Indian government portal (NSP, UPSC, SSC, Passport Seva, State portals)
 * sets its own exact pixel dimensions and file size limits. These are configurable EXAMPLE
 * defaults only—always verify the target portal's current official instructions.
 */

const PORTAL_SPEC_PROFILES = {
  scholarship: {
    label: 'Scholarship Portal (Example)',
    isExample: true,
    note: 'Example specification only. Actual dimensions and KB limits vary by state/central scholarship portal.',
    photo: {
      width: 200,
      height: 230,
      maxKb: 50,
      format: 'jpeg',
      allowedFormats: ['jpeg', 'jpg'],
    },
    signature: {
      width: 140,
      height: 60,
      maxKb: 30,
      format: 'jpeg',
      allowedFormats: ['jpeg', 'jpg'],
    },
  },
  exam: {
    label: 'Competitive Exam Portal (Example)',
    isExample: true,
    note: 'Example specification only. Check your exam notification (UPSC/SSC/NTA/State) before uploading.',
    photo: {
      width: 200,
      height: 230,
      maxKb: 50,
      format: 'jpeg',
      allowedFormats: ['jpeg', 'jpg'],
    },
    signature: {
      width: 140,
      height: 60,
      maxKb: 30,
      format: 'jpeg',
      allowedFormats: ['jpeg', 'jpg'],
    },
  },
  passport: {
    label: 'Passport Seva (Example)',
    isExample: true,
    note: 'Example specification only. Confirm current Passport Seva portal upload dimensions before submission.',
    photo: {
      width: 350,
      height: 350,
      maxKb: 100,
      format: 'jpeg',
      allowedFormats: ['jpeg', 'jpg'],
    },
    signature: {
      width: 200,
      height: 80,
      maxKb: 50,
      format: 'jpeg',
      allowedFormats: ['jpeg', 'jpg'],
    },
  },
  kyc: {
    label: 'KYC / Banking Portal (Example)',
    isExample: true,
    note: 'Example specification only. Confirm exact upload rules with your bank or KYC provider.',
    photo: {
      width: 200,
      height: 230,
      maxKb: 50,
      format: 'jpeg',
      allowedFormats: ['jpeg', 'jpg'],
    },
    signature: {
      width: 140,
      height: 60,
      maxKb: 30,
      format: 'jpeg',
      allowedFormats: ['jpeg', 'jpg'],
    },
  },
};

const SPEC_PROFILE_NAMES = Object.keys(PORTAL_SPEC_PROFILES);

function getPortalSpec(profile, docType) {
  const resolvedProfile = PORTAL_SPEC_PROFILES[profile] ? profile : 'scholarship';
  const profileConfig = PORTAL_SPEC_PROFILES[resolvedProfile];
  const spec = profileConfig[docType];

  if (!spec) {
    return null;
  }

  return {
    profile: resolvedProfile,
    label: profileConfig.label,
    isExample: profileConfig.isExample,
    note: profileConfig.note,
    spec,
  };
}

module.exports = {
  PORTAL_SPEC_PROFILES,
  SPEC_PROFILE_NAMES,
  getPortalSpec,
};
