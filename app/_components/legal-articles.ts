import type { LegalArticleReference } from './LegalHudPrimitives';

export const PRIVACY_ARTICLES: Record<string, LegalArticleReference> = {
  gdpr: {
    title: 'GDPR (General Data Protection Regulation)',
    content: `The General Data Protection Regulation (EU) 2016/679 is a regulation in EU law on data protection and privacy in the European Union and the European Economic Area. It also addresses the transfer of personal data outside the EU and EEA areas.

Key Principles (Article 5):
• Lawfulness, fairness and transparency
• Purpose limitation
• Data minimisation
• Accuracy
• Storage limitation
• Integrity and confidentiality
• Accountability

Rights of Data Subjects (Articles 15–22):
• Right to access (Art. 15)
• Right to rectification (Art. 16)
• Right to erasure / "right to be forgotten" (Art. 17)
• Right to restriction of processing (Art. 18)
• Right to data portability (Art. 20)
• Right to object (Art. 21)
• Rights related to automated decision-making and profiling (Art. 22)

Lawful Bases for Processing (Article 6):
• Consent of the data subject
• Performance of a contract
• Compliance with a legal obligation
• Protection of vital interests
• Performance of a task in the public interest
• Legitimate interests of the controller

Cross-Border Transfers (Chapter V):
• Adequacy decisions (Art. 45)
• Standard Contractual Clauses (Art. 46)
• Binding Corporate Rules (Art. 47)
• Derogations for specific situations (Art. 49)`,
    source: 'Regulation (EU) 2016/679 of the European Parliament and of the Council of 27 April 2016',
  },
  ccpa_cpra: {
    title: 'CCPA + CPRA (California Consumer Privacy Act as amended by the CPRA)',
    content: `The California Consumer Privacy Act of 2018 (CCPA), as substantially amended by the California Privacy Rights Act of 2020 (CPRA, effective January 1, 2023), grants California residents comprehensive privacy rights.

Consumer Rights under CCPA/CPRA:
• Right to Know / Access (§ 1798.100, § 1798.110): Know what personal information is collected, used, shared, or sold, and request access to specific pieces of PI
• Right to Delete (§ 1798.105): Request deletion of personal information collected, with limited exceptions
• Right to Correct (§ 1798.106 — CPRA addition): Request that a business correct inaccurate personal information
• Right to Opt-Out of Sale/Sharing (§ 1798.120): Direct a business to stop selling or sharing personal information, including cross-context behavioral advertising
• Right to Limit Use of Sensitive Personal Information (§ 1798.121 — CPRA addition): Limit a business's use of sensitive PI to what is necessary to perform the services
• Right to Non-Discrimination (§ 1798.125): Cannot be denied goods or services, charged different prices, or provided a different quality for exercising privacy rights

Categories of Personal Information (§ 1798.140(v)):
A. Identifiers (name, email, IP address)
B. Customer records (billing address, phone, payment metadata)
C. Protected classifications (optional profile fields)
D. Commercial information (subscription & purchase history)
E. Biometric information
F. Internet activity (browsing, session & feature activity)
G. Geolocation data (approximate IP-derived location)
H. Audio, electronic, visual information
I. Professional or employment information
J. Education information
K. Inferences drawn from the above
L. Sensitive personal information (CPRA addition)

CPRA Enhancements (eff. Jan 1, 2023):
• Created the California Privacy Protection Agency (CPPA)
• Eliminated the automatic 30-day cure period for violations
• Expanded definition of "sharing" to include cross-context behavioral advertising
• Introduced "sensitive personal information" category
• Established data minimization and purpose limitation principles`,
    source: 'California Civil Code §§ 1798.100–1798.199.100 (as amended by Proposition 24, CPRA 2020)',
  },
  calOppa: {
    title: 'CalOPPA (California Online Privacy Protection Act)',
    content: `The California Online Privacy Protection Act (CalOPPA), Cal. Bus. & Prof. Code §§ 22575–22579, requires commercial websites and online services to post a clear and conspicuous privacy policy.

CalOPPA Requirements:
• Conspicuously post a privacy policy on the website
• Identify the categories of personally identifiable information (PII) collected
• Identify the categories of third parties with whom PII may be shared
• Describe the process for notifying users of material changes to the policy
• Identify the effective date of the policy
• Disclose how the operator responds to "Do Not Track" (DNT) browser signals
• Disclose whether third parties may collect PII about individual consumers' online activities over time and across different websites

Do Not Track (DNT) Disclosure:
CalOPPA requires operators to state:
(a) Whether the service honors DNT signals, and
(b) Whether third parties can collect PII about users' online activities across different sites.`,
    source: 'California Business and Professions Code §§ 22575–22579 (CalOPPA)',
  },
  coppa: {
    title: "COPPA (Children's Online Privacy Protection Act)",
    content: `The Children's Online Privacy Protection Act (COPPA) is a United States federal law designed to protect the privacy of children under 13 years of age.

Key Requirements:
• Obtain verifiable parental consent before collecting personal information from children under 13
• Provide clear and transparent privacy policies
• Limit collection to what is strictly necessary
• Protect confidentiality, security, and integrity of information
• Delete information when no longer needed

My Mickey AI Compliance:
My Mickey AI (operated by Digital Friend Zone) does not knowingly collect personal information from children under 13 (or under the applicable digital consent age in your jurisdiction). Account creation and paid subscriptions are intended for users 18 years and older.`,
    source: '15 U.S.C. §§ 6501–6506',
  },
  pipeda: {
    title: 'PIPEDA (Personal Information Protection and Electronic Documents Act)',
    content: `Canada's federal private-sector privacy law. PIPEDA sets out ground rules for how organizations must handle personal information in the course of commercial activity.

10 Fair Information Principles:
1. Accountability
2. Identifying Purposes
3. Consent
4. Limiting Collection
5. Limiting Use, Disclosure, and Retention
6. Accuracy
7. Safeguards
8. Openness
9. Individual Access
10. Challenging Compliance

Key Rights:
• Right to access personal information held by an organization
• Right to challenge accuracy and completeness
• Right to withdraw consent (subject to legal or contractual restrictions)
• Right to complain to the Office of the Privacy Commissioner of Canada`,
    source: 'S.C. 2000, c. 5 (Personal Information Protection and Electronic Documents Act)',
  },
  pdpa_thailand: {
    title: 'PDPA Thailand (Personal Data Protection Act B.E. 2562)',
    content: `Thailand's Personal Data Protection Act B.E. 2562 (2019), effective June 1, 2022, is Thailand's comprehensive data protection law modeled on the GDPR.

Key Principles:
• Lawfulness and fairness of collection
• Purpose limitation — collect only for stated purposes
• Data minimisation — collect only what is necessary
• Accuracy, storage limitation, security, and accountability

Lawful Bases for Processing (Section 24):
• Consent of the data subject
• Research or statistical purposes (with safeguards)
• Performance of a contract
• Vital interests of the data subject
• Compliance with a legal obligation
• Legitimate interests (proportionality test required)
• Public interest or official authority

Data Subject Rights (Sections 30–42):
• Right to access (Sec. 30) & data portability (Sec. 31)
• Right to object to processing (Sec. 32)
• Right to erasure / destruction (Sec. 33)
• Right to restrict processing (Sec. 34) & rectification (Sec. 36)
• Right to withdraw consent (Sec. 19)
• Right to lodge a complaint with the PDPC (Sec. 73)

Cross-Border Transfers (Section 28):
• Adequate protection standard in destination country, Binding Corporate Rules, consent, or contract performance necessity.

Supervisory Authority:
Personal Data Protection Committee (PDPC) — administrative fines up to 5,000,000 THB, plus civil and criminal remedies where applicable.`,
    source: 'Personal Data Protection Act B.E. 2562 (2019), Thailand Government Gazette, Vol. 136, Part 69 Kor',
  },
  pdpa_singapore: {
    title: 'PDPA Singapore (Personal Data Protection Act 2012)',
    content: `Singapore's Personal Data Protection Act 2012 (No. 26 of 2012), along with its 2020 amendments, governs the collection, use, disclosure, and care of personal data in Singapore.

Core Data Protection Obligations:
• Consent Obligation & Purpose Limitation Obligation
• Notification Obligation & Access/Correction Obligation
• Accuracy Obligation & Protection Obligation
• Retention Limitation & Transfer Limitation Obligations
• Data Breach Notification Obligation (2020 amendment)
• Accountability Obligation

Data Subject Rights:
• Right to access and correct personal data
• Right to withdraw consent (with reasonable notice)
• Right to data portability (2020 amendment)

Do Not Call (DNC) Registry:
Organizations must respect Singapore's national DNC Registry before sending marketing calls, SMS/MMS, or fax messages.

Supervisory Authority:
Personal Data Protection Commission (PDPC) — financial penalties up to SGD 1,000,000 or 10% of annual turnover in Singapore (whichever is higher).`,
    source: 'Personal Data Protection Act 2012 (No. 26 of 2012), as amended by the PDPA (Amendment) Act 2020 (No. 40 of 2020)',
  },
  uae_pdpl: {
    title: 'UAE PDPL (Federal Decree-Law No. 45 of 2021 on the Protection of Personal Data)',
    content: `The United Arab Emirates Federal Decree-Law No. 45 of 2021, effective January 2, 2022, is the UAE's comprehensive federal data protection law.

Key Principles:
• Lawfulness, fairness, and transparency
• Purpose limitation and data minimisation
• Accuracy, storage limitation, integrity, and confidentiality

Lawful Bases for Processing (Article 4):
• Consent of the data subject
• Necessary for the performance of a contract
• Compliance with legal obligations under UAE law
• Protection of public interest or legitimate interests of the data controller

Data Subject Rights (Articles 13–18):
• Right to be informed (Art. 13) & right to access (Art. 14)
• Right to data portability (Art. 15)
• Right to object to automated decision-making and profiling (Art. 16)
• Right to correct or erase personal data (Art. 17)
• Right to restrict or stop processing (Art. 18)
• Right to withdraw consent at any time

Cross-Border Transfers (Article 22):
• Transfers permitted to adequate jurisdictions, via approved Standard Contractual Clauses, explicit consent, or contract/legal necessity.

Supervisory Authority:
UAE Data Office, established under the Executive Regulations.`,
    source: 'Federal Decree-Law No. 45 of 2021 on the Protection of Personal Data, United Arab Emirates',
  },
};

export const TERMS_ARTICLES: Record<string, LegalArticleReference> = {
  dmca: {
    title: 'DMCA (Digital Millennium Copyright Act)',
    content: `The Digital Millennium Copyright Act (DMCA) is a United States copyright law implementing two 1996 treaties of the World Intellectual Property Organization (WIPO).

Key Provisions:
• Safe harbor provisions for online service providers
• Notice and takedown procedures for copyright infringement
• Anti-circumvention provisions
• Protection for technological measures

Notice Requirements:
To file a DMCA takedown notice, you must provide:
• Physical or electronic signature of the copyright owner or authorized agent
• Identification of the copyrighted work claimed to have been infringed
• Identification of the allegedly infringing material and its location
• Contact information (name, address, email, phone)
• A statement of good-faith belief that use is not authorized
• A statement of accuracy under penalty of perjury

My Mickey AI Compliance:
We respond to valid DMCA notices sent to dmca@mymickey.ai within 24–48 hours and enforce a repeat infringer policy.`,
    source: '17 U.S.C. § 512',
  },
  liability: {
    title: 'Limitation of Liability — Section 230',
    content: `Section 230 of the Communications Decency Act provides legal protections for providers and users of interactive computer services regarding content supplied by third parties or directed by users.

Key Principles:
• "No provider or user of an interactive computer service shall be treated as the publisher or speaker of any information provided by another information content provider."
• Covers user-submitted content, third-party sources, and good-faith content moderation decisions.

Statutory Exceptions:
• Federal criminal law
• Intellectual property law
• Communications privacy law`,
    source: '47 U.S.C. § 230',
  },
  arbitration: {
    title: 'Arbitration and Class Action Waiver',
    content: `Arbitration is a method of dispute resolution where parties agree to resolve disputes outside of court through a neutral third-party arbitrator.

Key Aspects:
• Binding decision rendered by an independent arbitrator
• Limited grounds for judicial appeal
• Typically faster and more streamlined than court litigation
• Confidential proceedings

Class Action Waiver:
Parties agree to resolve disputes on an individual basis and waive the right to participate in class actions or collective proceedings, to the fullest extent permitted by applicable law.

Enforceability & Opt-Out:
The Federal Arbitration Act (FAA) generally enforces arbitration agreements, though mandatory local consumer or data protection laws may apply in certain jurisdictions. You may opt out of binding arbitration within 30 days of first accepting these Terms by sending written notice to legal@mymickey.ai.`,
    source: '9 U.S.C. §§ 1–16 (Federal Arbitration Act)',
  },
};

export const COOKIE_ARTICLES: Record<string, LegalArticleReference> = {
  ePrivacy: {
    title: 'ePrivacy Directive (EU Cookie Law)',
    content: `The ePrivacy Directive (2002/58/EC), commonly known as the "Cookie Law," regulates cookies and similar client-side storage technologies in the European Union.

Key Requirements:
• Prior informed consent is required before placing non-essential cookies
• Clear and comprehensive disclosure of cookie purposes and duration
• Users must be able to refuse or withdraw consent easily
• Consent must be freely given, specific, informed, and unambiguous

Cookie Categories:
1. Strictly Necessary: No consent required (essential for authentication, security, and core site operation)
2. Performance / Analytics: Consent required (first-party session and usage insights)
3. Functional: Consent required (remembering UI preferences, personas, and voice settings)
4. Targeting / Advertising: Consent required (My Mickey AI does NOT use third-party advertising cookies)

Enforcement:
Non-compliance can result in fines up to €20 million or 4% of global annual turnover under GDPR enforcement.`,
    source: 'Directive 2002/58/EC (as amended by Directive 2009/136/EC)',
  },
  ccpaOptOut: {
    title: 'CCPA / CPRA Cookie & Tracking Rights',
    content: `The California Consumer Privacy Act (CCPA), as amended by the CPRA, provides specific transparency and opt-out rights regarding cookies and tracking technologies.

Consumer Rights:
• Right to know what personal information is collected via cookies or local storage
• Right to know whether personal information is sold or shared (My Mickey AI does NOT sell or share personal information)
• Right to opt out of non-essential tracking and honor Global Privacy Control (GPC) signals
• Right to non-discrimination for exercising privacy rights

Enforcement:
The California Privacy Protection Agency (CPPA) may impose administrative fines of up to $7,500 per intentional violation.`,
    source: 'California Civil Code § 1798.100 et seq.',
  },
};
