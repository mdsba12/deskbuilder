// Sample letters, one per letter type. Text in [brackets] is for the writer to replace.
const SAMPLE_BASE = {
  sender: '[Your name]\n[Street address]\n[City, Postcode]\n[Country]',
  date: '[Day Month Year]',
  recipient: '[Recipient name]\n[Title]\n[Organisation]\n[Street address]\n[City, Postcode]',
  subject: '',
  greeting: 'Dear [Name],',
  paras: [],
  closing: 'Yours sincerely,',
  signature: '[Your name]\n[Title, if relevant]',
  enclosure: ''
};

const SAMPLES = {
  formal: {
    subject: 'Request for a copy of my employment verification letter',
    recipient: '[Recipient name]\nHuman Resources Manager\n[Company name]\n[Street address]\n[City, Postcode]',
    greeting: 'Dear Mr. [Surname],',
    paras: [
      'I am writing to request a copy of my employment verification letter. I need it for [purpose], and my last working day with your company was [date].',
      'I have enclosed a copy of my staff identification card and my last payslip so that your team can find my records quickly. If there is a fee for the letter, please tell me the amount and how to pay it.',
      'I would appreciate a reply within [number] working days. Thank you for your help.'
    ],
    closing: 'Yours sincerely,',
    enclosure: 'Enclosures: copy of staff identification card; last payslip'
  },
  job: {
    subject: 'Application for [job title], reference [reference number]',
    recipient: '[Hiring manager name]\nHiring Manager\n[Company name]\n[Street address]\n[City, Postcode]',
    greeting: 'Dear [Hiring manager name],',
    paras: [
      'I am writing to apply for the [job title] role advertised on [where you saw it]. I am [your current status, such as a final-year student in your field at your university], and I will be available to start on [date].',
      'In [a project, job or activity], I [a specific achievement with a result, such as a number or outcome]. This taught me [a skill the role needs], which I would bring to [company name].',
      'I would welcome the chance to discuss how my experience fits your team. My CV is attached, and I am available for an interview at your convenience. Thank you for considering my application.'
    ],
    closing: 'Kind regards,',
    enclosure: 'Enclosure: CV'
  },
  resignation: {
    subject: 'Resignation from my position as [job title]',
    recipient: '[Manager name]\n[Title]\n[Company name]\n[Street address]\n[City, Postcode]',
    greeting: 'Dear [Manager name],',
    paras: [
      'Please accept this letter as formal notice of my resignation from my position as [job title]. My last working day will be [date].',
      'I am grateful for the opportunities I have had here, especially [one specific example]. Before I leave, I will finish [current tasks] and prepare a handover document for [name].',
      'Thank you for your support during my time with the team.'
    ],
    closing: 'Sincerely,'
  },
  request: {
    subject: 'Request for [what you need]',
    recipient: '[Name or department]\n[Organisation]\n[Street address]\n[City, Postcode]',
    greeting: 'Dear [Name or Department],',
    paras: [
      'I am writing to request [what you need]. I need this by [date] because [reason].',
      'To help you process this quickly, I have included [reference numbers, dates or documents you already have]. I can also provide [anything else they may need] if required.',
      'I would be grateful for your reply by [date]. Thank you for considering my request.'
    ],
    closing: 'Yours faithfully,'
  },
  complaint: {
    subject: 'Complaint about [product or service], reference [number]',
    recipient: '[Customer service team]\n[Company name]\n[Street address]\n[City, Postcode]',
    greeting: 'Dear [Customer service team],',
    paras: [
      'I am writing to raise a concern about [product or service] that I received on [date]. The reference number is [number].',
      'I expected [what you expected]. Instead, [what actually happened]. As a result, [how it affected you, in one or two sentences].',
      'I would like [the outcome you want, such as a refund or replacement] within [number] days. I have attached [proof of purchase or photos]. I look forward to your reply.'
    ],
    closing: 'Yours faithfully,',
    enclosure: 'Enclosures: [proof of purchase]; [photos]'
  },
  thanks: {
    subject: 'Thank you',
    greeting: 'Dear [Name],',
    paras: [
      'Thank you for [what they did]. It made a real difference to [what it meant for you].',
      '[One specific detail: what you learned, what happened because of it, or how you will use it.]',
      'I am very grateful, and I hope we can work together again.'
    ],
    closing: 'With thanks,'
  },
  apology: {
    subject: 'Apology for [what happened]',
    greeting: 'Dear [Name],',
    paras: [
      'I am writing to apologise for [what happened] on [date]. I understand that this caused [the effect on them].',
      '[Explain briefly what went wrong. Do not make excuses.]',
      'To put this right, I will [action] by [date]. Please let me know if there is anything else I can do.'
    ],
    closing: 'Sincerely,'
  },
  recommendation: {
    subject: 'Recommendation for [name]',
    greeting: 'To Whom It May Concern,',
    paras: [
      'I am pleased to recommend [name], who worked with me as [role] at [organisation] from [start date] to [end date].',
      '[Two or three specific examples of their work, such as a project they led or a problem they solved.]',
      'I am confident that [name] would bring the same [quality] to your team. Please contact me at [contact details] if you would like to know more.'
    ],
    closing: 'Sincerely,'
  },
  invitation: {
    subject: 'Invitation to [event name]',
    greeting: 'Dear [Name],',
    paras: [
      'You are warmly invited to [event name] on [date] at [time], at [place].',
      '[What to expect, who else will be there, and anything to bring.]',
      'Please let me know by [RSVP date] whether you can attend. We look forward to seeing you.'
    ],
    closing: 'We look forward to seeing you,'
  },
  personal: {
    greeting: 'Dear [Name],',
    paras: [
      'I hope you are doing well. It has been a while since we last spoke, and I wanted to write.',
      '[Share what has been happening, a memory, or a question for them.]',
      'Let me know when you are free to catch up. Take care.'
    ],
    closing: 'Warm regards,'
  }
};

Object.assign(SAMPLES, {
  leave: {
    subject: 'Leave request: [start date] to [end date]',
    recipient: '[Manager name]\n[Title]\n[Organisation]',
    greeting: 'Dear [Manager name],',
    paras: [
      'I would like to request [number] days of [annual / medical / unpaid] leave from [start date] to [end date]. I plan to return to work on [return date].',
      'The reason is [short reason]. I have checked the team calendar, and there are no major deadlines in that period.',
      'Before I leave, I will finish [task] and hand over [task] to [colleague name], who has agreed to cover. You can reach me on [phone] if anything urgent comes up. Thank you for considering my request.'
    ],
    closing: 'Yours sincerely,'
  },
  permission: {
    subject: 'Request for permission to hold [activity] on [date]',
    recipient: '[Name]\n[Title / Committee]\n[Organisation]',
    greeting: 'Dear [Name],',
    paras: [
      'I am writing on behalf of [group or club] to ask for permission to hold [activity] on [date], from [start time] to [end time], at [venue].',
      'The purpose is [purpose]. About [number] participants are expected, including [students / members / guests]. The programme is attached.',
      'The activity will be supervised by [name]. We will [safety or cost arrangements, such as first aid, cleaning and booking fees]. Could you please reply in writing by [date]? Thank you for your support.'
    ],
    closing: 'Yours faithfully,',
    enclosure: 'Enclosures: programme; budget'
  },
  sponsorship: {
    subject: 'Sponsorship invitation: [event name], [date]',
    recipient: '[Name]\n[Partnerships Manager]\n[Company name]\n[Street address]\n[City, Postcode]',
    greeting: 'Dear [Name],',
    paras: [
      'I am [your role] at [organisation], and I am writing to invite [company] to support [event name], taking place on [date] at [venue].',
      'The event will bring together about [number] [students / professionals] from [fields]. Last year, [one result, such as attendance or reach]. Your support would put [company] in front of this audience.',
      'We are looking for [amount or type of support]. In return, we offer [benefit 1], [benefit 2] and [benefit 3]. A full proposal is attached, with options at different levels.',
      'I would be glad to talk it through in a short call. Could we find a time before [date]?'
    ],
    closing: 'Yours sincerely,',
    enclosure: 'Enclosure: sponsorship proposal'
  },
  appeal: {
    subject: 'Appeal against decision dated [date], reference [number]',
    recipient: '[Name]\n[Appeals Committee]\n[Organisation]',
    greeting: 'Dear [Name],',
    paras: [
      'I am writing to appeal the decision dated [date] regarding [matter], reference [number]. I am asking for it to be reviewed.',
      'My grounds are as follows. First, [reason 1 and evidence]. Second, [reason 2 and evidence]. I believe these were not fully considered because [short explanation].',
      'I respectfully ask that you [outcome you want]. I have attached supporting documents and would be glad to attend a meeting if that would help.'
    ],
    closing: 'Yours sincerely,',
    enclosure: 'Enclosures: [list of documents]'
  },
  refund: {
    subject: 'Refund request for order [order number]',
    recipient: '[Customer Service Team]\n[Company name]\n[Street address]\n[City, Postcode]',
    greeting: 'Dear Sir or Madam,',
    paras: [
      'I would like to cancel order [order number], placed on [date] for [item or service], and I ask for a full refund of [amount].',
      'The reason is [short reason, for example the item arrived damaged or the event was cancelled]. According to your policy, [policy detail if known].',
      'Please refund the amount to [original payment method] by [date]. I have attached the receipt. If you need anything else from me, please contact me at [email or phone].'
    ],
    closing: 'Yours faithfully,',
    enclosure: 'Enclosure: copy of receipt'
  },
  followup: {
    subject: 'Thank you for meeting me on [date]',
    recipient: '[Name]\n[Title]\n[Organisation]',
    greeting: 'Dear [Name],',
    paras: [
      'Thank you for taking the time to meet me on [date] about [role or topic]. I enjoyed our conversation.',
      'I was especially interested in what you said about [topic]. It made me even more keen on [role, project or collaboration], and I think my experience in [skill or project] would help with [need they mentioned].',
      'I look forward to hearing from you about the next steps. If it would help, I can send [document or information] before [date].'
    ],
    closing: 'Kind regards,'
  },
  acceptance: {
    subject: 'Acceptance of offer: [job title]',
    recipient: '[Name]\n[Title]\n[Company name]\n[Street address]\n[City, Postcode]',
    greeting: 'Dear [Name],',
    paras: [
      'Thank you for your letter dated [date] offering me the position of [job title]. I am delighted to accept.',
      'As agreed, I understand that my start date is [date], my monthly salary is [amount], and I will be based at [location], reporting to [name]. Please tell me if any of these details are not correct.',
      'I will send the documents you asked for by [date]. I look forward to joining the team.'
    ],
    closing: 'Yours sincerely,'
  },
  decline: {
    subject: 'Regarding [offer or invitation]',
    recipient: '[Name]\n[Title]\n[Organisation]',
    greeting: 'Dear [Name],',
    paras: [
      'Thank you very much for [the offer of the position of ... / your invitation to ...]. I was honoured to be considered.',
      'After careful thought, I have decided to decline because [short, honest reason]. This was not an easy decision.',
      'I appreciate the time you spent on this and I hope our paths cross again. I wish you and your team every success.'
    ],
    closing: 'Kind regards,'
  },
  condolence: {
    subject: '',
    recipient: '',
    greeting: 'Dear [Name],',
    paras: [
      'I was so sorry to hear that [name of the person] has passed away. Please accept my deepest sympathy.',
      'I will always remember [a short memory or quality, such as their kindness or sense of humour]. [He / She / They] meant a great deal to many people, including me.',
      'I am thinking of you and your family. If there is anything I can do, even something small like [a meal, a call, help with errands], please let me know.'
    ],
    closing: 'With deepest sympathy,'
  },
  congratulations: {
    subject: '',
    recipient: '',
    greeting: 'Dear [Name],',
    paras: [
      'Congratulations on [achievement]! I was delighted to hear the news.',
      'It is a result of [quality or effort you have seen, such as your hard work on a particular project], and it is well deserved.',
      'I wish you every success in what comes next. Let us celebrate when we can.'
    ],
    closing: 'With warm congratulations,'
  },
  introduction: {
    subject: 'Introduction and a question about [topic]',
    recipient: '[Name]\n[Title]\n[Organisation]',
    greeting: 'Dear [Name],',
    paras: [
      'My name is [your name], and I am [your role] at [organisation]. I found your work on [project, talk or article] through [source], and I enjoyed [one specific thing].',
      'I am writing because I am working on [short description], and your experience in [field] is exactly what I would like to learn from.',
      'Would you be open to a 15-minute call in the next few weeks? If not, I fully understand. Thank you for reading.'
    ],
    closing: 'Kind regards,'
  },
  reminder: {
    subject: 'Reminder: invoice [number] due on [date]',
    recipient: '[Name]\n[Title]\n[Company name]\n[Street address]\n[City, Postcode]',
    greeting: 'Dear [Name],',
    paras: [
      'This is a friendly reminder that invoice [number] dated [date], for [amount], was due on [due date] and our records show that it is still unpaid.',
      'If you have already paid, please ignore this message and accept our thanks. Otherwise, you can pay by [payment method and details]. A copy of the invoice is attached.',
      'Please arrange payment by [new date]. If there is a problem with the invoice, please let me know so we can solve it together.'
    ],
    closing: 'Yours sincerely,',
    enclosure: 'Enclosure: copy of invoice [number]'
  },
  partnership: {
    subject: 'Proposal for collaboration between [your organisation] and [their organisation]',
    recipient: '[Name]\n[Title]\n[Organisation]\n[Street address]\n[City, Postcode]',
    greeting: 'Dear [Name],',
    paras: [
      'I am [your role] at [your organisation], and I am writing to propose a collaboration with [their organisation] on [short idea].',
      'Both of our organisations care about [shared goal]. We bring [what you offer], and we believe your strengths in [what they offer] would make this much stronger.',
      'As a first step, we suggest [small pilot, such as one joint workshop on a date]. If it goes well, we can talk about a longer partnership. A one-page outline is attached.',
      'Could we meet, in person or online, between [date] and [date] to discuss this?'
    ],
    closing: 'Yours sincerely,',
    enclosure: 'Enclosure: one-page outline'
  }
});
